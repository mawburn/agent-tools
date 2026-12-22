import type { StressCases } from '../helpers.mts'

export default {
  decimals: { data: { values: [0.1, 0.2, 0.3, 0.3, 0.4, 0.5, 0.6, 0.7], bins: 6 } },
  equal: { data: { values: [46, 46, 46] } },
  huge: { data: { values: Array.from({ length: 100 }, (_, i) => 1e9 + ((i * 37) % 100) * 1e7) } },
  'long text': {
    title: 'A long title about the distribution of request rates across every region we serve',
    source: 'very/long/path/to/the/script/that/produced/these/numbers/analyse-request-durations.mts --since 2026-01-01',
    kicker: 'A long kicker about where these came from',
    subtitle: 'A subtitle that also runs long, describing exactly what was measured, over which window, and which requests were left out of it',
    unit: 'requests/s',
    callout: { value: '5,750', label: 'the median across the whole of the sampling window' },
    data: { values: Array.from({ length: 60 }, (_, i) => ((i * 13) % 47) * 250), bins: 12 },
  },
  'max bins': { data: { values: Array.from({ length: 800 }, (_, i) => (i < 600 ? (i % 30) + (i % 7 ? 0 : 0.5) : 14)), bins: 30 } },
  'median right': { unit: 'milliseconds', callout: { value: '10 ms', label: 'median' }, data: { values: [0, 1, 9, 10, 10, 10, 10, 10, 10] } },
  negatives: { unit: '°C', data: { values: [-42, -31, -18, -12, -9, -7, -3, 0, 2, 4, 11, 27] } },
  'non latin': {
    title: '大多数请求在三秒内完成',
    source: 'данные · 示例',
    subtitle: 'Время ответа · χρόνος απόκρισης 🚀',
    unit: '秒',
    data: { values: [1, 2, 2, 3, 3, 3, 4, 4, 5, 9] },
  },
  'one value': { fails: /data\.values: expected an array of 2 or more numbers, received an array of 1/, data: { values: [1] } },
  tiny: { unit: 's', data: { values: Array.from({ length: 40 }, (_, i) => (((i * 7) % 23) + 1) / 1000) } },
  'too close': { fails: /data\.values: the values are too close together to label the bins/, data: { values: [5.0001, 5.0002, 5.0003] } },
  'too many bins': { fails: /data\.bins: expected a whole number from 1 to 30, received 31/, data: { values: [1, 2], bins: 31 } },
  'too wide': {
    fails: /data: the values are too wide for the axis/,
    unit: 'requests per second per connected client, averaged over the whole of the run',
    data: { values: [1, 2] },
  },
  two: { data: { values: [3, 8] } },
  zeros: { data: { values: [0, 0, 0, 0] } },
} satisfies StressCases
