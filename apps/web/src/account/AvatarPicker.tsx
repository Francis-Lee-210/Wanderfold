import { useId, useState } from 'react'
import { AVATARS, DEFAULT_AVATAR_ID } from '@journalocracy/contracts'
import type { AvatarId } from '@journalocracy/contracts'
import { useModalDialog } from '../dialog/use-modal-dialog'
import { Avatar } from '../ui/Avatar'
import './avatar-picker.css'

const chapters = [
  ['5-1', 'Glowworm Cavern'], ['5-2', 'Alpine Ascent'],
  ['5-3', 'New Zealand Journey'], ['5-4', 'Round Door Journey'],
] as const

export function AvatarPicker({ saved, busy, error, onSave, onClose }: {
  saved: AvatarId; busy: boolean; error: string; onSave: (id: AvatarId) => void; onClose: () => void
}) {
  const [selected, setSelected] = useState(saved)
  const [chapter, setChapter] = useState('All')
  const titleId = useId(), hintId = useId()
  const dialog = useModalDialog(onClose, busy)
  const choice = AVATARS.find(avatar => avatar.id === selected)!
  return <div className="avatar-picker-backdrop"><section className="avatar-picker" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={hintId} aria-busy={busy} {...dialog}>
    <header className="avatar-picker-heading"><div><p className="eyebrow">YOUR TRAVELLER</p><h2 id={titleId}>Choose your avatar</h2><p id={hintId}>Pick a moment from your journey. Save to use it across your account and community bylines.</p></div><button type="button" onClick={onClose} disabled={busy} aria-label="Close avatar picker">×</button></header>
    <div className="avatar-picker-filters" role="group" aria-label="Avatar chapters">{['All', ...chapters.map(([id]) => id)].map(id => <button type="button" key={id} aria-pressed={chapter === id} disabled={busy} onClick={() => setChapter(id)}>{id === 'All' ? 'All scenes' : id}</button>)}</div>
    <div className="avatar-picker-options"><fieldset disabled={busy}><legend className="sr-only">Avatar</legend>
      {(['Default', ...chapters.map(([id]) => id)] as const).filter(id => id === 'Default' || chapter === 'All' || chapter === id).map(id => <section className="avatar-picker-chapter" key={id} aria-label={id === 'Default' ? 'Default avatar' : `${id} ${chapters.find(([key]) => key === id)![1]}`}>
        <h3>{id === 'Default' ? 'App icon' : `${id} · ${chapters.find(([key]) => key === id)![1]}`}</h3><div className="avatar-picker-grid">{AVATARS.filter(avatar => avatar.chapter === id).map(avatar => <label key={avatar.id} className={`avatar-option${selected === avatar.id ? ' is-selected' : ''}`}>
          <input type="radio" name="avatar" value={avatar.id} checked={selected === avatar.id} onChange={() => setSelected(avatar.id)} />
          <Avatar avatarId={avatar.id} size={76} /><span>{avatar.id === DEFAULT_AVATAR_ID ? 'App icon (default)' : avatar.name}</span>
        </label>)}</div>
      </section>)}
    </fieldset></div>
    <footer className="avatar-picker-footer"><div className="avatar-picker-selection"><Avatar avatarId={selected} size={56} /><div><strong>{choice.name}</strong><small>{selected === saved ? 'Current avatar' : 'Preview · not saved yet'}</small></div></div><div className="avatar-picker-actions"><button type="button" disabled={busy} onClick={onClose}>Cancel</button><button type="button" className="primary-button" disabled={busy || selected === saved} onClick={() => onSave(selected)}>{busy ? 'Saving avatar…' : 'Save avatar'}</button></div>{error && <p role="alert" className="account-error">{error}</p>}</footer>
  </section></div>
}
