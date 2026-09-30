import type { DesktopCommand, DesktopRuntime, DesktopState, MovementIntent } from './types'

/** Owns browser timing and held keys. Physics and stations belong to Dart. */
export class DesktopSession {
  private state: DesktopState
  private listeners = new Set<() => void>()
  private keys = new Set<string>()
  private jumpPressed = false
  private jumpReleased = false
  private accumulator = 0
  private stopped = false
  private readonly runtime: DesktopRuntime
  constructor(runtime: DesktopRuntime) { this.runtime = runtime; this.state = runtime.invoke({ type: 'state' }) }
  getSnapshot = () => this.state
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  notify() { for (const listener of this.listeners) listener() }
  command(command: DesktopCommand) {
    if (this.stopped) return
    if (command.type !== 'input' && command.type !== 'transport' && command.type !== 'state') this.clearKeys()
    this.state = this.runtime.invoke(command)
    this.notify()
  }
  key(code: string, down: boolean) {
    if (['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(code) && !this.state.alpine) return false
    if (!['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(code)) return false
    if (this.stopped || this.state.paused || this.state.phase !== 'playing') return true
    const changed = down ? !this.keys.has(code) : this.keys.has(code)
    if (down) this.keys.add(code); else this.keys.delete(code)
    if (changed && code === 'Space') {
      if (down) this.jumpPressed = true; else this.jumpReleased = true
    }
    return true
  }
  clearKeys() { this.keys.clear(); this.jumpPressed = false; this.jumpReleased = false; this.accumulator = 0 }
  advance(seconds: number) {
    if (this.stopped || (this.state.paused && !this.state.station) || this.state.phase === 'completed') return
    // Match LevelGame's eight-step catch-up cap; hidden time never fast-forwards.
    this.accumulator += Math.min(Math.max(seconds, 0), .1)
    const steps = Math.min(8, Math.floor((this.accumulator + 1e-12) / this.state.fixedStep))
    if (!steps) return
    this.accumulator -= steps * this.state.fixedStep
    if (steps === 8 && this.accumulator >= this.state.fixedStep) this.accumulator = 0
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft')
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight')
    const movement: MovementIntent = { horizontal: left === right ? 0 : left ? -1 : 1, jumpPressed: this.jumpPressed, jumpHeld: this.keys.has('Space'), jumpReleased: this.jumpReleased }
    const previous = this.state
    this.state = this.runtime.invoke({ type: 'advance', steps, movement, ...(this.state.alpine ? { climbIntent: Number(this.keys.has('KeyS') || this.keys.has('ArrowDown')) - Number(this.keys.has('KeyW') || this.keys.has('ArrowUp')) } : {}) })
    this.jumpPressed = false; this.jumpReleased = false
    if (previous.deaths !== this.state.deaths || previous.attempts !== this.state.attempts || previous.phase !== this.state.phase) this.clearKeys()
  }
  dispose() {
    if (this.stopped) return
    this.clearKeys(); this.runtime.invoke({ type: 'dispose' }); this.stopped = true; this.listeners.clear()
  }
}
