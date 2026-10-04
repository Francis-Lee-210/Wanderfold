import { selectPaperOption } from '../test/paper-select'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ALPINE_BACKGROUND, canonicalHash } from '@journalocracy/contracts'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { render } from '../test/router'
import { ProjectLibrary } from './ProjectLibrary'
import type { Account } from './api'

// Collection behavior tests do not exercise Canvas artwork; visual checks do.
vi.mock('../editor/view/MapThumbnail', () => ({ MapThumbnail: () => null }))

const account: Account = { id: 'author', name: 'Author', email: null, emailVerified: false, role: 'author' }
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); localStorage.clear() })

function collection(retry = false) {
  const requests: { requestId: string; document: LevelDocumentV2 }[] = []
  const onOpen = vi.fn(() => true)
  vi.stubGlobal('fetch', vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method !== 'POST') return new Response(JSON.stringify({ drafts: [], nextCursor: null }))
    const request = JSON.parse(String(init.body)) as { requestId: string; document: LevelDocumentV2 }
    requests.push(request)
    if (retry) throw new TypeError('Response lost')
    return new Response(JSON.stringify({ id: 'cb81eadc-6d44-4cbc-bcb5-e71d0177f0f7', title: request.document.title, document: request.document, schemaVersion: 2, revision: 1, contentHash: await canonicalHash(request.document), archivedAt: null, createdAt: '2026-10-03T00:00:00Z', updatedAt: '2026-10-03T00:00:00Z' }))
  }))
  render(<ProjectLibrary account={account} accessAvailable onOpen={onOpen} onSignOut={async () => {}} />)
  return { requests, onOpen }
}

describe('stage creation profile', () => {
  it.each([
    ['glowworm-gouache-v1', 'glowworm-cave', 18],
    ['alpine-gouache-v1', 'alpine-cliff', 64],
    ['round-door-gouache-v1', 'round-door-volcanic', 18],
  ] as const)('selects %s and its scene before creating the document', async (pack, scene, height) => {
    const { requests, onOpen } = collection()
    const create = await screen.findByRole('button', { name: /Create stage/ })
    await waitFor(() => expect(create).toBeEnabled())
    expect(requests).toHaveLength(0)
    expect(screen.queryByRole('option', { name: /Paper theatre/i })).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Name a new stage'), { target: { value: '  Chosen stage  ' } })
    selectPaperOption(screen.getByLabelText('Theme'), pack)
    if (scene) selectPaperOption(screen.getByLabelText('Scene'), scene)
    expect(screen.queryByRole('option', { name: /Retired/ })).not.toBeInTheDocument()
    expect(requests).toHaveLength(0)
    fireEvent.click(create)
    await waitFor(() => expect(onOpen).toHaveBeenCalledTimes(1))
    expect(requests[0].document).toMatchObject({ title: 'Chosen stage', assetPackId: pack, dimensions: { width: 32, height }, entities: [], channels: [], links: [] })
    expect(requests[0].document.themeId).toBe(scene ?? undefined)
    expect(requests[0].document.alpineBackground).toBe(pack === 'alpine-gouache-v1' ? ALPINE_BACKGROUND : undefined)
  })

  it('holds the title, scene, background choice and exact idempotency payload after uncertainty', async () => {
    const { requests } = collection(true)
    const create = await screen.findByRole('button', { name: /Create stage/ })
    await waitFor(() => expect(create).toBeEnabled())
    fireEvent.change(screen.getByLabelText('Name a new stage'), { target: { value: 'Frozen Alpine' } })
    selectPaperOption(screen.getByLabelText('Theme'), 'alpine-gouache-v1')
    selectPaperOption(screen.getByLabelText('Scene'), 'alpine-storm')
    fireEvent.click(create)
    const retry = await screen.findByRole('button', { name: /Retry creating stage/ })
    await waitFor(() => expect(retry).toBeEnabled())
    expect(screen.getByLabelText('Name a new stage')).toBeDisabled()
    expect(screen.getByLabelText('Theme')).toBeDisabled()
    expect(screen.getByLabelText('Scene')).toBeDisabled()
    expect(requests[0].document).toHaveProperty('alpineBackground',ALPINE_BACKGROUND)
    fireEvent.click(retry)
    await waitFor(() => expect(requests).toHaveLength(2))
    expect(requests[1]).toEqual(requests[0])
  })
})
