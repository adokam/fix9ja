// Phone numbers stay out of Fix9ja chat.
// This check mirrors the single message rules in the database trigger.
// The database also blocks digit only messages sent one after another.

export const PHONE_BLOCK_WARNING =
  'Phone numbers are not allowed in chat. Keep all talk inside Fix9ja so your job stays protected.'

const CONTACT_WORDS =
  /\b(call|whatsapp|phone|number|dial|contact)\b|\breach\s+me\b|\btext\s+me\b|\bmessage\s+me\b/i

const NUMBER_WORDS = new Set([
  'zero', 'oh', 'one', 'two', 'three', 'four',
  'five', 'six', 'seven', 'eight', 'nine',
])

const hasNumberWordRun = (text) => {
  const tokens = String(text).toLowerCase().match(/[a-z]+/g) || []
  let run = 0
  for (const token of tokens) {
    if (NUMBER_WORDS.has(token)) {
      run += 1
      if (run >= 5) return true
    } else {
      run = 0
    }
  }
  return false
}

export const containsPhoneNumber = (text) => {
  if (!text) return false
  const value = String(text)
  const cleaned = value.replace(/[\s\-.()]/g, '')
  const digitCount = (value.match(/\d/g) || []).length
  return (
    /\d{7,}/.test(cleaned) ||
    (CONTACT_WORDS.test(value) && digitCount >= 5) ||
    hasNumberWordRun(value)
  )
}
