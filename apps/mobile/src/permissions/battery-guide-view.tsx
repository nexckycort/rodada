import * as Device from 'expo-device'
import { SymbolView } from 'expo-symbols'
import { useEffect, useState } from 'react'
import { AppState, Linking, Text, View } from 'react-native'
import { Button, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { SymbolTile } from '../components/ui/symbol-tile'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'
import { type BatteryStep, batteryGuideFor } from './battery-guide'
import { isBatteryOptimized, openSettingsIntent } from './system'

const guide = batteryGuideFor(Device.manufacturer)

export function BatteryGuide() {
  const styles = useStyles()
  const optimized = useBatteryOptimized()
  return (
    <Card>
      <View style={styles.header}>
        <SymbolTile
          name={{
            ios: 'battery.100percent',
            android: 'battery_full',
            web: 'battery_full',
          }}
        />
        <View style={styles.stepContent}>
          <CardTitle>{strings.onboarding.batteryTitle}</CardTitle>
          <BatteryStatus optimized={optimized} />
        </View>
      </View>
      <Text style={styles.body}>{strings.onboarding.batteryBody}</Text>
      <View style={styles.steps}>
        {guide.steps.map((step, index) => (
          <BatteryStepRow key={step.text} step={step} number={index + 1} />
        ))}
      </View>
      <Button variant='ghost' size='sm' onPress={openHelp}>
        <ButtonText>{strings.onboarding.batteryHelp}</ButtonText>
      </Button>
    </Card>
  )
}

const openHelp = () => {
  void Linking.openURL(guide.helpUrl)
}

function BatteryStatus({ optimized }: { optimized: boolean | null }) {
  const styles = useStyles()
  const colors = useColors()
  if (optimized === null) return null
  return (
    <View style={styles.status}>
      <SymbolView
        name={
          optimized
            ? { ios: 'exclamationmark.triangle.fill', android: 'warning' }
            : { ios: 'checkmark.circle.fill', android: 'check_circle' }
        }
        size={20}
        tintColor={optimized ? colors.warning : colors.success}
      />
      <Text style={styles.statusText}>
        {optimized
          ? strings.onboarding.batteryOptimized
          : strings.onboarding.batteryUnrestricted}
      </Text>
    </View>
  )
}

function BatteryStepRow({
  step,
  number,
}: {
  step: BatteryStep
  number: number
}) {
  const styles = useStyles()
  const open = () => {
    void openSettingsIntent(step.intents)
  }
  return (
    <View style={styles.step}>
      <Text style={styles.number}>{number}</Text>
      <View style={styles.stepContent}>
        <Text style={styles.body}>{strings.onboarding[step.text]}</Text>
        {step.intents.length > 0 ? (
          <Button variant='outline' size='sm' onPress={open}>
            <ButtonText>{strings.onboarding.openSettings}</ButtonText>
          </Button>
        ) : null}
      </View>
    </View>
  )
}

const useBatteryOptimized = () => {
  const [optimized, setOptimized] = useState<boolean | null>(null)
  useEffect(() => {
    const refresh = () => {
      void isBatteryOptimized().then(setOptimized)
    }
    refresh()
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh()
    })
    return () => subscription.remove()
  }, [])
  return optimized
}

const useStyles = createStyles((colors) => ({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  body: { ...font.body, color: colors.foreground },
  steps: { gap: space.lg },
  step: { flexDirection: 'row', gap: space.md },
  stepContent: { flex: 1, gap: space.sm, alignItems: 'flex-start' },
  number: {
    ...font.value,
    color: colors.primary,
    backgroundColor: colors.primarySubtle,
    textAlign: 'center',
    minWidth: 36,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  status: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  statusText: { ...font.label, flexShrink: 1, color: colors.mutedForeground },
}))
