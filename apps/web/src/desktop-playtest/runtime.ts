import type { RuntimeFactory } from './types'
import { assertWebAvailable } from '../editor/web-availability'

type BridgeFactory = (documentJson: string) => (commandJson: string) => string
declare global { interface Window { swayboundDesktopCreate?: BridgeFactory } }

let loading: Promise<RuntimeFactory> | undefined

/** The generated bundle is local, lazy and shared; each invocation owns a room. */
export function loadDesktopRuntime(): Promise<RuntimeFactory> {
  if (loading) return loading
  loading = new Promise<RuntimeFactory>((resolve, reject) => {
    const finish = () => {
      const create = window.swayboundDesktopCreate
      if (!create) { fail(); return }
      clearTimeout(timeout)
      resolve(document => {
        assertWebAvailable(document)
        const invoke = create(JSON.stringify(document))
        return { invoke(command) {
          const result = JSON.parse(invoke(JSON.stringify(command)))
          if (result.error) throw new Error(result.error)
          return result
        } }
      })
    }
    const fail = () => {
      clearTimeout(timeout); script.remove(); loading = undefined
      reject(new Error('The desktop player could not load. Try again, or return to the editor.'))
    }
    const script = document.createElement('script')
    const timeout = window.setTimeout(fail, 15000)
    script.src = import.meta.env.PROD ? __DESKTOP_RUNTIME_URL__ : `${import.meta.env.BASE_URL}desktop-playtest/runtime.js`
    script.async = true; script.onload = finish; script.onerror = fail
    if (window.swayboundDesktopCreate) finish()
    else document.head.append(script)
  })
  return loading
}
