import { useEffect, useRef, useState } from 'react'
import { useUser } from '@clerk/react'
import { authEnabled, isWeb } from '../shared/auth'
import { dismissDialogOutside } from '../shared/dialogDismiss'
import { FEEDBACK_SECTIONS, cleanSectionRatings } from '../shared/feedbackSections'
import './FeedbackButton.css'

const MAX_LENGTH = 2000
const RATING_LABELS = ['', 'Not useful', 'Needs work', 'It is okay', 'Pretty good', 'Love it']

// Only rendered when Clerk is on, so useUser always has its provider.
function SignedInEmail({ onEmail }) {
  const { user } = useUser()
  const address = user?.primaryEmailAddress?.emailAddress
  useEffect(() => { if (address) onEmail(address) }, [address, onEmail])
  return null
}

const STAR_PATH = 'M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z'

// Five stars that act as one radio group: Tab reaches the group once, and the
// arrow keys move between stars. Clicking the chosen star again clears it.
function Stars({ value, onChange, label, small = false, onHover }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  const buttons = useRef([])

  function preview(n) { setHover(n); onHover?.(n) }

  function onKeyDown(event) {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key]
    let next = step ? Math.min(5, Math.max(1, (value || 0) + step)) : null
    if (event.key === 'Home') next = 1
    if (event.key === 'End') next = 5
    if (next == null) return
    event.preventDefault()
    onChange(next)
    buttons.current[next - 1]?.focus()
  }

  return (
    <div
      className={`feedback-stars${small ? ' small' : ''}`}
      role="radiogroup"
      aria-label={label}
      onMouseLeave={() => preview(0)}
      onKeyDown={onKeyDown}
    >
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          ref={el => { buttons.current[n - 1] = el }}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} of 5 stars`}
          tabIndex={n === (value || 1) ? 0 : -1}
          className={`feedback-star ${n <= shown ? 'filled' : ''}`}
          onMouseEnter={() => preview(n)}
          onClick={() => onChange(value === n ? 0 : n)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={STAR_PATH} /></svg>
        </button>
      ))}
    </div>
  )
}

function OverallRating({ value, onChange }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <div className="feedback-rating">
      <Stars value={value} onChange={onChange} label="Overall rating" onHover={setHover} />
      <span className="feedback-rating-label">{shown ? RATING_LABELS[shown] : 'Tap a star'}</span>
    </div>
  )
}

function SectionRatings({ values, onChange }) {
  return (
    <fieldset className="feedback-sections">
      <legend>Rate each part <span>(optional)</span></legend>
      {FEEDBACK_SECTIONS.map(({ id, label }) => {
        const value = values[id] || 0
        return (
          <div className="feedback-section-row" key={id}>
            <span className="feedback-section-label">{label}</span>
            <Stars small value={value} label={label} onChange={n => onChange({ ...values, [id]: n })} />
            <span className={`feedback-section-score${value ? '' : ' empty'}`} aria-hidden="true">{value || '–'}/5</span>
          </div>
        )
      })}
    </fieldset>
  )
}

export default function FeedbackButton({ currentTool }) {
  const dialogRef = useRef(null)
  const [rating, setRating] = useState(0)
  const [sections, setSections] = useState({})
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [error, setError] = useState('')

  // The feedback endpoint only exists on the website, not in the desktop app.
  if (!isWeb) return null

  const ratedSections = cleanSectionRatings(sections)
  const canSend = rating > 0 || Object.keys(ratedSections).length > 0 || message.trim().length >= 3

  function open() {
    if (status !== 'sending') { setStatus('idle'); setError('') }
    dialogRef.current.showModal()
  }

  async function submit(event) {
    event.preventDefault()
    setStatus('sending')
    setError('')
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: rating || null, sections: ratedSections, message, email, website, page: currentTool || 'home' }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
      setStatus('sent')
      setMessage('')
      setRating(0)
      setSections({})
    } catch (err) {
      setStatus('error')
      setError(err.message)
    }
  }

  return (
    <>
      {authEnabled && <SignedInEmail onEmail={setEmail} />}
      <button className="header-button library-button" aria-haspopup="dialog" aria-label="Feedback" onClick={open}><svg viewBox="0 0 20 20" aria-hidden="true" className="header-icon-small"><path d="M4 4h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/></svg><span className="header-label">Feedback</span></button>
      <dialog aria-label="Send feedback" className="tool-dialog feedback-dialog" ref={dialogRef} onPointerDown={dismissDialogOutside}>
        <button className="dialog-close" aria-label="Close feedback" onClick={() => dialogRef.current.close()}>×</button>
        {status === 'sent' ? (
          <div className="feedback-sent">
            <h2>Thank you!</h2>
            <p>Your feedback was sent.</p>
            <div className="feedback-actions">
              <button type="button" className="feedback-secondary" onClick={() => setStatus('idle')}>Send more</button>
              <button type="button" className="feedback-submit" onClick={() => dialogRef.current.close()}>Done</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit}>
            <header className="feedback-head">
              <h2>How is Calc Visualizer?</h2>
              <p>Rate it overall, rate the parts you used, or write a message. Any of these is enough.</p>
            </header>

            <OverallRating value={rating} onChange={setRating} />

            <SectionRatings values={sections} onChange={setSections} />

            <div className="feedback-field">
              <label htmlFor="feedback-message">Tell us more <span>(optional)</span></label>
              <textarea id="feedback-message" maxLength={MAX_LENGTH} rows={4} placeholder="What is working, what is broken, or what would you like to see?" value={message} onChange={e => setMessage(e.target.value)} />
              {message.length > MAX_LENGTH * 0.8 && <span className="feedback-count">{message.length} / {MAX_LENGTH}</span>}
            </div>

            <div className="feedback-field">
              <label htmlFor="feedback-email">Email <span>(optional, if you would like a reply)</span></label>
              <input id="feedback-email" type="email" maxLength={200} placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
            </div>

            <input className="feedback-trap" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={e => setWebsite(e.target.value)} />

            {status === 'error' && <p className="feedback-error" role="alert">{error}</p>}

            <div className="feedback-actions">
              <button type="submit" className="feedback-submit" disabled={status === 'sending' || !canSend}>
                {status === 'sending' ? 'Sending…' : 'Send feedback'}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  )
}
