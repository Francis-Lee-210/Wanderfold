import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@journalocracy/contracts'

export function PasswordField({ name, label, creating, describedBy, invalid, onInput }: {
  name: 'password' | 'confirmPassword' | 'currentPassword' | 'newPassword'
  label: string
  creating: boolean
  describedBy?: string
  invalid?: boolean
  onInput?: (event: FormEvent<HTMLInputElement>) => void
}) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  return <div className="password-field">
    <label htmlFor={id}>{label}</label>
    <div className="password-input-row">
      <input id={id} name={name} type={visible ? 'text' : 'password'}
        autoComplete={creating ? 'new-password' : 'current-password'}
        minLength={creating ? PASSWORD_MIN_LENGTH : undefined}
        maxLength={creating ? PASSWORD_MAX_LENGTH : undefined}
        aria-describedby={describedBy} aria-invalid={invalid || undefined} required onInput={onInput} />
      <button type="button" className="password-toggle" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
        aria-controls={id} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? 'Hide' : 'Show'}</button>
    </div>
  </div>
}
