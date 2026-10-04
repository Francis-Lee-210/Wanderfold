import { PaperSelect } from '../../ui/PaperSelect'
import { ALPINE_BACKGROUND, LEVEL_THEMES } from '@journalocracy/contracts'
import type { LevelThemeId } from '@journalocracy/contracts'
import { useMemo } from 'react'
import { AUTHORING_PACKS, blankThemeSheet, defaultThemeProfile, packLabel, sceneChoices } from '../authoring-policy'
import type { AuthoringPack, ThemeProfile } from '../authoring-policy'
import { MapThumbnail } from './MapThumbnail'

export function ThemeFields({ profile, onChange, disabled = false, showBackground = false, showPreview = false }: { profile: ThemeProfile; onChange: (profile: ThemeProfile) => void; disabled?: boolean; showBackground?: boolean; showPreview?: boolean }) {
  const scenes = sceneChoices(profile.assetPackId)
  const { assetPackId, themeId, alpineBackground } = profile
  const preview = useMemo(() => showPreview ? blankThemeSheet('Scene artwork', { assetPackId, ...(themeId ? { themeId } : {}), ...(alpineBackground ? { alpineBackground } : {}) }, { width: 32, height: 18, tileSize: 32 }) : null, [showPreview, assetPackId, themeId, alpineBackground])
  return <div className="theme-fields">
    <label className="theme-choice">Theme<PaperSelect aria-label="Theme" value={profile.assetPackId} disabled={disabled} onChange={event => onChange(defaultThemeProfile(event.target.value as AuthoringPack))}>
      {AUTHORING_PACKS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      {profile.assetPackId === 'pixel-ruins-v1' && <option value="pixel-ruins-v1" hidden disabled>Retired · choose a theme</option>}
    </PaperSelect></label>
    {scenes.length > 0 && <label className="theme-choice">Scene<PaperSelect aria-label="Scene" disabled={disabled} value={profile.themeId ?? ''} onChange={event => onChange({ ...profile, themeId: event.target.value as LevelThemeId })}>
      {!profile.themeId && <option value="" disabled>Legacy appearance · choose a scene</option>}
      {scenes.map(id => <option key={id} value={id}>{LEVEL_THEMES[id].label.split(' · ')[1]}</option>)}
    </PaperSelect></label>}
    {showBackground && profile.assetPackId === 'alpine-gouache-v1' && <label className="theme-background"><input type="checkbox" disabled={disabled} checked={profile.alpineBackground === ALPINE_BACKGROUND} onChange={event => { const next = { ...profile }; if (event.target.checked) next.alpineBackground = ALPINE_BACKGROUND; else delete next.alpineBackground; onChange(next) }} />Extending mountain background</label>}
    {preview && <MapThumbnail document={preview} title={profile.themeId ? LEVEL_THEMES[profile.themeId].label : packLabel(profile.assetPackId)} scenePreview />}
  </div>
}
