import type { StressCases } from '../helpers.mts'

export default {
  'all zero': { data: { series: ['before', 'after'], rows: [{ label: 'a', values: [0, 0] }, { label: 'b', values: [0, 0] }] } },
  equal: {
    data: {
      series: ['before', 'after'],
      rows: [
        { label: 'row 1', values: [7, 7] },
        { label: 'row 2', values: [7, 7] },
        { label: 'row 3', values: [7, 7] },
        { label: 'row 4', values: [7, 7] },
      ],
    },
  },
  'huge tiny': { data: { series: ['before', 'after'], rows: [{ label: 'huge', values: [9e9, 8e9] }, { label: 'tiny', values: [0.00001, 1] }] } },
  'label collision': {
    fails: /data\.rows\[0\]\.label and data\.rows\[1\]\.label: both shorten to/,
    data: { series: ['before', 'after'], rows: Array.from({ length: 12 }, (_, i) => ({ label: `configuration_of_service_${i}`, values: [1, 2] })) },
  },
  'long text': {
    title: 'A very long title that keeps going so that it has to wrap over more than one line of the card header area',
    data: {
      series: ['the results measured before the change was merged into main', 'the results measured after it'],
      rows: [
        { label: '0 The time that a request spends waiting for the database server', values: [3, 2] },
        { label: '1 The time that a request spends waiting for the database server', values: [4, 2] },
        { label: '2 The time that a request spends waiting for the database server', values: [5, 2] },
        { label: '3 The time that a request spends waiting for the database server', values: [6, 2] },
        { label: 'src/components/dashboard/widgets/RevenueBreakdownChart.tsx', values: [1, 2] },
        { label: 'Supercalifragilisticexpialidocious', values: [2, 1] },
      ],
    },
  },
  'max long values': {
    unit: 'ms',
    data: {
      series: ['before', 'after'],
      rows: Array.from({ length: 12 }, (_, i) => ({ label: `checkout service ${i + 1}`, values: [900 - 31 * i, 120 + 57 * i] })),
    },
  },
  'max rows': {
    data: {
      series: ['before', 'after'],
      rows: [
        { label: 'stage 1', values: [1, 3] },
        { label: 'stage 2', values: [2, 4] },
        { label: 'stage 3', values: [3, 5] },
        { label: 'stage 4', values: [4, 6] },
        { label: 'stage 5', values: [5, 7] },
        { label: 'stage 6', values: [1, 1] },
        { label: 'stage 7', values: [2, 2] },
        { label: 'stage 8', values: [3, 3] },
        { label: 'stage 9', values: [4, 4] },
        { label: 'stage 10', values: [5, 5] },
        { label: 'stage 11', values: [1, 6] },
        { label: 'stage 12', values: [2, 7] },
      ],
    },
  },
  'non latin': {
    data: {
      series: ['до изменения', 'после изменения'],
      rows: [
        { label: 'загрузка страницы', values: [4, 3] },
        { label: 'データベースの読み込み時間', values: [6, 2] },
        { label: 'αναζήτηση προϊόντων', values: [3, 1] },
        { label: '데이터 처리 시간 측정 결과', values: [5, 4] },
      ],
    },
  },
  one: { data: { series: ['before', 'after'], rows: [{ label: 'only', values: [5, 3] }] } },
  'series collision': {
    fails: /data\.series\[0\] and data\.series\[1\]: both shorten to/,
    data: {
      series: ['xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx one', 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx two'],
      rows: [{ label: 'a', values: [1, 2] }],
    },
  },
  'stacked values': {
    unit: 'ms',
    data: {
      series: ['before', 'after'],
      rows: Array.from({ length: 6 }, (_, i) => ({ label: `stage ${i + 1}`, values: [12345 + 100 * i, 9876 + 900 * i] })),
    },
  },
  tiny: {
    fails: /data: the values are too small to label an axis/,
    data: { series: ['before', 'after'], rows: [{ label: 'a', values: [2e-7, 1e-7] }] },
  },
  'too many': {
    fails: /data\.rows: expected an array of 1 to 12 rows, received an array of 13/,
    data: { series: ['before', 'after'], rows: Array.from({ length: 13 }, (_, i) => ({ label: `r${i}`, values: [1, 2] })) },
  },
  'up down': {
    data: {
      series: ['old version', 'new version'],
      rows: [
        { label: 'up', values: [2, 9] },
        { label: 'down', values: [9, 2] },
        { label: 'barely', values: [100, 0.001] },
        { label: 'same', values: [5, 5] },
      ],
    },
  },
  'value too wide': {
    fails: /data: the values are too wide to label 12 rows/,
    unit: 'requests',
    data: { series: ['before', 'after'], rows: Array.from({ length: 12 }, (_, i) => ({ label: `r${i}`, values: [1234567, 7654321] })) },
  },
  zeros: {
    data: {
      series: ['before', 'after'],
      rows: [{ label: 'both zero', values: [0, 0] }, { label: 'from zero', values: [0, 4] }, { label: 'to zero', values: [4, 0] }],
    },
  },
} satisfies StressCases
