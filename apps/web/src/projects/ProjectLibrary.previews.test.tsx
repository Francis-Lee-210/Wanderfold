import { selectPaperOption } from '../test/paper-select'
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { LevelDocumentV1, LevelDocumentV2 } from '@journalocracy/contracts'
import { blankThemeSheet, defaultThemeProfile } from '../editor/authoring-policy'
import { render } from '../test/router'
import { ProjectLibrary } from './ProjectLibrary'
import { localApi, type Account, type ServerDraft } from './api'

vi.mock('../editor/view/MapThumbnail', () => ({ MapThumbnail: ({ document, title, scenePreview }: { document: LevelDocumentV1 | LevelDocumentV2; title: string; scenePreview?: boolean }) => <div role="img" aria-label={`${scenePreview ? 'Scene artwork preview' : 'Saved map preview'}: ${title}`} data-scene={document.schemaVersion === 2 ? document.themeId : 'legacy'} /> }))

const account: Account = { id: 'alice', name: 'Alice', email: null, emailVerified: false, role: 'author' }
function record(revision = 1, scene: LevelDocumentV2['themeId'] = 'glowworm-cave'): ServerDraft {
  const document = { ...blankThemeSheet(`Saved cave ${revision}`, defaultThemeProfile('glowworm-gouache-v1')), themeId: scene }
  return { id: 'stage', document, revision, title: document.title, schemaVersion: 2, contentHash: String(revision).repeat(64), archivedAt: null, createdAt: '2026-10-04T00:00:00Z', updatedAt: '2026-10-04T00:00:00Z' }
}
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('renders theme and scene from the saved server document and updates revision and image together', async () => {
  const first = record(), newer = record(2, 'glowworm-outdoor')
  vi.spyOn(localApi, 'forAccount').mockReturnValue({ list: async () => ({ drafts: [first], nextCursor: null }), get: async () => newer } as unknown as ReturnType<typeof localApi.forAccount>)
  render(<ProjectLibrary account={account} accessAvailable onOpen={() => true} onSignOut={async () => {}} />)
  const image = await screen.findByRole('img', { name: 'Saved map preview: Saved cave 2' })
  expect(image).toHaveAttribute('data-scene', 'glowworm-outdoor')
  expect(within(image.closest('article')!).getByText('Glowworm · outdoors · Revision 2')).toBeInTheDocument()
})

it('keeps a late saved preview hidden after account access is lost and retries once access returns', async () => {
  let resolve!: (value: ServerDraft) => void
  const pending = new Promise<ServerDraft>(yes => { resolve = yes })
  const get = vi.fn().mockReturnValueOnce(pending).mockResolvedValue(record())
  vi.spyOn(localApi, 'forAccount').mockReturnValue({ list: async () => ({ drafts: [record()], nextCursor: null }), get } as unknown as ReturnType<typeof localApi.forAccount>)
  const props = { account, onOpen: () => true, onSignOut: async () => {} }
  const view = render(<ProjectLibrary {...props} accessAvailable />)
  await waitFor(() => expect(get).toHaveBeenCalledTimes(1))
  view.rerender(<ProjectLibrary {...props} accessAvailable={false} />)
  await act(async () => { resolve(record()) })
  expect(screen.queryByRole('img', { name: /^Saved map preview:/ })).not.toBeInTheDocument()
  view.rerender(<ProjectLibrary {...props} accessAvailable />)
  expect(await screen.findByRole('img', { name: 'Saved map preview: Saved cave 1' })).toBeInTheDocument()
  expect(get).toHaveBeenCalledTimes(2)
})

it('lets preview reads fail and retry without blocking existing open-stage controls', async () => {
  const get = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(record())
  vi.spyOn(localApi, 'forAccount').mockReturnValue({ list: async () => ({ drafts: [record()], nextCursor: null }), get } as unknown as ReturnType<typeof localApi.forAccount>)
  render(<ProjectLibrary account={account} accessAvailable onOpen={() => true} onSignOut={async () => {}} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Retry saved preview' }))
  await screen.findByRole('img', { name: 'Saved map preview: Saved cave 1' })
  expect(screen.getByRole('button', { name: 'Open stage' })).toBeEnabled()
})

it('ignores an active-collection preview that arrives after switching to archived stages', async () => {
  let resolve!: (value: ServerDraft) => void
  const pending = new Promise<ServerDraft>(yes => { resolve = yes })
  const active = record(), archived = { ...record(2, 'glowworm-outdoor'), archivedAt: '2026-10-04T01:00:00Z' }
  const get = vi.fn().mockReturnValueOnce(pending).mockResolvedValue(archived)
  vi.spyOn(localApi, 'forAccount').mockReturnValue({ list: async (includeArchived: boolean) => ({ drafts: [includeArchived ? archived : active], nextCursor: null }), get } as unknown as ReturnType<typeof localApi.forAccount>)
  render(<ProjectLibrary account={account} accessAvailable onOpen={() => true} onSignOut={async () => {}} />)
  await waitFor(() => expect(screen.getByRole('button', { name: 'Archived' })).toBeEnabled())
  fireEvent.click(screen.getByRole('button', { name: 'Archived' }))
  await screen.findByRole('img', { name: 'Saved map preview: Saved cave 2' })
  await act(async () => { resolve(active) })
  expect(screen.queryByRole('heading', { name: active.title })).not.toBeInTheDocument()
  expect(screen.getByText('Glowworm · outdoors · Revision 2')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Open archived map' })).toBeEnabled()
})

it('removes a card from the active collection when the validated newer GET finds it archived', async () => {
  const newer = { ...record(2), archivedAt: '2026-10-04T01:00:00Z' }
  vi.spyOn(localApi, 'forAccount').mockReturnValue({ list: async () => ({ drafts: [record()], nextCursor: null }), get: async () => newer } as unknown as ReturnType<typeof localApi.forAccount>)
  render(<ProjectLibrary account={account} accessAvailable onOpen={() => true} onSignOut={async () => {}} />)
  await screen.findByRole('heading', { name: 'Create your first stage.' })
  expect(screen.queryByRole('button', { name: 'Open stage' })).not.toBeInTheDocument()
})

it('shows the selected scene artwork without changing Alpine creation dimensions', async () => {
  const create = vi.fn<(document: LevelDocumentV2, requestId: string) => Promise<ServerDraft>>().mockResolvedValue(record())
  vi.spyOn(localApi, 'forAccount').mockReturnValue({ list: async () => ({ drafts: [], nextCursor: null }), create } as unknown as ReturnType<typeof localApi.forAccount>)
  render(<ProjectLibrary account={account} accessAvailable onOpen={() => true} onSignOut={async () => {}} />)
  const button = await screen.findByRole('button', { name: 'Create stage' })
  await waitFor(() => expect(button).toBeEnabled())
  selectPaperOption(screen.getByLabelText('Theme'), 'alpine-gouache-v1')
  selectPaperOption(screen.getByLabelText('Scene'), 'alpine-storm')
  expect(screen.getByRole('img', { name: 'Scene artwork preview: Alpine · upper mountain' })).toHaveAttribute('data-scene', 'alpine-storm')
  fireEvent.click(button)
  await waitFor(() => expect(create).toHaveBeenCalledTimes(1))
  expect(create.mock.calls[0][0]).toMatchObject({ dimensions: { width: 32, height: 64 }, themeId: 'alpine-storm' })
})
