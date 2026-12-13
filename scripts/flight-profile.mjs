// Rebuild the README figure from the camera and the same weather as ?fpv.
import { mkdir, writeFile } from 'node:fs/promises'
import { chapters, duration, flightAt } from '../src/flight.js'
import { updateWeather, weather } from '../src/storm.js'

const hz = 60
const samples = []
let distance = 0, last
for (let i = 0; i <= duration * hz; i++) {
  const t = i / hz
  const p = flightAt(t)
  if (last) distance += Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z)
  last = p
  if (i % 6 && i !== duration * hz) continue
  updateWeather(p.x, p.y, p.z, t, true)
  samples.push({ t, height: p.y, rain: weather.rain, snow: weather.snow })
}

const left = 64, right = 870, base = 214
const x = t => left + (right - left) * t / duration
const y = h => base - h * 1.8
const round = n => +n.toFixed(1)
const clock = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')
const names = ['Valley', 'Pagoda', 'Lighthouse', 'Palace', 'Aqueduct', 'Ember Gate', 'Portal', 'Falls']
if (names.length !== chapters.length) throw Error('Update the short chapter names')
const join = items => items.join('\n')
const height = samples.map(p => round(x(p.t)) + ',' + round(y(p.height))).join(' ')

// Draw each weather event separately so dry stretches have no coloured stroke.
function events(key, bottom) {
  const runs = []
  let d = ''
  for (const p of samples) {
    const level = round(p[key] * 16)
    if (!level && !d) continue
    const u = round(x(p.t))
    if (!d) d = 'M' + u + ' ' + bottom + 'L'
    d += u + ',' + round(bottom - level) + ' '
    if (!level || p === samples.at(-1)) {
      runs.push(d + 'Z')
      d = ''
    }
  }
  return runs.join('')
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="318" viewBox="0 0 900 318" role="img" aria-labelledby="title description">
<title id="title">Rubcraft FPV flight profile</title>
<desc id="description">Camera height above water on the ${clock(duration)} flight, from the valley via the pagoda to the falls. The blue and white traces show rain and snow intensity.</desc>
<defs>
  <linearGradient id="height" x2="0" y2="1">
    <stop stop-color="#ffcb88" stop-opacity=".38"/>
    <stop offset="1" stop-color="#ffcb88" stop-opacity=".02"/>
  </linearGradient>
</defs>
<rect width="900" height="318" rx="14" fill="#0b1c25"/>
<g font-family="system-ui, sans-serif" fill="#ebf8fa" font-size="14">
  <path fill="#ffcb88" d="M37 17h8v8h-8z"/>
  <path fill="#7be2ce" d="M23 39v-7h4v-5h4v-5h5v5h4v5h4v-3h4v4h4v6z"/>
  <text x="64" y="35" font-size="21" font-weight="700">Flight profile</text>
  <path d="M253 29h26" stroke="#ffcb88" stroke-width="3" stroke-linecap="round"/>
  <text x="289" y="34" fill="#ffdbad">Camera height above water</text>
  <text x="${right}" y="35" text-anchor="end" font-size="17" font-weight="600" fill="#7be2ce">${(distance / 1000).toFixed(2)} km   ·   ${clock(duration)}</text>
  <path d="M22 51H878" stroke="#25434d"/>
  ${join([0,20,40,60].map(h => `<path d="M${left} ${y(h)}H${right}" stroke="#28434f"/>
  <text x="50" y="${y(h) + 4}" fill="#b5cdd5" text-anchor="end" font-size="13">${h} m</text>`))}
  ${join(chapters.map(({start,end},i) => `<path d="M${round(x(start))} 82V278" stroke="#548d91" stroke-opacity=".66" stroke-dasharray="3 5"/>
  <text x="${round(x((start+end)/2))}" y="73" fill="#a0ebde" text-anchor="middle" font-weight="600">${names[i]}</text>`))}
  <path d="M${height}V${base}H${left}Z" fill="url(#height)"/>
  <polyline points="${height}" fill="none" stroke="#ffcb88" stroke-width="2.6" stroke-linejoin="round"/>
  ${join(chapters.map(({start}) => `<circle cx="${round(x(start))}" cy="${round(y(flightAt(start).y))}" r="4.3" fill="#ffcb88" stroke="#0b1c25" stroke-width="1.8"/>`))}
  ${join([['rain',245,'#65baff'],['snow',273,'#effaff']].map(([key,bottom,color]) => `<path d="M${left} ${bottom}H${right}" stroke="#35515d"/>
  <text x="50" y="${bottom - 2}" text-anchor="end" fill="${color}" font-weight="600">${key === 'rain' ? 'Rain' : 'Snow'}</text>
  <path d="${events(key,bottom)}" fill="${color}" stroke="${color}" stroke-width="1.3" stroke-linejoin="round"/>`))}
  <g text-anchor="middle" fill="#b5cdd5" font-variant-numeric="tabular-nums">
  ${join(Array.from({ length: 8 }, (_,i) => {
    const t = Math.round(duration * i / 7)
    return `<path d="M${round(x(t))} 278v4" stroke="#7595a2"/>
    <text x="${round(x(t))}" y="301">${clock(t)}</text>`
  }))}
  </g>
</g>
</svg>
`
const media = new URL('../media/', import.meta.url)
await mkdir(media, { recursive: true })
await writeFile(new URL('flight-profile.svg', media), svg)
