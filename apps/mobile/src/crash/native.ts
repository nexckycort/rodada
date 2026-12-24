import { type NativeModule, requireOptionalNativeModule } from 'expo'

declare class RodadaCrashAlarm extends NativeModule<{
  onImpact: (event: { window: readonly number[] }) => void
  onDeadline: () => void
  onFine: () => void
}> {
  isAvailable(): boolean
  watch(triggerG: number): boolean
  unwatch(): void
  sound(countdownMs: number, texts: Record<string, string>): void
  silence(): void
}

export const crashNative =
  requireOptionalNativeModule<RodadaCrashAlarm>('RodadaCrashAlarm')

export const canDetectCrashes = () => crashNative?.isAvailable() ?? false
