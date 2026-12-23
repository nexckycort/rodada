const DAY_MS = 86_400_000

const number = new Intl.NumberFormat('es-CO')
const date = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const show = (id: string) => {
  document
    .querySelectorAll<HTMLElement>('[data-panel]')
    .forEach((panel) => (panel.hidden = panel.dataset.panel !== id))
  document
    .querySelectorAll<HTMLElement>('.menu [data-demo]')
    .forEach((tab) =>
      tab.setAttribute('aria-pressed', String(tab.dataset.demo === id))
    )
}

const setState = (row: HTMLElement, text: string, due: boolean) => {
  const state = row.querySelector<HTMLElement>('[data-state]')
  if (!state) return
  state.textContent = text
  state.toggleAttribute('data-due', due)
}

const bindRange = (
  id: string,
  format: (value: number) => string,
  update: (value: number) => void
) => {
  const input = document.querySelector<HTMLInputElement>(`#${id}`)
  const output = document.querySelector(`output[for='${id}']`)
  if (!input || !output) return
  const render = () => {
    const text = format(input.valueAsNumber)
    output.textContent = text
    input.setAttribute('aria-valuetext', text)
    update(input.valueAsNumber)
  }
  input.addEventListener('input', render)
  render()
}

const dayFromNow = (days: number) =>
  date.format(new Date(Date.now() + DAY_MS * days))

document
  .querySelectorAll<HTMLElement>('[data-demo]')
  .forEach((trigger) =>
    trigger.addEventListener('click', () => show(trigger.dataset.demo ?? ''))
  )

bindRange(
  'days',
  (days) => `${days} ${days === 1 ? 'día' : 'días'}`,
  (days) =>
    document.querySelectorAll<HTMLElement>('[data-paper]').forEach((row) => {
      const left = Number(row.dataset.paper)
      setState(row, left <= days ? 'Por vencer' : 'Vigente', left <= days)
      const dates = row.querySelector('[data-dates]')
      if (dates)
        dates.textContent = `Vence el ${dayFromNow(left)}\nAviso el ${dayFromNow(left - days)}`
    })
)

bindRange(
  'km',
  (km) => `${number.format(km)} km`,
  (km) =>
    document.querySelectorAll<HTMLElement>('[data-service]').forEach((row) => {
      const left = Number(row.dataset.service) - km
      setState(
        row,
        left <= 0 ? 'Cambio pendiente' : `En ${number.format(left)} km`,
        left <= 0
      )
    })
)
