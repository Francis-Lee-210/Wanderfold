import { describe, expect, it } from 'vitest'
import { COMPONENT_KINDS } from '@journalocracy/contracts'
import { MOBILE_ONLY_COMPONENTS } from '../editor/web-availability'
import { GUIDE_CATEGORIES, GUIDE_TOPICS, MECHANISM_TOPICS, findTopic, searchTopics, topicForComponent, topicFromHash, topicHref } from './topics'

describe('learning catalogue and routing', () => {
  it('has unique stable topics in all three guides and covers every Web-enabled catalogue kind', () => {
    expect(new Set(GUIDE_TOPICS.map(topic => topic.id)).size).toBe(GUIDE_TOPICS.length)
    expect(new Set(GUIDE_TOPICS.map(topic => topic.category))).toEqual(new Set(GUIDE_CATEGORIES))
    const webKinds = COMPONENT_KINDS.filter(kind => !MOBILE_ONLY_COMPONENTS.includes(kind))
    expect(MECHANISM_TOPICS).toHaveLength(webKinds.length)
    for (const kind of webKinds) {
      const topic = findTopic(topicForComponent(kind))
      expect(topic.id).toBe(`mechanism-${kind}`)
      expect(topic.sections.map(section => section.title)).toEqual(['Effect', 'Steps', 'Physical phone input', 'Desktop equivalent', 'Placement and configuration', 'Common failure'])
      for (const section of topic.sections) expect(section.paragraphs.every(text => text.length > 15)).toBe(true)
    }
    for (const kind of MOBILE_ONLY_COMPONENTS) {
      expect(GUIDE_TOPICS.some(topic => topic.id === `mechanism-${kind}`)).toBe(false)
      expect(topicFromHash(`#mechanism-${kind}`).id).toBe('first-level')
    }
  })
  it('searches effect and input words, with an optional category', () => {
    expect(searchTopics('camera saturation').map(topic => topic.id)).toContain('mechanism-colourLens')
    expect(searchTopics('checkpoint', 'Editor Guide').map(topic => topic.id)).toContain('history')
    expect(searchTopics('compass', 'Mechanism Guide').every(topic => topic.category === 'Mechanism Guide')).toBe(true)
    expect(searchTopics('unknown-value-zzzzz')).toEqual([])
  })
  it('resolves contextual and shared links safely', () => {
    for (const id of ['map-size', 'tools', 'save', 'playtest', 'activation', 'mechanism-foldingBridge']) {
      expect(topicFromHash(`#${id}`).id).toBe(id)
      expect(topicHref(id)).toBe(`/learn#${id}`)
    }
    expect(topicFromHash('#%zz').id).toBe('first-level')
    expect(topicFromHash('#unavailable-chapter').id).toBe('first-level')
  })
  it('distinguishes editor history, checkpoint and immutable saved content, with measured jump conditions', () => {
    const history = findTopic('history').sections.flatMap(section => section.paragraphs).join(' ')
    expect(history).toMatch(/Undo reverses an editor transaction/)
    expect(history).toMatch(/checkpoint is the traveller’s return point/)
    expect(history).toMatch(/does not save your authoring work/)
    const movement = findTopic('movement').sections.flatMap(section => section.paragraphs).join(' ')
    expect(movement).toContain('1/120 s')
    expect(movement).toContain('no initial horizontal velocity')
    expect(movement).toContain('2.94 tiles')
    expect(movement).toContain('not maximum running reach')
  })
})
