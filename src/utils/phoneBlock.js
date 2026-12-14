// Phone numbers stay out of Fix9ja chat.
// This check mirrors the database trigger on messages.
// Normalise by removing spaces, dashes, dots and brackets.
// Then block Nigerian mobile forms plus any run of 10 or more digits.

export const PHONE_BLOCK_WARNING =
  'Phone numbers are not allowed in chat. Keep all talk inside Fix9ja so your job stays protected.'

export const containsPhoneNumber = (text) => {
  if (!text) return false
  const cleaned = String(text).replace(/[\s\-.\(\)]/g, '')
  return (
    /(^|\D)0[789][01]\d{8}(\D|$)/.test(cleaned) ||
    /(^|\D)234[789][01]\d{8}(\D|$)/.test(cleaned) ||
    /\d{10,}/.test(cleaned)
  )
}
