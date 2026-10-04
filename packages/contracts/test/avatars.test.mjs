import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { AVATARS, DEFAULT_AVATAR_ID, avatarPath, avatarIdFromImage, isAvatarId } from '../dist/index.js'

test('the selectable catalogue covers every approved scene export and the app icon', () => {
  const manifest = JSON.parse(readFileSync(new URL('../../../art/wanderfold-avatars/manifest.json', import.meta.url)))
  assert.equal(manifest.avatars.length, 31)
  assert.deepEqual(AVATARS.map(item => item.id), [DEFAULT_AVATAR_ID, ...manifest.avatars.map(item => item.id)])
  for (const { id } of AVATARS) {
    assert.ok(isAvatarId(id))
    assert.equal(avatarIdFromImage(avatarPath(id)), id)
    assert.ok(readFileSync(new URL(`../../../apps/web/public${avatarPath(id)}`, import.meta.url)).length > 0)
  }
})
test('unknown, legacy and external values resolve to the default without becoming browser URLs', () => {
  for (const value of [null, undefined, '', '../private', 'https://example.com/avatar.png', 'data:image/png,test', {}, '54-home.webp']) {
    assert.equal(isAvatarId(value), false)
    assert.equal(avatarPath(value), '/avatars/v1/app-icon.webp')
    assert.equal(avatarIdFromImage(value), DEFAULT_AVATAR_ID)
  }
})
