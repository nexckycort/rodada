import { useMutation } from '@tanstack/react-query'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { Text } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { ScrollScreen } from '../components/ui/screen'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { AccountGate } from './account-gate'
import { formatCode, normalizeCode, spellCode } from './code'
import { groupErrorText } from './error-text'
import { joinGroup, useGroup } from './group-store'
import { ReplacesNotice } from './replaces-notice'

export function JoinGroupScreen() {
  const { code } = useLocalSearchParams<{ code: string }>()
  const styles = useStyles()
  const { dismissTo } = useRouter()
  const inside = useGroup(
    (state) =>
      state.membership?.exit === null &&
      state.membership.code === normalizeCode(code)
  )
  useFocusEffect(() => {
    if (inside) dismissTo('/group')
  })
  if (inside) return null
  return (
    <ScrollScreen edges='bottom'>
      <Card>
        <CardTitle>{strings.groups.join.invited}</CardTitle>
        <Text
          accessibilityLabel={strings.groups.codeLabel(spellCode(code))}
          adjustsFontSizeToFit
          numberOfLines={1}
          style={styles.code}
        >
          {formatCode(code)}
        </Text>
        <Text style={styles.body}>{strings.groups.privacy}</Text>
      </Card>
      <AccountGate>
        <JoinAction code={code} />
      </AccountGate>
    </ScrollScreen>
  )
}

function JoinAction({ code }: { code: string }) {
  const styles = useStyles()
  const { mutate, isPending, error } = useMutation({
    networkMode: 'always',
    mutationFn: () => joinGroup(code),
  })
  return (
    <>
      <ReplacesNotice />
      {error ? (
        <Text accessibilityRole='alert' style={styles.error}>
          {groupErrorText(error)}
        </Text>
      ) : null}
      <Button size='xl' disabled={isPending} onPress={() => mutate()}>
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.groups.join.submit}</ButtonText>
      </Button>
    </>
  )
}

const useStyles = createStyles((colors) => ({
  code: { ...font.display, color: colors.foreground, letterSpacing: 2 },
  body: { ...font.body, color: colors.mutedForeground },
  error: { ...font.body, color: colors.destructive },
}))
