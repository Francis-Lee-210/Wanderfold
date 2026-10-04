// Exercise the same paper combobox surface as pointer and keyboard users.
export async function paperOptions(control) {
  control = control.and(control.page().getByRole('combobox'))
  if (await control.getAttribute('aria-expanded') !== 'true') await control.click()
  const id = await control.getAttribute('aria-controls')
  return control.page().locator(`[id="${id}"]`).getByRole('option')
}
export async function selectPaperOption(control, value) {
  const options = await paperOptions(control)
  if (typeof value === 'object') await options.filter({ hasText: value.label }).click()
  else await options.and(control.page().locator(`[data-value="${value}"]`)).click()
}
export async function paperOptionValues(control) {
  control = control.and(control.page().getByRole('combobox'))
  const options = await paperOptions(control)
  const values = await options.evaluateAll(nodes => nodes.map(node => node.dataset.value).filter(value => value !== undefined))
  await control.press('Escape')
  return values
}
