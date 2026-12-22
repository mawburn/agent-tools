import type { StressCases } from '../helpers.mts'

export default {
  equal: {
    title: 'Every part equal',
    data: {
      series: ['passed', 'failed', 'skipped', 'timed out', 'cancelled'],
      rows: [{ label: 'row 1', values: [1, 1, 1, 1, 1] }, { label: 'row 2', values: [2, 2, 2, 2, 2] }],
    },
  },
  'huge tiny': {
    title: 'Huge and tiny numbers',
    data: { series: ['a', 'b'], rows: [{ label: 'row 1', values: [1e12, 1] }, { label: 'row 2', values: [0.000001, 0.000002] }] },
  },
  'long text': {
    title: 'A very long title that has to wrap over more than one line because it says far too much',
    callout: { value: '75%', label: 'finished without any problem' },
    data: {
      series: ['outcomes that finished without any problem at all on the first try', 'everything that did not finish'],
      rows: [
        { label: 'A very long row label that goes on well past any sensible column width for a chart', values: [3, 1] },
        { label: 'src/components/dashboard/widgets/charts/RevenueBreakdownChartContainer.tsx', values: [1, 1] },
      ],
    },
  },
  max: {
    title: 'Five outcomes across ten suites',
    unit: 'runs',
    data: {
      series: ['passed', 'failed', 'skipped', 'timed out', 'cancelled'],
      rows: Array.from({ length: 10 }, (_, i) => ({ label: `suite ${i + 1}`, values: [40 + i, 25, 15, 10, 4] })),
    },
  },
  negative: {
    fails: /data\.rows\[0\]\.values\[1\]: expected a finite number, 0 or more, received -1/,
    data: { series: ['a', 'b'], rows: [{ label: 'row 1', values: [5, -1] }] },
  },
  'non latin': {
    title: '非ラテン文字のテキスト',
    unit: '回',
    data: { series: ['成功した実行', 'Неудача', '🙂 ok'], rows: [{ label: '本番ブランチ', values: [8, 1, 1] }, { label: 'Ветка разработки', values: [5, 4, 1] }] },
  },
  one: { title: 'One row with one part at zero', data: { series: ['yes', 'no'], rows: [{ label: 'All', values: [1, 0] }] } },
  'series collision': {
    fails: /data\.series\[0\] and data\.series\[1\]: both shorten to/,
    data: {
      series: ['the number of runs that ended in a win A', 'the number of runs that ended in a win B'],
      rows: [{ label: 'row 1', values: [1, 1] }],
    },
  },
  slivers: {
    title: 'Tiny parts stay visible',
    data: {
      series: ['passed', 'failed', 'skipped', 'timed out', 'cancelled'],
      rows: [
        { label: 'row 1', values: [1000, 1, 1, 1, 1] },
        { label: 'row 2', values: [1, 1, 1, 1, 1000] },
        { label: 'row 3', values: [1, 500, 1, 1, 1] },
        { label: 'row 4', values: [1, 1, 1000, 1, 1] },
      ],
    },
  },
  'too many rows': {
    fails: /data\.rows: expected an array of 1 to 10 rows, received an array of 11/,
    data: { series: ['a', 'b'], rows: Array.from({ length: 11 }, (_, i) => ({ label: `row ${i + 1}`, values: [1, 1] })) },
  },
  'too many series': {
    fails: /data\.series: expected an array of 2 to 5 names, received an array of 6/,
    data: { series: ['passed', 'failed', 'skipped', 'timed out', 'flaky', 'cancelled'], rows: [{ label: 'row 1', values: [1, 1, 1, 1, 1, 1] }] },
  },
  'total too wide': {
    fails: /data: the totals are too wide/,
    unit: 'requests per second per connected client, averaged over the whole of the run',
    data: { series: ['a', 'b'], rows: [{ label: 'row 1', values: [2, 1] }] },
  },
  'zero row': {
    fails: /data\.rows\[1\]\.values: expected values that add up to more than 0, received 0/,
    data: { series: ['a', 'b'], rows: [{ label: 'row 1', values: [1, 2] }, { label: 'row 2', values: [0, 0] }] },
  },
  zeros: {
    title: 'Zero parts draw nothing',
    data: {
      series: ['a', 'b', 'c', 'd'],
      rows: [{ label: 'row 1', values: [0, 5, 0, 5] }, { label: 'row 2', values: [7, 0, 0, 0] }, { label: 'row 3', values: [0, 0, 0, 2] }],
    },
  },
} satisfies StressCases
