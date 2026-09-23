import { describe, expect, it } from 'vitest'
import { createLevelV2 } from '@journalocracy/contracts'
import { EditorModel } from './editor-model'
import { RecoveryStore } from './recovery'
import { SaveTracker } from './save-tracker'

class MemoryStorage {
  values = new Map<string, string>()
  blocked = false
  getItem(key: string) { return this.values.get(key) ?? null }
  setItem(key: string, value: string) { if (this.blocked) throw new Error('Quota exceeded'); this.values.set(key, value) }
  removeItem(key: string) { this.values.delete(key) }
}

describe('local recovery', () => {
  it('recovers the previous complete copy when the newest copy is corrupt', () => {
    const storage = new MemoryStorage(); const recovery = new RecoveryStore(storage, 'alice', 'fold')
    recovery.save(createLevelV2('First'), 4, 100)
    recovery.save(createLevelV2('Second'), 4, 200)
    expect(recovery.load().record!.document.title).toBe('Second')
    storage.values.set([...storage.values.keys()].find(key => key.endsWith(':1'))!, '{broken')
    expect(recovery.load().record!.document.title).toBe('First')
    expect(recovery.load().damagedSlots).toBe(1)
  })
  it('keeps owner/project caches separate and preserves the last good copy after quota failure', () => {
    const storage = new MemoryStorage(); const recovery = new RecoveryStore(storage, 'alice', 'fold')
    recovery.save(createLevelV2('Kept'), null)
    expect(new RecoveryStore(storage, 'bob', 'fold').load().record).toBeNull()
    expect(new RecoveryStore(storage, 'alice', 'another').load().record).toBeNull()
    storage.blocked = true
    expect(() => recovery.save(createLevelV2('Failed'), null)).toThrow('Quota exceeded')
    expect(recovery.load().record!.document.title).toBe('Kept')
  })
})

describe('save response correlation', () => {
  it('an older save response never marks later edits as saved', () => {
    const editor = new EditorModel(createLevelV2())
    const saves = new SaveTracker(editor.getSnapshot().document, 3)
    editor.setTitle('Submitted'); const ticket = saves.begin(editor.getSnapshot().document)
    editor.setTitle('Still unsaved')
    expect(saves.acknowledge(ticket.sequence, 4)).toBe(true)
    expect(saves.serverRevision).toBe(4)
    expect(saves.isDirty(editor.getSnapshot().document)).toBe(true)
    editor.undo(); expect(saves.isDirty(editor.getSnapshot().document)).toBe(false)
  })
  it('ignores old and duplicate acknowledgements and keeps failures dirty', () => {
    const first = createLevelV2('First'); const second = createLevelV2('Second')
    const saves = new SaveTracker(first, 1)
    const a = saves.begin(first); const b = saves.begin(second)
    saves.acknowledge(b.sequence, 3)
    expect(saves.acknowledge(a.sequence, 2)).toBe(false)
    expect(saves.acknowledge(b.sequence, 3)).toBe(false)
    expect(saves.isDirty(second)).toBe(false)
    const retry = saves.begin(first); saves.fail(retry.sequence)
    expect(saves.pendingCount).toBe(0)
    expect(saves.isDirty(first)).toBe(true)
  })
  it('captures detached request data and rejects a non-advancing revision', () => {
    const level = createLevelV2(); const saves = new SaveTracker(level, 8)
    const ticket = saves.begin(level)
    expect(ticket.document).not.toBe(level)
    expect(Object.isFrozen(ticket.document.terrain)).toBe(true)
    expect(() => saves.acknowledge(ticket.sequence, 8)).toThrow()
    expect(saves.pendingCount).toBe(1)
  })
})
