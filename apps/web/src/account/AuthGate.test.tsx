import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthGate } from './AuthGate'
import { localApi } from '../projects/api'

afterEach(() => { cleanup(); vi.restoreAllMocks() })
describe('Account forms', () => {
  it('keeps account and local sketchbook navigation reachable in the narrow flow', () => {
    render(<AuthGate onAuthenticated={async () => {}} onLocal={() => {}} resetToken={null} />)
    expect(screen.getByRole('link', { name: /Swaybound/ })).toHaveAttribute('href', '/')
    expect(screen.getByRole('button', { name: /browser-only sketchbook/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Create an account' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Forgot password?' })).toBeEnabled()
  })
  it('sends registration to Better Auth and shows local verification before signing in', async () => {
    const auth = vi.spyOn(localApi, 'auth').mockResolvedValue({}); const signed = vi.fn(async () => {})
    render(<AuthGate onAuthenticated={signed} onLocal={() => {}} resetToken={null} />)
    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Paper author' } })
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'paper@swaybound.test' } })
    fireEvent.change(screen.getByLabelText(/Password/), { target: { value: 'Fictional-password-734!' } })
    fireEvent.submit(screen.getByRole('button', { name: /Create account/ }).closest('form')!)
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('ready for verification'))
    expect(auth).toHaveBeenCalledWith('sign-up/email', expect.objectContaining({ name: 'Paper author', email: 'paper@swaybound.test' }))
    expect(signed).not.toHaveBeenCalled()
    expect(screen.getByRole('link', { name: /Open local inbox/ })).toHaveAttribute('href', 'http://127.0.0.1:8025/')
  })
  it('preserves input and exposes sign-in errors, then only refreshes identity after successful sign-in', async () => {
    const auth = vi.spyOn(localApi, 'auth').mockRejectedValueOnce(new Error('Verify your local email first')).mockResolvedValue({})
    const signed = vi.fn(async () => {})
    render(<AuthGate onAuthenticated={signed} onLocal={() => {}} resetToken={null} />)
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'paper@swaybound.test' } })
    fireEvent.change(screen.getByLabelText(/Password/), { target: { value: 'Fictional-password-734!' } })
    const form = screen.getByRole('button', { name: /Sign in/ }).closest('form')!
    fireEvent.submit(form)
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Verify your local email first'))
    expect(signed).not.toHaveBeenCalled(); expect(screen.getByLabelText('Email address')).toHaveValue('paper@swaybound.test')
    fireEvent.submit(form); await waitFor(() => expect(signed).toHaveBeenCalledTimes(1)); expect(auth).toHaveBeenCalledTimes(2)
  })
  it('requires matching passwords and submits the captured reset token without storing it', async () => {
    const auth = vi.spyOn(localApi, 'auth').mockResolvedValue({})
    render(<AuthGate onAuthenticated={async () => {}} onLocal={() => {}} resetToken="fixture-token" />)
    fireEvent.change(screen.getByLabelText(/^New password/), { target: { value: 'A-fictional-new-password' } })
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'Different-test-password' } })
    const form = screen.getByRole('button', { name: /Update password/ }).closest('form')!
    fireEvent.submit(form); await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('do not match'))
    expect(auth).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'A-fictional-new-password' } })
    fireEvent.submit(form)
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Password updated'))
    expect(auth).toHaveBeenCalledWith('reset-password', { token: 'fixture-token', newPassword: 'A-fictional-new-password' })
  })
})
