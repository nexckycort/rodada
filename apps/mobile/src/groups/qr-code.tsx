import { themes } from '@rodada/theme'
import { Canvas, Path, Skia } from '@shopify/react-native-skia'
import { StyleSheet, View } from 'react-native'
import { toQR } from 'toqr'
import { radius } from '../components/ui/tokens'
import { strings } from '../i18n/strings'

const QUIET_MODULES = 4

export function QrCode({ value, size }: { value: string; size: number }) {
  return (
    <View
      accessible
      accessibilityRole='image'
      accessibilityLabel={strings.groups.qrLabel}
      style={[styles.paper, { width: size, height: size }]}
    >
      <Canvas style={{ width: size, height: size }}>
        <Path
          path={qrPath(value, size)}
          color={themes.light.foreground}
          antiAlias={false}
        />
      </Canvas>
    </View>
  )
}

const qrPath = (value: string, size: number) => {
  const modules = toQR(value)
  const side = Math.sqrt(modules.length)
  const step = size / (side + QUIET_MODULES * 2)
  const builder = Skia.PathBuilder.Make()
  modules.forEach((dark, index) => {
    if (dark === 0) return
    const x = (QUIET_MODULES + (index % side)) * step
    const y = (QUIET_MODULES + Math.floor(index / side)) * step
    builder.addRect(Skia.XYWHRect(x, y, step, step))
  })
  return builder.detach()
}

const styles = StyleSheet.create({
  paper: {
    alignSelf: 'center',
    overflow: 'hidden',
    borderRadius: radius.md,
    backgroundColor: themes.light.card,
  },
})
