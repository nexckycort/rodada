import type { Bike } from '@rodada/core'
import { useLocalSearchParams } from 'expo-router'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useBikes } from '../../bike/queries'
import { CenteredMessage } from '../../components/ui/screen'
import { Skeleton } from '../../components/ui/skeleton'
import { space } from '../../components/ui/tokens'
import { strings } from '../../i18n/strings'
import { createStyles } from '../../theme/use-theme'
import { useGarage } from '../queries'
import type { Garage } from '../records'

export type FormTarget = {
  readonly bike: Bike
  readonly garage: Garage
  readonly entryId: string | null
  readonly kind: string | null
}

export function FormTargetGate({
  children,
}: {
  children: (target: FormTarget) => ReactNode
}) {
  const params = useLocalSearchParams<{
    bikeId: string
    id?: string
    kind?: string
  }>()
  const bikes = useBikes()
  const garage = useGarage(params.bikeId)
  if (bikes.isPending || garage.isPending) return <FormSkeleton />
  const bike = bikes.data?.find((candidate) => candidate.id === params.bikeId)
  if (!bike || !garage.data)
    return <CenteredMessage title={strings.common.notFound} />
  return children({
    bike,
    garage: garage.data,
    entryId: params.id ?? null,
    kind: params.kind ?? null,
  })
}

function FormSkeleton() {
  const styles = useStyles()
  return (
    <View style={styles.skeleton}>
      <Skeleton height={220} rounded='lg' />
      <Skeleton height={160} rounded='lg' />
      <Skeleton height={56} rounded='md' />
    </View>
  )
}

const useStyles = createStyles(() => ({
  skeleton: { gap: space.lg, padding: space.xl },
}))
