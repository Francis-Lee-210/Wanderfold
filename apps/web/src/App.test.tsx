import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the Web foundation shell', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', { name: 'Journalocracy Web' }),
    ).toBeInTheDocument()

    expect(
      screen.getByText('React foundation is ready for future editor work.'),
    ).toBeInTheDocument()
  })
})
