// Google Apps Script for the Calc Visualizer feedback sheet.
// Paste this into the sheet: Extensions → Apps Script, replace everything, save,
// then Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone).
// Put the same SECRET in Vercel as FEEDBACK_SHEET_SECRET, and the web app URL
// as FEEDBACK_SHEET_URL.

const SECRET = 'PASTE_YOUR_SECRET_HERE'
// Rated parts come after the original columns, so older rows still line up.
const SECTIONS = [
  ['graphs', 'Graphs'],
  ['explanations', 'Explanations'],
  ['practice', 'Practice'],
  ['ease', 'Ease of use'],
  ['speed', 'Speed'],
  ['design', 'Design'],
]
const HEADERS = ['Sent', 'Overall rating', 'Message', 'Email', 'Visualizer', 'GitHub issue'].concat(SECTIONS.map(s => s[1] + ' (out of 5)'))

function doPost(e) {
  let data
  try { data = JSON.parse(e.postData.contents) } catch (err) { return reply('bad request') }
  if (!SECRET || SECRET === 'PASTE_YOUR_SECRET_HERE' || data.secret !== SECRET) return reply('forbidden')

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0]
  // Writes the header row on a new sheet, and adds the section columns to a
  // sheet made by the earlier version of this script.
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() < HEADERS.length) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold')
    sheet.setFrozenRows(1)
  }
  const sections = data.sections || {}
  sheet.appendRow([
    data.sent ? new Date(data.sent) : new Date(),
    data.rating || '',
    safe(data.message),
    safe(data.email),
    safe(data.page),
    safe(data.issueUrl),
  ].concat(SECTIONS.map(s => {
    const value = Number(sections[s[0]])
    return value >= 1 && value <= 5 ? Math.round(value) : ''
  })))
  return reply('ok')
}

// Text starting with = + - or @ would be run as a formula; store it as plain text.
function safe(value) {
  const text = String(value || '').slice(0, 5000)
  return /^[=+\-@]/.test(text) ? "'" + text : text
}

function reply(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.TEXT)
}
