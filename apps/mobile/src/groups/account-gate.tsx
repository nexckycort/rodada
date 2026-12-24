import { useRouter } from 'expo-router'
import type { ReactNode } from 'react'
import { Text } from 'react-native'
import { useSession } from '../auth/session'
import { Button, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { Skeleton } from '../components/ui/skeleton'
import { SurfaceWash } from '../components/ui/surface-wash'
import { SymbolTile } from '../components/ui/symbol-tile'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'

export function AccountGate({ children }: { children: ReactNode }) {
  const status = useSession((state) => state.status)
  if (status === 'loading') return <Skeleton height={240} rounded='lg' />
  return status === 'signedIn' ? children : <AccountInvitation />
}

function AccountInvitation() {
  const styles = useStyles()
  const { push } = useRouter()
  return (
    <Card>
      <SurfaceWash />
      <SymbolTile
        name={{ ios: 'person.crop.circle', android: 'person', web: 'person' }}
      />
      <CardTitle>{strings.groups.accountTitle}</CardTitle>
      <Text style={styles.body}>{strings.groups.accountBody}</Text>
      <Button size='lg' onPress={() => push('/account/sign-up')}>
        <ButtonText>{strings.account.signUp}</ButtonText>
      </Button>
      <Button variant='outline' onPress={() => push('/account/sign-in')}>
        <ButtonText>{strings.account.signIn}</ButtonText>
      </Button>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.foreground },
}))
