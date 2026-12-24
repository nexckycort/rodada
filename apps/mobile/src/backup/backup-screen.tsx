import { Alert, Text } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { ScrollScreen } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { font } from '../components/ui/tokens'
import { locale, strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { NotABackupError } from './import-backup'
import { useExportBackup, useImportBackup, useLastBackup } from './queries'

const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'long' })

export function BackupScreen() {
  return (
    <ScrollScreen edges='bottom'>
      <SaveCard />
      <RestoreCard />
    </ScrollScreen>
  )
}

function SaveCard() {
  const styles = useStyles()
  const last = useLastBackup()
  const { mutate, isPending } = useExportBackup()
  return (
    <Card>
      <CardTitle>{strings.backup.save}</CardTitle>
      <Text style={styles.body}>{strings.backup.saveHint}</Text>
      {last.isPending ? (
        <Skeleton width={180} height={18} />
      ) : (
        <Text style={styles.muted}>
          {typeof last.data === 'number'
            ? strings.backup.last(dateFormat.format(last.data))
            : strings.backup.never}
        </Text>
      )}
      <Button
        size='lg'
        disabled={isPending}
        onPress={() =>
          mutate(undefined, {
            onError: () => Alert.alert(strings.backup.saveError),
          })
        }
      >
        {isPending ? (
          <ButtonSpinner />
        ) : (
          <ButtonIcon
            name={{
              ios: 'square.and.arrow.up',
              android: 'upload_file',
              web: 'upload_file',
            }}
          />
        )}
        <ButtonText>{strings.backup.saveButton}</ButtonText>
      </Button>
    </Card>
  )
}

function RestoreCard() {
  const styles = useStyles()
  const { mutate, isPending } = useImportBackup()
  return (
    <Card>
      <CardTitle>{strings.backup.restore}</CardTitle>
      <Text style={styles.body}>{strings.backup.restoreHint}</Text>
      <Button
        size='lg'
        variant='outline'
        disabled={isPending}
        onPress={() =>
          mutate(undefined, {
            onSuccess: (restored) => {
              if (restored === null) return
              Alert.alert(
                strings.backup.restoredTitle,
                strings.backup.restored({
                  rides: restored.ride,
                  records: restored.garage,
                  bikes: restored.bike,
                  photos: restored.photo,
                })
              )
            },
            onError: (error) =>
              Alert.alert(
                error instanceof NotABackupError
                  ? strings.backup.notABackup
                  : strings.backup.restoreError
              ),
          })
        }
      >
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.backup.restoreButton}</ButtonText>
      </Button>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.foreground },
  muted: { ...font.label, color: colors.mutedForeground },
}))
