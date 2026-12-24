import type { GarageData } from '@rodada/contracts'
import type { Bike } from '@rodada/core'
import { randomUUID } from 'expo-crypto'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import { Alert } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../../components/ui/button'
import { strings } from '../../i18n/strings'
import { useDeleteEntry, useSaveEntry } from '../queries'

const ODOMETER_JUMP_KM = 3000

export function SaveEntryButton({
  bike,
  entryId,
  build,
}: {
  bike: Bike
  entryId: string | null
  build: () => GarageData | null
}) {
  const { back } = useRouter()
  const { mutate, isPending } = useSaveEntry()
  const save = (data: GarageData) =>
    mutate(
      { id: entryId ?? randomUUID(), bikeId: bike.id, data },
      {
        onSuccess: () => {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          )
          back()
        },
        onError: () => Alert.alert(strings.garage.saveError),
      }
    )
  const submit = () => {
    const data = build()
    if (data === null) return
    const odometerKm = 'odometerKm' in data ? data.odometerKm : null
    if (
      odometerKm === null ||
      bike.odometerKm === 0 ||
      odometerKm < bike.odometerKm + ODOMETER_JUMP_KM
    )
      return save(data)
    Alert.alert(
      strings.garage.odometerJumpTitle,
      strings.garage.odometerJumpBody,
      [
        { text: strings.common.cancel, style: 'cancel' },
        {
          text: strings.garage.odometerJumpConfirm,
          onPress: () => save(data),
        },
      ]
    )
  }
  return (
    <Button size='lg' disabled={isPending} onPress={submit}>
      {isPending ? <ButtonSpinner /> : null}
      <ButtonText>{strings.garage.save}</ButtonText>
    </Button>
  )
}

export function DeleteEntryButton({ entryId }: { entryId: string }) {
  const { back } = useRouter()
  const { mutate, isPending } = useDeleteEntry()
  return (
    <Button
      variant='ghost'
      disabled={isPending}
      onPress={() =>
        Alert.alert(strings.garage.deleteTitle, strings.garage.deleteBody, [
          { text: strings.common.cancel, style: 'cancel' },
          {
            text: strings.garage.delete,
            style: 'destructive',
            onPress: () => mutate(entryId, { onSuccess: () => back() }),
          },
        ])
      }
    >
      <ButtonText>{strings.garage.delete}</ButtonText>
    </Button>
  )
}
