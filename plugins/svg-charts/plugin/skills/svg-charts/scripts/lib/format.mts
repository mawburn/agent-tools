// A fixed locale, so that the same spec gives the same bytes on every machine.
const digits = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })

export function number(value: number, unit = '') {
  if (!Number.isFinite(value)) throw new TypeError(`not a finite number: ${value}`)
  let shown = digits.format(Math.abs(value))
  // A value that is not zero is never shown as zero.
  const tiny = value !== 0 && shown === '0'
  if (tiny) shown = value < 0 ? '>−0.001' : '<0.001'
  else if (value < 0) shown = `−${shown}`
  if (!unit) return shown
  // Symbols attach to the number; words and abbreviations are set off by a space.
  return `${shown}${/^[%°×‰′″]/.test(unit) ? '' : ' '}${unit}`
}

// A part of a whole, 0 to 1. Only a true 0 or 1 is shown as 0% or 100%.
export function percent(ratio: number) {
  const rounded = Math.round(ratio * 100)
  if (rounded === 0 && ratio > 0) return '<1%'
  if (rounded === 100 && ratio < 1) return '>99%'
  return number(rounded, '%')
}

// The change between two values of 0 or more, without a sign: direction is -1, 0 or 1 for the caller to show as it likes.
// A change from 0 has no percentage, so it is the absolute change.
export function change(from: number, to: number, unit?: string) {
  const direction = Math.sign(to - from)
  if (!direction) return { direction, amount: 'no change' }
  const ratio = Math.abs(to - from) / from
  if (!Number.isFinite(ratio * 100)) return { direction, amount: number(Math.abs(to - from), unit) }
  return { direction, amount: ratio < 1 ? percent(ratio) : number(Math.round(ratio * 100), '%') }
}
