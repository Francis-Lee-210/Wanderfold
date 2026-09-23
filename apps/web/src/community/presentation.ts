import type { LevelDocumentV1, LevelDocumentV2 } from '@journalocracy/contracts'

export const date = (value: string) => new Date(value).toLocaleString()
export const stageUrl = (id: string, number?: number) => `/community/stages/${encodeURIComponent(id)}${number === undefined ? '' : `/versions/${number}`}`
export function downloadMap(document: LevelDocumentV1 | LevelDocumentV2, name: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(document, null, 2) + '\n'], { type: 'application/json' }))
  const link = window.document.createElement('a'); link.href = url; link.download = name; link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
