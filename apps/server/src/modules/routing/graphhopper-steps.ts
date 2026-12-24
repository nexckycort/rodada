import { Schema } from 'effect'
import type { EngineStep } from './engine.ts'

export const Instruction = Schema.Struct({
  sign: Schema.Int,
  interval: Schema.Tuple([Schema.Int, Schema.Int]),
  street_name: Schema.optionalKey(Schema.String),
  street_destination: Schema.optionalKey(Schema.String),
  exit_number: Schema.optionalKey(Schema.Int),
})
type Instruction = typeof Instruction.Type

const KINDS: Record<number, EngineStep['kind']> = {
  [-98]: 'uTurn',
  [-8]: 'uTurn',
  [-7]: 'keepLeft',
  [-3]: 'sharpLeft',
  [-2]: 'left',
  [-1]: 'slightLeft',
  0: 'straight',
  1: 'slightRight',
  2: 'right',
  3: 'sharpRight',
  4: 'arrive',
  5: 'via',
  6: 'roundabout',
  7: 'keepRight',
  8: 'uTurn',
  9: 'ferry',
}

export const toSteps = (
  instructions: readonly Instruction[]
): readonly EngineStep[] =>
  instructions.flatMap((instruction, index) => {
    const kind = KINDS[instruction.sign]
    const point = instruction.interval[0]
    const setsOff =
      kind === 'straight' &&
      (index === 0 || instructions[index - 1]?.interval[0] === point)
    if (kind === undefined || setsOff) return []
    return [
      {
        kind,
        point,
        street: instruction.street_name || null,
        toward: instruction.street_destination || null,
        exit: instruction.exit_number ?? null,
      },
    ]
  })
