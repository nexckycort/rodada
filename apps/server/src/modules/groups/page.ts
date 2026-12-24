export const INVITE_PAGE_HEADERS = {
  'cache-control': 'no-store',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
  'x-content-type-options': 'nosniff',
  'content-security-policy': [
    "default-src 'none'",
    "script-src 'unsafe-inline'",
    "style-src 'unsafe-inline'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
}

const STYLES = `
  :root {
    color-scheme: light dark;
    --background: #f6f6f5; --card: #ffffff; --text: #0a0b0c; --muted: #5b5c61;
    --border: #dcdcda; --primary: #c2430b; --on-primary: #ffffff;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --background: #0c0d0e; --card: #17181b; --text: #ffffff; --muted: #acadb1;
      --border: #303032; --primary: #ff631f; --on-primary: #100c09;
    }
  }
  * { box-sizing: border-box; }
  body {
    min-height: 100vh; margin: 0; padding: 20px; display: grid; place-items: center;
    background: var(--background); color: var(--text); font: 16px/1.5 system-ui, sans-serif;
  }
  main {
    width: 100%; max-width: 420px; padding: 24px; border-radius: 18px;
    background: var(--card); border: 1px solid var(--border);
  }
  h1 { margin: 0; font-size: 24px; line-height: 1.25; }
  p { margin: 12px 0 0; color: var(--muted); }
  strong { display: block; margin-top: 16px; font-size: 32px; letter-spacing: 3px; }
  a { display: block; margin-top: 16px; padding: 14px; border-radius: 10px; text-align: center; font-weight: 700; }
  #open { background: var(--primary); color: var(--on-primary); text-decoration: none; }
  #get { color: var(--text); }
  [hidden] { display: none; }
`

const SCRIPT = `
  const es = !navigator.language.startsWith('en')
  document.documentElement.lang = es ? 'es' : 'en'
  const text = es
    ? {
        title: 'Te invitaron a rodar en grupo',
        body: 'Abre Rodada para entrar. Tu ubicación solo se comparte con el grupo mientras grabas.',
        open: 'Abrir en Rodada',
        get: '¿No tienes Rodada? Descárgala gratis y vuelve a este enlace',
        broken: 'Este enlace está incompleto',
        brokenBody: 'Pide a tu grupo que te lo envíe de nuevo.',
      }
    : {
        title: 'You are invited to a group ride',
        body: 'Open Rodada to join. Your location is only shared with the group while you record.',
        open: 'Open in Rodada',
        get: "Don't have Rodada? Get it for free and come back to this link",
        broken: 'This link is incomplete',
        brokenBody: 'Ask your group to send it again.',
      }
  const code = (location.pathname.match(/^\\/g\\/([A-Za-z0-9]{8})\\/?$/) || [])[1]
  const by = (id) => document.getElementById(id)
  by('title').textContent = code ? text.title : text.broken
  by('body').textContent = code ? text.body : text.brokenBody
  by('get').textContent = text.get
  by('get').href = /iPhone|iPad/.test(navigator.userAgent)
    ? 'https://apps.apple.com/app/id6850911246'
    : 'https://play.google.com/store/apps/details?id=cc.evuo.rodada'
  if (code) {
    const shown = code.toUpperCase()
    by('code').textContent = shown.slice(0, 4) + '-' + shown.slice(4)
    by('open').textContent = text.open
    by('open').href = 'rodada://group/' + shown
    by('open').hidden = false
  }
`

export const INVITE_PAGE = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Rodada</title>
    <style>${STYLES}</style>
  </head>
  <body>
    <main>
      <h1 id="title"></h1>
      <p id="body"></p>
      <strong id="code"></strong>
      <a id="open" hidden></a>
      <a id="get"></a>
    </main>
    <script>${SCRIPT}</script>
  </body>
</html>
`
