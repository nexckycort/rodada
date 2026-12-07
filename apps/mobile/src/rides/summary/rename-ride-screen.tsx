import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, ButtonSpinner, ButtonText } from '../../components/ui/button'
import { TextField } from '../../components/ui/text-field'
import { space } from '../../components/ui/tokens'
import { strings } from '../../i18n/strings'
import { createStyles } from '../../theme/use-theme'
import { useRenameRide, useRide } from '../queries'

export function RenameRideScreen() {
  const params = useLocalSearchParams<{ id: string }>()
  const ride = useRide(params.id)
  if (!ride.data) return null
  return <RenameForm rideId={ride.data.id} initial={ride.data.title ?? ''} />
}

function RenameForm({ rideId, initial }: { rideId: string; initial: string }) {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const [title, setTitle] = useState(initial)
  const rename = useRenameRide(rideId)
  const save = () =>
    rename.mutate(title.trim(), { onSuccess: () => router.back() })
  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
      <TextField
        label={strings.rides.rename.title}
        placeholder={strings.rides.rename.placeholder}
        value={title}
        onChangeText={setTitle}
        autoFocus
        returnKeyType='done'
        onSubmitEditing={save}
      />
      <Button
        size='lg'
        disabled={title.trim() === '' || rename.isPending}
        onPress={save}
      >
        {rename.isPending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.common.save}</ButtonText>
      </Button>
    </View>
  )
}

const useStyles = createStyles(() => ({
  sheet: { gap: space.lg, padding: space.lg },
}))
