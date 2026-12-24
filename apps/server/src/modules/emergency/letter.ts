import type { EmergencyInput } from '@rodada/contracts'

type Language = EmergencyInput['language']

const MINUTE = 60_000

const TEXTS = {
  es: {
    someone: 'Una persona que usa Rodada',
    ago: (minutes: number) =>
      minutes < 1 ? 'hace un momento' : `hace ${minutes} min`,
    alertSubject: (name: string) => `${name} puede haber tenido una caída`,
    alert: (name: string, ago: string) =>
      `El celular de ${name} notó un golpe fuerte en la moto ${ago} y nadie respondió a la alarma. Puede ser una falsa alarma.`,
    position: (url: string, ago: string) =>
      `Última ubicación, de ${ago}:\n${url}`,
    noPosition: 'El celular no tenía ubicación.',
    advice:
      'Llámale ya. Si no contesta, llama al número de emergencias de tu país y da esta ubicación. Rodada no llama a nadie más.',
    clearSubject: (name: string) => `${name} dice que está bien`,
    clear: (name: string) =>
      `${name} respondió en su celular que está bien. El aviso anterior de Rodada queda sin efecto.`,
    why: (name: string) =>
      `Te llegó este correo porque ${name} te puso como contacto de emergencia en Rodada, una app para grabar rodadas en moto. Es un correo automático.`,
  },
  en: {
    someone: 'Someone who uses Rodada',
    ago: (minutes: number) =>
      minutes < 1 ? 'a moment ago' : `${minutes} min ago`,
    alertSubject: (name: string) => `${name} may have crashed`,
    alert: (name: string, ago: string) =>
      `The phone of ${name} noticed a hard hit on the motorcycle ${ago} and nobody answered the alarm. It may be a false alarm.`,
    position: (url: string, ago: string) =>
      `Last location, from ${ago}:\n${url}`,
    noPosition: 'The phone had no location.',
    advice:
      'Call them now. If they do not answer, call the emergency number in your country and give this location. Rodada does not call anyone else.',
    clearSubject: (name: string) => `${name} says they are fine`,
    clear: (name: string) =>
      `${name} answered on their phone that they are fine. Disregard the previous message from Rodada.`,
    why: (name: string) =>
      `You got this email because ${name} added you as an emergency contact in Rodada, an app to record motorcycle rides. It is an automatic email.`,
  },
}

export const alertLetter = (
  riderName: string,
  input: EmergencyInput,
  now: number
) => {
  const text = TEXTS[input.language]
  const name = safeName(riderName, input.language)
  const ago = (at: number) =>
    text.ago(Math.max(0, Math.round((now - at) / MINUTE)))
  return {
    subject: text.alertSubject(name),
    text: [
      text.alert(name, ago(input.happenedAt)),
      input.position === null
        ? text.noPosition
        : text.position(mapsUrl(input.position), ago(input.position.at)),
      text.advice,
      text.why(name),
    ].join('\n\n'),
  }
}

export const clearLetter = (riderName: string, language: Language) => {
  const text = TEXTS[language]
  const name = safeName(riderName, language)
  return {
    subject: text.clearSubject(name),
    text: [text.clear(name), text.why(name)].join('\n\n'),
  }
}

const safeName = (name: string, language: Language) =>
  name
    .replace(/[^\p{L}\p{M}\p{N}' -]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40)
    .trim() || TEXTS[language].someone

const mapsUrl = (position: { readonly lat: number; readonly lon: number }) =>
  `https://maps.google.com/?q=${position.lat.toFixed(6)},${position.lon.toFixed(6)}`
