import type { ReactNode } from 'react'
import { render as renderView } from '@testing-library/react'
import { BrowserRouter } from 'react-router'

export function render(ui: ReactNode) {
  return renderView(ui, { wrapper: ({ children }) => <BrowserRouter>{children}</BrowserRouter> })
}
