import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { TextField } from '../components/ui/text-field'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { useRenameRoute, useRoute } from './queries'

export function RenameRouteScreen() {
  const params = useLocalSearchParams<{ id: string }>()
  const route = useRoute(params.id)
  if (!route.data) return null
  return <RenameForm routeId={route.data.id} initial={route.data.name} />
}

function RenameForm({
  routeId,
  initial,
}: {
  routeId: string
  initial: string
}) {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const { back } = useRouter()
  const [name, setName] = useState(initial)
  const { mutate, isPending } = useRenameRoute(routeId)
  const save = () => {
    if (name.trim() !== '') mutate(name, { onSuccess: () => back() })
  }
  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
      <TextField
        label={strings.routes.name}
        value={name}
        onChangeText={setName}
        autoFocus
        returnKeyType='done'
        onSubmitEditing={save}
      />
      <Button
        size='lg'
        disabled={name.trim() === '' || isPending}
        onPress={save}
      >
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.common.save}</ButtonText>
      </Button>
    </View>
  )
}

const useStyles = createStyles(() => ({
  sheet: { gap: space.lg, padding: space.lg },
}))
