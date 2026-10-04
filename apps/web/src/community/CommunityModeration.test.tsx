import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { render } from '../test/router'
import { LocalApi } from '../projects/api'
import { CommunityApi } from './api'
import { ContentModerationPage } from './CommunityForum'

const id = (number: number) => `9aff22d3-15d7-4418-8c33-${String(number).padStart(12, '0')}`
const report = (number: number) => ({ id: id(number), type: 'post', targetId: id(100 + number), reporter: 'A reader', reason: 'spam', details: `A queued report ${number}.`, createdAt: '2026-10-04T00:00:00.000Z',
  reportedContent: number === 21 ? null : { schemaVersion: 1, type: 'post', revision: 1, title: 'Original reported title', body: 'Original reported text.' },
  target: { id: id(100 + number), title: 'Edited current title', body: 'Edited current text.', revision: 2, deleted: false, hidden: false } })
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('previews accepted evidence and replenishes the queue after resolving a full first batch', async () => {
  const transport = vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    if (init?.method === 'POST') return Response.json({ report: { id: url.pathname.split('/').at(-2), ...JSON.parse(String(init.body)) } })
    return Response.json(url.searchParams.has('cursor') ? { items: [report(21)], nextCursor: null }
      : { items: Array.from({ length: 20 }, (_, index) => report(index + 1)), nextCursor: id(20) })
  })
  const view = render(<ContentModerationPage api={new CommunityApi(new LocalApi(transport).forAccount('moderator'))} />)
  await screen.findByText('A queued report 20.')
  expect(screen.getAllByText('Original reported text.')).toHaveLength(20)
  expect(screen.getAllByText('Edited current text.')).toHaveLength(20)
  expect(view.container.querySelector('pre')).toBeNull()
  for (let count = 20; count > 0; count--) {
    const note = screen.getAllByLabelText('Decision note')[0]
    fireEvent.change(note, { target: { value: 'Inspected and dismissed.' } })
    fireEvent.click(within(note.closest('article')!).getByRole('button', { name: 'Dismiss report' }))
    if (count > 1) await waitFor(() => expect(screen.getAllByLabelText('Decision note')).toHaveLength(count - 1))
  }
  await screen.findByText('A queued report 21.')
  expect(transport.mock.calls.some(([input]) => String(input).includes(`cursor=${id(20)}`))).toBe(true)
  expect(screen.getByText('Historical report: the text at report time was not saved.')).toBeInTheDocument()
  expect(screen.queryByText('There are no open community content reports.')).not.toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Decision note'), { target: { value: 'Final report inspected.' } })
  fireEvent.click(screen.getByRole('button', { name: 'Dismiss report' }))
  await screen.findByText('There are no open community content reports.')
})

it('retains loaded reports and their decision notes when a later page fails, then retries that cursor', async () => {
  let pages = 0
  const transport = vi.fn<typeof fetch>().mockImplementation(async input => {
    if (String(input).includes('cursor=')) {
      pages++
      return pages === 1 ? Response.json({ code: 'QUEUE_READ_FAILED', message: 'Later reports are temporarily unavailable.' }, { status: 503 }) : Response.json({ items: [report(21)], nextCursor: null })
    }
    return Response.json({ items: Array.from({ length: 20 }, (_, index) => report(index + 1)), nextCursor: id(20) })
  })
  render(<ContentModerationPage api={new CommunityApi(new LocalApi(transport).forAccount('moderator'))} />)
  await screen.findByText('A queued report 20.')
  fireEvent.change(screen.getAllByLabelText('Decision note')[0], { target: { value: 'Retain this decision note.' } })
  fireEvent.click(screen.getByRole('button', { name: 'Load more reports' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Later reports are temporarily unavailable.')
  expect(screen.getAllByLabelText('Decision note')).toHaveLength(20)
  expect(screen.getAllByLabelText('Decision note')[0]).toHaveValue('Retain this decision note.')
  fireEvent.click(screen.getByRole('button', { name: 'Retry more reports' }))
  await screen.findByText('A queued report 21.')
  expect(screen.getAllByLabelText('Decision note')).toHaveLength(21)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
