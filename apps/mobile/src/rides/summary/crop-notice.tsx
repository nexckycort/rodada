import { Text } from 'react-native'
import { Button, ButtonText } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import { font } from '../../components/ui/tokens'
import { strings } from '../../i18n/strings'
import { createStyles } from '../../theme/use-theme'
import { useSetRideCrop } from '../queries'

export function CropNotice({ rideId }: { rideId: string }) {
  const styles = useStyles()
  const setCrop = useSetRideCrop(rideId)
  return (
    <Card>
      <Text style={styles.text}>{strings.rides.summary.cropped}</Text>
      <Button
        variant='outline'
        disabled={setCrop.isPending}
        onPress={() => setCrop.mutate(null)}
      >
        <ButtonText>{strings.rides.summary.resetCrop}</ButtonText>
      </Button>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  text: { ...font.body, color: colors.foreground },
}))
