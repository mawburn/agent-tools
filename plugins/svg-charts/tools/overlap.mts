// Checks real text sizes in a browser, which the estimate in lib/text.mts can only approximate.
//   node overlap.mts [chart.svg ...]
// With no files it checks examples/*.svg and every stress spec that is meant to render. It also writes a page showing
// each SVG as an <img> in light and in dark, and a screenshot of that page. Needs Chrome or Edge (CHROME=path).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as charts from '../plugin/skills/svg-charts/scripts/charts/index.mts'
import { render } from '../plugin/skills/svg-charts/scripts/lib/card.mts'
import { stressSpec, type StressCases } from '../test/helpers.mts'
import { DESCENT } from '../plugin/skills/svg-charts/scripts/lib/text.mts'

const root = join(import.meta.dirname, '..')

function findBrowser() {
  const { CHROME, LOCALAPPDATA = '', PROGRAMFILES = '' } = process.env
  const x86 = process.env['PROGRAMFILES(X86)'] ?? ''
  const paths = CHROME ? [CHROME] : [
    join(PROGRAMFILES, 'Google/Chrome/Application/chrome.exe'),
    join(x86, 'Google/Chrome/Application/chrome.exe'),
    join(LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    join(x86, 'Microsoft/Edge/Application/msedge.exe'),
    join(PROGRAMFILES, 'Microsoft/Edge/Application/msedge.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
  ]
  const found = paths.find((path) => existsSync(path))
  if (!found) throw new Error(CHROME ? `no browser at CHROME=${CHROME}` : 'no Chrome or Edge found; set CHROME to its path')
  return found
}

function browse(browser: string, ...args: string[]) {
  const profile = mkdtempSync(join(tmpdir(), 'svg-charts-profile-'))
  try {
    return execFileSync(browser, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${profile}`, ...args], {
      encoding: 'utf8',
      maxBuffer: 1e8,
      timeout: 120_000,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
  } finally {
    // The browser can hold its profile for a moment after it exits.
    rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 })
  }
}

async function inputs(out: string) {
  const given = process.argv.slice(2)
  if (given.length) return given
  const examples = readdirSync(join(root, 'examples'))
    .filter((name) => name.endsWith('.svg'))
    .map((name) => join(root, 'examples', name))
  const stress: string[] = []
  for (const type of Object.keys(charts)) {
    const { default: cases }: { default: StressCases } = await import(`../test/stress/${type}.mts`)
    for (const [name, entry] of Object.entries(cases).filter(([, { fails }]) => !fails)) {
      const { svg, errors } = render(stressSpec(type, name, entry), charts)
      if (errors) throw new Error(`${type} ${name} did not render:\n${errors.join('\n')}`)
      const file = join(out, `${type} ${name}.svg`)
      writeFileSync(file, svg)
      stress.push(file)
    }
  }
  return [...examples, ...stress]
}

// Runs inside the page.
function measure(files: { name: string; source: string }[], descent: number) {
  const problems: string[] = []
  const host = document.getElementById('host')!
  for (const { name, source } of files) {
    const parsed = new DOMParser().parseFromString(source, 'image/svg+xml')
    const broken = parsed.getElementsByTagName('parsererror')[0]
    if (broken) {
      problems.push(`${name}: XML error: ${broken.textContent}`)
      continue
    }
    const svg = document.importNode<Element>(parsed.documentElement, true) as SVGSVGElement
    host.replaceChildren(svg)
    const card = svg.viewBox.baseVal
    const boxes = [...svg.querySelectorAll('text')].map((text) => {
      const box = text.getBBox()
      const size = parseFloat(getComputedStyle(text).fontSize)
      const baseline = text.y.baseVal[0].value
      // Cap height to descender, so that the empty line height around text does not count.
      return { text: text.textContent, max: Number(text.dataset.max), x0: box.x, x1: box.x + box.width, y0: baseline - size * 0.75, y1: baseline + size * descent }
    })
    boxes.forEach((a, i) => {
      const what = `${name}: ${JSON.stringify(a.text)}`
      const wide = a.x1 - a.x0
      if (!(wide <= a.max + 0.5)) problems.push(`${what} is ${wide.toFixed(1)}px wide in a space of ${a.max}px`)
      if (a.x0 < 0 || a.x1 > card.width || a.y0 < 0 || a.y1 > card.height) problems.push(`${what} leaves the card`)
      for (const b of boxes.slice(i + 1)) {
        if (a.x0 < b.x1 - 0.5 && b.x0 < a.x1 - 0.5 && a.y0 < b.y1 - 0.5 && b.y0 < a.y1 - 0.5) {
          problems.push(`${what} overlaps ${JSON.stringify(b.text)}`)
        }
      }
    })
    host.replaceChildren()
  }
  document.getElementById('result')!.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(problems))))
}

// An <img> takes its theme from the viewer's system, so each theme is forced by rewriting the media query.
const QUERY = '@media (prefers-color-scheme:light)'
const THEMES = [['dark', '@media not all'], ['light', '@media all']]
const image = (source: string, query: string) => `data:image/svg+xml;base64,${Buffer.from(source.replace(QUERY, query)).toString('base64')}`

const browser = findBrowser()
const out = mkdtempSync(join(tmpdir(), 'svg-charts-check-'))
const files = (await inputs(out)).map((path) => ({ name: basename(path), source: readFileSync(path, 'utf8') }))

const harness = join(out, 'measure.html')
const data = JSON.stringify(files).replaceAll('<', '\\u003c')
writeFileSync(harness, `<!doctype html><meta charset="utf-8"><div id="host"></div><pre id="result"></pre><script>(${measure})(${data}, ${DESCENT})</script>`)
const result = browse(browser, '--dump-dom', pathToFileURL(harness).href).match(/<pre id="result">([^<]+)</)
if (!result) throw new Error('the browser returned no result')
const problems = JSON.parse(Buffer.from(result[1], 'base64').toString())

const rows = files.map(({ name, source }) => {
  const images = THEMES.map(([theme, query]) => `<div class="${theme}"><img src="${image(source, query)}" alt="${name}, ${theme}"></div>`)
  return `<p>${name}</p><div class="row">${images.join('')}</div>`
})
const screens = join(out, 'screens.html')
writeFileSync(screens, `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#888;font:12px sans-serif}p{margin:0;padding:4px 8px}.row{display:flex;align-items:flex-start;gap:8px}.row div{padding:8px}.dark{background:#0d1117}.light{background:#fff}img{display:block;width:720px}</style>${rows.join('')}`)
const tall = files.reduce((sum, { source }) => sum + Number(source.match(/viewBox="0 0 720 (\d+)/)?.[1] ?? 400) + 40, 100)
const shot = join(out, 'screens.png')
// Chrome cannot capture much more than this; the HTML page still holds everything.
browse(browser, `--screenshot=${shot}`, `--window-size=1488,${Math.min(tall, 16000)}`, pathToFileURL(screens).href)

console.log(`page: ${screens}\nscreenshot: ${shot}`)
if (problems.length) {
  console.error(problems.join('\n'))
  process.exitCode = 1
} else {
  console.log(`ok: ${files.length} charts`)
}
