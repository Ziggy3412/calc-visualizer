// The parts of the app people can rate on their own, each out of 5 stars.
// Shared by the feedback form and the /api/feedback function so both agree.
export const FEEDBACK_SECTIONS = [
  { id: 'graphs', label: 'Graphs' },
  { id: 'explanations', label: 'Explanations' },
  { id: 'practice', label: 'Practice' },
  { id: 'ease', label: 'Ease of use' },
  { id: 'speed', label: 'Speed' },
  { id: 'design', label: 'Design' },
]

// Keeps only known sections with whole-number ratings from 1 to 5.
export function cleanSectionRatings(input) {
  const out = {}
  if (!input || typeof input !== 'object') return out
  for (const { id } of FEEDBACK_SECTIONS) {
    const value = input[id]
    if (Number.isInteger(value) && value >= 1 && value <= 5) out[id] = value
  }
  return out
}

export function starText(value) {
  return '★'.repeat(value) + '☆'.repeat(5 - value)
}
