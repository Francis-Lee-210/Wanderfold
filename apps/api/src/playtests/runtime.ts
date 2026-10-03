import { WORKSHOP_RUNTIME_SUPPORT, type RuntimeSupport } from '@journalocracy/contracts'

/** Reviewed per-pack execution capabilities, shared with snapshot validation.
 * Palette visibility and catalogue membership never grant remote execution.
 * Paper keeps its existing profile; the three ordinary gouache themes use
 * their verified component/background versions. Device acceptance is recorded
 * separately from a protocol grant. */
export const LOCAL_PLAYTEST_RUNTIME: RuntimeSupport = WORKSHOP_RUNTIME_SUPPORT
