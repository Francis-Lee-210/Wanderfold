import '@testing-library/jest-dom/vitest'

// jsdom has no layout/scroll implementation; browser checks cover restoration.
window.scrollTo = () => {}
