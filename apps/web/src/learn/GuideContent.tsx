import { GuideArt } from './GuideArt'
import type { GuideTopic } from './topics'

export function GuideContent({ topic }: { topic: GuideTopic }) {
  return <article className="guide-content" aria-labelledby={`guide-title-${topic.id}`}>
    <p className="guide-eyebrow">{topic.category}</p><h2 id={`guide-title-${topic.id}`}>{topic.title}</h2><p className="guide-lead">{topic.hint}</p>
    <GuideArt topic={topic} />
    {topic.sections.map(part => <section key={part.title}><h3>{part.title}</h3>{part.paragraphs.map(text => <p key={text}>{text}</p>)}</section>)}
  </article>
}
