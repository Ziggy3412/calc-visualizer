import { Show, SignInButton, UserButton } from '@clerk/react'
import { authEnabled } from '../shared/auth'
import ProgressSync from './ProgressSync'

export default function AuthControls() {
  if (!authEnabled) return null
  return (
    <>
      <ProgressSync />
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button className="header-button library-button" aria-label="Sign in"><svg viewBox="0 0 20 20" aria-hidden="true" className="header-icon-small"><circle cx="10" cy="7" r="3.2"/><path d="M3.5 17c.8-3.3 3.4-5 6.5-5s5.7 1.7 6.5 5"/></svg><span className="header-label">Sign in</span></button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <UserButton />
      </Show>
    </>
  )
}
