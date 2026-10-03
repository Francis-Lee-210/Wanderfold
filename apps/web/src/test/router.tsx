import type { ReactNode } from 'react'
import { render as renderView, type RenderOptions } from '@testing-library/react'
import { BrowserRouter } from 'react-router'

export function render(ui: ReactNode, options: Omit<RenderOptions, 'wrapper'> = {}) {
  return renderView(ui, { ...options, wrapper: ({ children }) => <BrowserRouter>{children}</BrowserRouter> })
}
