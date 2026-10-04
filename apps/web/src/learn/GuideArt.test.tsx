import { render, cleanup, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { GuideArt } from './GuideArt'
import { GUIDE_TOPICS, findTopic } from './topics'

afterEach(cleanup)
it('renders every retained guide as a labelled neutral diagram without external artwork', () => {
  for (const topic of GUIDE_TOPICS) {
    const view = render(<GuideArt topic={topic} />)
    expect(screen.getByRole('img')).toHaveAccessibleName(`${topic.title} diagram on a 32 pixel tile grid`)
    expect(view.container.querySelector('image')).toBeNull()
    expect(view.container.textContent).not.toContain('Paper Theatre')
    view.unmount()
  }
})
it('shows the directional slide action and a compass alignment diagram', () => {
  const view = render(<GuideArt topic={findTopic('mechanism-slideZone')} />)
  expect(screen.getByText('neutral → tilt → slide')).toBeInTheDocument()
  view.rerender(<GuideArt topic={findTopic('mechanism-compassBridge')} />)
  for (const direction of ['N', 'E', 'S', 'W']) expect(screen.getByText(direction)).toBeInTheDocument()
})
