export const r1 = (n: number) => Math.round(n * 10) / 10

// Mark lengths for values that start at zero. The range comes from the data, so the largest always fills the space.
// A value that is not zero stays visible; zero draws nothing.
export function lengths(values: number[], full: number) {
  const max = Math.max(0, ...values) || 1
  return values.map((v) => (v === 0 ? 0 : Math.max(2, r1((v / max) * full))))
}

// A value axis with round steps that always contains the data and zero. at(value) is its place, from 0 to 1.
// `whole` is for counts, which have no half steps.
export function axis(values: number[], { count = 4, whole = false } = {}) {
  const min = Math.min(0, ...values)
  // Nothing but zeros: 0 to 1.
  const max = Math.max(0, ...values) || (min < 0 ? 0 : 1)
  const raw = (max - min) / count
  const power = 10 ** Math.floor(Math.log10(raw))
  let step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw * (1 - 1e-9)) ?? 10 * power
  if (whole) step = Math.max(1, step)
  const from = Math.floor(min / step)
  const to = Math.max(from + 1, Math.ceil(max / step))
  // toPrecision removes binary noise such as 0.30000000000000004, and + 0 turns -0 into 0.
  const ticks = Array.from({ length: to - from + 1 }, (_, i) => Number(((from + i) * step).toPrecision(12)) + 0)
  const lo = ticks[0]
  const hi = ticks.at(-1)!
  return { ticks, step, lo, hi, at: (value: number) => (value - lo) / (hi - lo) }
}

export type Axis = ReturnType<typeof axis>
