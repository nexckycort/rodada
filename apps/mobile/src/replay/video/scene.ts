import type { Replay } from '@rodada/core'

export type SceneStop = {
  readonly id: string
  readonly lat: number
  readonly lon: number
  readonly name: string
  readonly detail: string
  readonly photoUri: string | null
}

export type VideoScene = {
  readonly replay: Replay
  readonly title: string
  readonly date: string
  readonly stops: readonly SceneStop[]
  readonly stats: readonly { readonly label: string; readonly value: string }[]
  readonly words: {
    readonly brand: string
    readonly madeWith: string
    readonly attribution: string
    readonly gap: string
    readonly distance: string
    readonly altitude: string
    readonly speedUnit: string
  }
  readonly format: {
    readonly speed: (kmh: number) => string
    readonly distance: (meters: number) => string
    readonly altitude: (meters: number) => string
  }
}
