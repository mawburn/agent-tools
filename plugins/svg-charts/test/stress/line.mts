import type { StressCases } from '../helpers.mts'

export default {
  'close bottom': { data: { x: ['1', '2', '3'], series: [{ name: 'main', values: [30, 10, 0.2] }, { name: 'branch', values: [20, 5, 0] }] } },
  'close ends': { data: { x: ['1', '2', '3'], series: [{ name: 'main', values: [10, 30, 41] }, { name: 'branch', values: [20, 35, 40] }] } },
  'close top': { data: { x: ['1', '2', '3'], series: [{ name: 'main', values: [10, 80, 100] }, { name: 'branch', values: [20, 60, 99.5] }] } },
  'crossing zero': {
    data: { x: ['1', '2', '3', '4'], series: [{ name: 'main', values: [20, -10, 15, -25] }, { name: 'branch', values: [-15, 30, -5, 10] }] },
  },
  equal: {
    unit: '%',
    data: { x: ['1', '2', '3', '4'], series: [{ name: 'main', values: [50, 50, 50, 50] }, { name: 'branch', values: [50, 50, 50, 50] }] },
  },
  fewest: { data: { x: ['before', 'after'], series: [{ name: 'main', values: [3, 5] }] } },
  huge: { data: { x: ['1', '2', '3'], series: [{ name: 'main', values: [1.2e9, 3.4e9, 9.9e9] }, { name: 'branch', values: [2e9, 2.5e9, 7e9] }] } },
  'long text': {
    title: 'A very long title about how battles stay short even as the stages get much harder for every bot run',
    unit: 'ms',
    subtitle: 'An equally long subtitle describing what was measured, how it was measured, on which machine, with which seeds, and why anyone should care about any of it at all',
    callout: { value: '−16 s', label: 'shorter at stage 10' },
    data: {
      x: ['an extremely long label for the very first point on the axis', 'a second extremely long label that goes on and on', 'the last one is also far too long to be shown completely'],
      series: [
        { name: 'the main branch before any of these changes were made', values: [100, 2000, 1500] },
        { name: 'src/features/battle/simulation/very-long-branch-name.ts', values: [300, 1200, 1490] },
      ],
    },
  },
  'max points': {
    unit: 'ms',
    data: {
      x: ['run 1', 'run 2', 'run 3', 'run 4', 'run 5', 'run 6', 'run 7', 'run 8', 'run 9', 'run 10', 'run 11', 'run 12', 'run 13', 'run 14', 'run 15', 'run 16', 'run 17', 'run 18', 'run 19', 'run 20', 'run 21', 'run 22', 'run 23', 'run 24', 'run 25', 'run 26', 'run 27', 'run 28', 'run 29', 'run 30', 'run 31', 'run 32', 'run 33', 'run 34', 'run 35', 'run 36', 'run 37', 'run 38', 'run 39', 'run 40', 'run 41', 'run 42', 'run 43', 'run 44', 'run 45', 'run 46', 'run 47', 'run 48', 'run 49', 'run 50', 'run 51', 'run 52', 'run 53', 'run 54', 'run 55', 'run 56', 'run 57', 'run 58', 'run 59', 'run 60'],
      series: [
        {
          name: 'main',
          values: [40, 47, 54, 60, 66, 70, 74, 77, 78, 78, 77, 75, 72, 68, 64, 59, 54, 49, 45, 41, 37, 35, 33, 33, 34, 36, 39, 44, 49, 55, 62, 69, 75, 82, 89, 95, 100, 104, 107, 109, 110, 109, 108, 105, 102, 97, 93, 88, 83, 78, 74, 70, 67, 65, 65, 65, 67, 69, 73, 78],
        },
        {
          name: 'branch',
          values: [60, 65, 70, 75, 80, 85, 89, 92, 95, 98, 100, 101, 102, 102, 101, 100, 99, 97, 94, 91, 88, 85, 82, 79, 76, 72, 70, 67, 65, 64, 63, 62, 62, 63, 64, 66, 69, 72, 75, 79, 84, 89, 94, 99, 104, 109, 115, 120, 124, 129, 133, 136, 139, 142, 144, 145, 146, 146, 145, 144],
        },
      ],
    },
  },
  'name collision': {
    fails: /both shorten to/,
    data: {
      x: ['1', '2'],
      series: [
        { name: 'the main branch before any of these changes were made, run A, finished', values: [1, 2] },
        { name: 'the main branch before any of these changes were made, run B, finished', values: [2, 3] },
      ],
    },
  },
  negative: {
    unit: '°C',
    data: { x: ['1', '2', '3', '4'], series: [{ name: 'main', values: [-5, -12, -30, -28] }, { name: 'branch', values: [-2, -20, -15, -40] }] },
  },
  'non latin': {
    title: 'Сражения остаются короткими — 戦闘は短いまま',
    data: { x: ['Ωμέγα', '第二段階', 'שלב'], series: [{ name: 'основная ветка', values: [1, 4, 9] }, { name: '新しいブランチ 🚀', values: [2, 3, 7] }] },
  },
  tiny: {
    data: { x: ['1', '2', '3'], series: [{ name: 'main', values: [0.004, 0.006, 0.0051] }, { name: 'branch', values: [0.002, 0.0101, 0.00002] }] },
  },
  'too many': {
    fails: /data\.x: expected an array of 2 to 60 labels/,
    data: { x: Array.from({ length: 61 }, (_, i) => `${i + 1}`), series: [{ name: 'a', values: Array.from({ length: 61 }, (_, i) => i + 1) }] },
  },
  'unit too wide': {
    fails: /too wide for the axis/,
    unit: 'microseconds per battle round',
    data: { x: ['1', '2'], series: [{ name: 'main', values: [100000, 200000] }, { name: 'branch', values: [2, 3] }] },
  },
  zeros: { data: { x: ['1', '2', '3'], series: [{ name: 'main', values: [0, 0, 0] }, { name: 'branch', values: [0, 0, 0] }] } },
} satisfies StressCases
