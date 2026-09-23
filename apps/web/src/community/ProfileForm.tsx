import { useState } from 'react'
import type { AuthorProfile } from '@journalocracy/contracts'
import type { CommunityApi } from './api'
import { Feedback } from './ui'
import { useTask } from './async-state'

export function ProfileForm({ api, profile, onSaved }: { api: CommunityApi; profile: AuthorProfile | null; onSaved: (profile: AuthorProfile | null) => void }) {
  const [name, setName] = useState(profile?.displayName ?? ''); const [bio, setBio] = useState(profile?.bio ?? '')
  const task = useTask(api)
  return <section className="community-profile"><p className="eyebrow">YOUR PUBLIC BYLINE</p><h2>{profile ? 'Author profile' : 'Choose your author name'}</h2><p>This name and biography appear beside your published stages. Your account email stays private.</p><form onSubmit={event => { event.preventDefault(); void task.run(() => api.saveProfile(profile?.revision ?? 0, name, bio), result => { onSaved(result) }) }}><fieldset disabled={task.busy}><label>Public display name<input required maxLength={60} value={name} onChange={event => setName(event.target.value)} autoComplete="nickname" /></label><label>About your stages<textarea maxLength={600} rows={3} value={bio} onChange={event => setBio(event.target.value)} /></label><button className="primary-button" type="submit" disabled={!name.trim()}>Save author profile</button><button type="button" onClick={() => { void task.run(() => api.profile(), onSaved) }}>Reload saved profile</button></fieldset></form><Feedback {...task} /></section>
}
