import { AvatarName } from '../ui/Avatar'
import { useState } from 'react'
import type { AuthorProfile, AvatarId } from '@journalocracy/contracts'
import type { CommunityApi } from './api'
import { Feedback } from './ui'
import { useTask } from './async-state'

export function ProfileForm({ api, profile, avatarId, onSaved }: { api: CommunityApi; profile: AuthorProfile | null; avatarId?: AvatarId; onSaved: (profile: AuthorProfile | null) => void }) {
  const [name, setName] = useState(profile?.displayName ?? ''); const [bio, setBio] = useState(profile?.bio ?? '')
  const task = useTask(api)
  const [action, setAction] = useState<'save' | 'reload'>('save')
  return <section className="community-profile"><h2>{profile ? 'Author profile' : 'Choose your author name'}</h2><p>This name and biography appear beside your published stages. Your account email stays private.</p>{profile && <p><AvatarName name={profile.displayName} avatarId={avatarId ?? profile.avatarId} size={40} /></p>}<form onSubmit={event => { event.preventDefault(); setAction('save'); void task.run(() => api.saveProfile(profile?.revision ?? 0, name, bio), result => { onSaved(result) }) }}><fieldset disabled={task.busy}><label>Public display name<input required maxLength={60} value={name} onChange={event => setName(event.target.value)} autoComplete="nickname" /></label><label>About your stages<textarea maxLength={600} rows={3} value={bio} onChange={event => setBio(event.target.value)} /></label><button className="primary-button" type="submit" disabled={!name.trim()}>{task.busy && action === 'save' ? 'Saving profile…' : 'Save author profile'}</button><button type="button" onClick={() => { setAction('reload'); void task.run(() => api.profile(), onSaved) }}>{task.busy && action === 'reload' ? 'Reloading profile…' : 'Reload saved profile'}</button></fieldset></form><Feedback {...task} /></section>
}
