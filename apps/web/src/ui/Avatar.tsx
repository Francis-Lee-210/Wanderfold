import { avatarPath, DEFAULT_AVATAR_ID } from '@journalocracy/contracts'
import './avatar.css'

export function Avatar({ avatarId, size = 28, label = '' }: { avatarId?: string | null; size?: number; label?: string }) {
  const src = avatarPath(avatarId)
  return <img className="user-avatar" src={src} width={size} height={size} style={{ width: size, height: size }} alt={label} decoding="async" onError={event => {
    const fallback = avatarPath(DEFAULT_AVATAR_ID)
    if (event.currentTarget.getAttribute('src') !== fallback) event.currentTarget.src = fallback
  }} />
}

/** The adjacent name labels the person; the portrait itself is decorative. */
export function AvatarName({ name, avatarId, size = 24 }: { name: string; avatarId?: string | null; size?: number }) {
  return <span className="avatar-name"><Avatar avatarId={avatarId} size={size} /><span className="avatar-name-label">{name}</span></span>
}
