import type { StressCases } from '../helpers.mts'

export default {
  equal: { unit: '%', data: [{ label: 'a', value: 25 }, { label: 'b', value: 25 }, { label: 'c', value: 25 }, { label: 'd', value: 25 }] },
  huge: { unit: 'MB', data: [{ label: 'big', value: 6000000 }, { label: 'bigger', value: 9000000 }] },
  'label collision': {
    fails: /data\[1\]\.label and data\[0\]\.label: both shorten to/,
    data: [
      { label: 'Time spent waiting for the database server, replica A', value: 1 },
      { label: 'Time spent waiting for the database server, replica B', value: 2 },
    ],
  },
  'long text': {
    title: 'A very long title that keeps going so that it has to wrap onto a second and maybe a third line',
    source: 'git log --since="1 week" main, with a rather long explanation of where this came from',
    kicker: 'Long text',
    subtitle: 'A long subtitle that also needs to wrap because it says a lot about what was measured and when',
    callout: { value: '41%', label: 'is in one very long file path' },
    data: [
      { label: 'src/components/dashboard/widgets/RevenueBreakdownChart.tsx', value: 41 },
      { label: 'time spent waiting for the database server to answer', value: 30 },
      { label: 'short', value: 29 },
    ],
  },
  negative: {
    fails: /data\[1\]\.value: expected a finite number above 0, received -3/,
    data: [{ label: 'a', value: 1 }, { label: 'b', value: -3 }],
  },
  'non latin': {
    unit: 'ГБ',
    data: [{ label: 'コードとアセットの合計サイズです長い名前', value: 5 }, { label: 'Данные приложения', value: 3 }, { label: 'Ελληνικά 🎵', value: 2 }],
  },
  small: { data: [{ label: 'tiny', value: 4e-12 }, { label: 'tinier', value: 2e-12 }] },
  'three tiny': { data: [{ label: 'main', value: 1000000 }, { label: 'one', value: 1 }, { label: 'two', value: 1 }, { label: 'three', value: 1 }] },
  'tiny slice': { unit: 'ms', data: [{ label: 'nearly all', value: 99.99 }, { label: 'sliver', value: 0.01 }] },
  'too many': {
    fails: /data: expected an array of 2 to 4 rows, received an array of 5/,
    data: [{ label: 'a', value: 1 }, { label: 'b', value: 2 }, { label: 'c', value: 3 }, { label: 'd', value: 4 }, { label: 'e', value: 5 }],
  },
  'total too wide': {
    fails: /data: the total is too wide for the middle of the ring/,
    data: [{ label: 'a', value: 1e15 }, { label: 'b', value: 1e15 }],
  },
  two: { data: [{ label: 'yes', value: 2 }, { label: 'no', value: 1 }] },
  'unit too long': {
    fails: /unit: too long for the middle of the ring/,
    unit: 'requests per second',
    data: [{ label: 'a', value: 1 }, { label: 'b', value: 2 }],
  },
  zero: { fails: /data\[1\]\.value: expected a finite number above 0, received 0/, data: [{ label: 'a', value: 1 }, { label: 'b', value: 0 }] },
} satisfies StressCases
