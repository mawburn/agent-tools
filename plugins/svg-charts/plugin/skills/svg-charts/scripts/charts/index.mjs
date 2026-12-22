// One line per chart type; the name here is the spec's `type`. A chart module exports:
//   read(data, v, spec) check `data` with the validator and return what draw needs; spec holds the checked shared keys
//   draw(data, ctx)     return { body, bottom, desc, defs, legend }, starting at ctx.top between ctx.left and ctx.right.
//                       legend is optional: [{ name, color, ring }], drawn by the card at its foot
export * as bar from './bar.mjs'
export * as paired from './paired.mjs'
export * as stacked from './stacked.mjs'
export * as histogram from './histogram.mjs'
export * as line from './line.mjs'
export * as dumbbell from './dumbbell.mjs'
export * as donut from './donut.mjs'
export * as stats from './stats.mjs'
