import { expect, it, vi } from 'vitest'
import { LocalApi } from '../projects/api'
import { CommunityApi } from './api'

const publicationId = '9aff22d3-15d7-4418-8c33-7f4c85122ce1'
const reviewId = 'feea8265-6788-4a91-9015-aa35fe5dab23'
const receipt = {
  publicationId, version: 1, averageRating: 4, reviewCount: 1,
  myReview: { id: reviewId, rating: 4, body: 'A retained player review.', revision: 2, deleted: false, hidden: false },
}

it('accepts a review write only when its receipt acknowledges the requested identity, revision and content', async () => {
  const transport = vi.fn<typeof fetch>().mockResolvedValue(Response.json(receipt))
  const client = new CommunityApi(new LocalApi(transport).forAccount('alice'))
  expect(await client.savePlayerReview(publicationId, 1, 1, 4, receipt.myReview.body)).toEqual(receipt)
  for (const response of [
    { ...receipt, publicationId: reviewId }, { ...receipt, version: 2 },
    { ...receipt, myReview: { ...receipt.myReview, revision: 1 } },
    { ...receipt, myReview: { ...receipt.myReview, body: 'Another saved review.' } },
    { ...receipt, myReview: { ...receipt.myReview, deleted: true } },
    { ...receipt, averageRating: Number.POSITIVE_INFINITY },
  ]) {
    transport.mockResolvedValueOnce(Response.json(response))
    await expect(client.savePlayerReview(publicationId, 1, 1, 4, receipt.myReview.body)).rejects.toThrow('inconsistent')
  }
  transport.mockResolvedValueOnce(Response.json({ ...receipt, averageRating: null, reviewCount: 0, myReview: { ...receipt.myReview, deleted: true } }))
  expect((await client.deletePlayerReview(publicationId, 1, 1)).myReview).toMatchObject({ revision: 2, deleted: true })
  transport.mockResolvedValueOnce(Response.json(receipt))
  await expect(client.deletePlayerReview(publicationId, 1, 1)).rejects.toThrow('inconsistent')
})

it('validates report evidence separately from the current target and checks moderation receipts before removing rows', async () => {
  const report = { id: reviewId, type: 'post', targetId: publicationId, reporter: 'A reader', reason: 'spam', details: 'Please inspect the original post.', createdAt: '2026-10-04T00:00:00.000Z',
    reportedContent: { schemaVersion: 1, type: 'post', revision: 1, title: 'Original title', body: 'Original reported text.' },
    target: { id: publicationId, title: 'Edited title', body: 'Edited current text.', revision: 2, deleted: false, hidden: true } }
  const transport = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ items: [report], nextCursor: null }))
  const client = new CommunityApi(new LocalApi(transport).forAccount('moderator'))
  expect((await client.contentReports()).items[0]).toEqual(report)
  for (const value of [
    { ...report, reportedContent: { ...report.reportedContent, type: 'comment' } },
    { ...report, target: { ...report.target, id: reviewId } },
    { ...report, reportedContent: { ...report.reportedContent, revision: 0 } },
    { ...report, reportedContent: { ...report.reportedContent, reporterEmail: 'private@example.test' } },
  ]) {
    transport.mockResolvedValueOnce(Response.json({ items: [value], nextCursor: null }))
    await expect(client.contentReports()).rejects.toThrow('inconsistent')
  }
  transport.mockResolvedValueOnce(Response.json({ report: { id: publicationId, status: 'dismissed', resolution: 'Inspected safely.' } }))
  await expect(client.resolveContentReport(reviewId, 'dismissed', 'Inspected safely.')).rejects.toThrow('inconsistent')
  transport.mockResolvedValueOnce(Response.json({ type: 'post', id: reviewId, hidden: true }))
  await expect(client.moderateForumContent('post', publicationId, true, 'Inspected safely.')).rejects.toThrow('inconsistent')
})
