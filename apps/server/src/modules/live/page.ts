const MAPLIBRE = 'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl'

const SCRIPT_HASH =
  'sha384-X6kbdejl82fAIaiA17OIV7LfhWyT6rQvwuUjE6h1+vcrMM+DMjVkzy6lgHDrNksF'

const STYLE_HASH =
  'sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK'

export const LIVE_PAGE_HEADERS = {
  'cache-control': 'no-store',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
  'x-content-type-options': 'nosniff',
  'content-security-policy': [
    "default-src 'none'",
    "script-src 'unsafe-inline' https://unpkg.com",
    "style-src 'unsafe-inline' https://unpkg.com",
    "connect-src 'self' https://tiles.openfreemap.org",
    "img-src 'self' data: blob: https://tiles.openfreemap.org",
    'worker-src blob:',
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
}

const STYLES = `
  :root {
    color-scheme: light dark;
    --card: #ffffff; --text: #0a0b0c; --muted: #5b5c61; --border: #dcdcda;
    --primary: #c2430b; --on-primary: #ffffff; --map: #f6f6f5;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --card: #17181b; --text: #ffffff; --muted: #acadb1; --border: #303032;
      --primary: #ff631f; --on-primary: #100c09; --map: #0c0d0e;
    }
  }
  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body {
    display: flex; flex-direction: column; background: var(--map);
    color: var(--text); font: 16px/1.4 system-ui, sans-serif;
  }
  #map { flex: 1; min-height: 0; }
  main {
    padding: 20px 20px calc(20px + env(safe-area-inset-bottom));
    background: var(--card); border-top: 1px solid var(--border);
  }
  h1 { margin: 0; font-size: 22px; overflow-wrap: anywhere; }
  p { margin: 4px 0 0; color: var(--muted); }
  main a {
    display: block; margin-top: 16px; padding: 14px; border-radius: 10px;
    background: var(--primary); color: var(--on-primary);
    font-weight: 700; text-align: center; text-decoration: none;
  }
  [hidden] { display: none; }
  .rider {
    width: 24px; height: 24px; border-radius: 50%;
    background: var(--primary); border: 4px solid #ffffff;
    box-shadow: 0 0 0 8px rgba(255, 99, 31, 0.25), 0 2px 8px rgba(0, 0, 0, 0.4);
  }
`

const SCRIPT = `
  const es = !navigator.language.startsWith('en')
  document.documentElement.lang = es ? 'es' : 'en'
  const text = es
    ? {
        loading: 'Buscando la ubicación…',
        riding: (name) => name + ' va en ruta',
        waiting: 'Aún no llega su primera ubicación. Esta página se actualiza sola.',
        now: 'Ubicación de hace un momento',
        minutes: (n) => 'Última ubicación hace ' + n + ' min',
        hours: (n) => 'Última ubicación hace ' + n + ' h',
        quiet: 'Puede estar sin señal o detenido.',
        offline: 'No pudimos actualizar. Seguimos intentando.',
        ended: 'Este viaje ya no se comparte',
        endedHint: 'La persona terminó su rodada, dejó de compartir o el enlace venció.',
        open: 'Abrir en Google Maps',
      }
    : {
        loading: 'Looking for the location…',
        riding: (name) => name + ' is riding',
        waiting: 'Waiting for the first location. This page updates by itself.',
        now: 'Location from a moment ago',
        minutes: (n) => 'Last location ' + n + ' min ago',
        hours: (n) => 'Last location ' + n + ' h ago',
        quiet: 'They may have no signal or have stopped.',
        offline: "We couldn't update. Still trying.",
        ended: 'This ride is no longer shared',
        endedHint: 'The rider finished, stopped sharing or the link expired.',
        open: 'Open in Google Maps',
      }

  const title = document.querySelector('h1')
  const status = document.querySelector('p')
  const link = document.querySelector('a')
  title.textContent = text.loading
  link.textContent = text.open

  const view = { map: null, marker: null, seenAt: null, offline: false }

  const canDrawMap = Boolean(window.maplibregl) &&
    document.createElement('canvas').getContext('webgl2') !== null

  const age = () => {
    const minutes = Math.floor((Date.now() - view.seenAt) / 60000)
    if (minutes < 1) return text.now
    const label = minutes < 60
      ? text.minutes(minutes)
      : text.hours(Math.floor(minutes / 60))
    return minutes < 5 ? label : label + '. ' + text.quiet
  }

  const describe = () => {
    if (view.offline) status.textContent = text.offline
    else status.textContent = view.seenAt === null ? text.waiting : age()
  }

  const draw = (position) => {
    link.href = 'https://www.google.com/maps/search/?api=1&query=' +
      position.lat + ',' + position.lon
    link.hidden = false
    if (!canDrawMap) return
    const center = [position.lon, position.lat]
    if (view.map) {
      view.marker.setLngLat(center)
      view.map.easeTo({ center })
      return
    }
    const dark = matchMedia('(prefers-color-scheme: dark)').matches
    view.map = new maplibregl.Map({
      container: 'map',
      style: 'https://tiles.openfreemap.org/styles/' + (dark ? 'dark' : 'positron'),
      center,
      zoom: 14,
    })
    const dot = document.createElement('div')
    dot.className = 'rider'
    view.marker = new maplibregl.Marker({ element: dot })
      .setLngLat(center)
      .addTo(view.map)
  }

  const end = () => {
    clearInterval(polling)
    clearInterval(clock)
    title.textContent = text.ended
    status.textContent = text.endedHint
    link.hidden = true
    if (view.marker) view.marker.remove()
  }

  const update = async () => {
    const response = await fetch(location.pathname.replace(/\\/$/, '') + '/position')
      .catch(() => null)
    if (response && response.status === 404) return end()
    view.offline = !response || !response.ok
    if (view.offline) return describe()
    const rider = await response.json()
    title.textContent = text.riding(rider.name)
    if (rider.position) view.seenAt = Date.now() - rider.position.ageS * 1000
    describe()
    if (rider.position) draw(rider.position)
  }

  const polling = setInterval(() => { if (!document.hidden) update() }, 10000)
  const clock = setInterval(() => { if (view.seenAt !== null) describe() }, 5000)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update() })
  update()
`

export const LIVE_PAGE = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Rodada</title>
    <link rel="stylesheet" href="${MAPLIBRE}.css" integrity="${STYLE_HASH}" crossorigin="anonymous" />
    <style>${STYLES}</style>
  </head>
  <body>
    <div id="map"></div>
    <main>
      <h1></h1>
      <p role="status"></p>
      <a target="_blank" rel="noreferrer" hidden></a>
    </main>
    <script src="${MAPLIBRE}.js" integrity="${SCRIPT_HASH}" crossorigin="anonymous"></script>
    <script>${SCRIPT}</script>
  </body>
</html>
`
