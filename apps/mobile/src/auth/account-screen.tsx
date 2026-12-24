import { router } from 'expo-router'
import { Alert, Text, View } from 'react-native'
import { Button, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { ScreenTitle, ScrollScreen } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { SurfaceWash } from '../components/ui/surface-wash'
import { SymbolTile } from '../components/ui/symbol-tile'
import { font, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { SyncCard } from '../sync/sync-card'
import { createStyles } from '../theme/use-theme'
import { type SessionUser, signOut, useSession } from './session'

export function AccountScreen() {
  const status = useSession((state) => state.status)
  const user = useSession((state) => state.user)
  if (status === 'loading') return <AccountSkeleton />
  if (!user) return <SignedOut />
  return <Profile user={user} />
}

function SignedOut() {
  const styles = useStyles()
  return (
    <ScrollScreen edges='bottom'>
      <Card>
        <SurfaceWash />
        <SymbolTile
          name={{ ios: 'person.crop.circle', android: 'person', web: 'person' }}
        />
        <ScreenTitle>{strings.account.title}</ScreenTitle>
        <Text style={styles.body}>{strings.account.signedOutHint}</Text>
        <Button size='lg' onPress={() => router.push('/account/sign-up')}>
          <ButtonText>{strings.account.signUp}</ButtonText>
        </Button>
        <Button
          variant='outline'
          onPress={() => router.push('/account/sign-in')}
        >
          <ButtonText>{strings.account.signIn}</ButtonText>
        </Button>
      </Card>
    </ScrollScreen>
  )
}

function Profile({ user }: { user: SessionUser }) {
  const styles = useStyles()
  return (
    <ScrollScreen edges='bottom'>
      <Card>
        <SurfaceWash />
        <SymbolTile
          name={{
            ios: 'person.crop.circle.fill',
            android: 'person',
            web: 'person',
          }}
        />
        <CardTitle>{user.name}</CardTitle>
        <Text style={styles.muted}>{user.email}</Text>
      </Card>
      <SyncCard />
      <Button variant='outline' onPress={confirmSignOut}>
        <ButtonText>{strings.account.signOut}</ButtonText>
      </Button>
      <Button variant='ghost' onPress={() => router.push('/account/delete')}>
        <ButtonText>{strings.account.deleteAccount}</ButtonText>
      </Button>
    </ScrollScreen>
  )
}

const confirmSignOut = () =>
  Alert.alert(strings.account.signOutTitle, strings.account.signOutBody, [
    { text: strings.common.cancel, style: 'cancel' },
    {
      text: strings.account.signOut,
      style: 'destructive',
      onPress: () => void signOut(),
    },
  ])

function AccountSkeleton() {
  const styles = useStyles()
  return (
    <View style={styles.skeleton}>
      <Skeleton height={88} rounded='lg' />
      <Skeleton height={160} rounded='lg' />
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.foreground },
  muted: { ...font.body, color: colors.mutedForeground },
  skeleton: {
    flex: 1,
    gap: space.lg,
    padding: space.lg,
    backgroundColor: colors.background,
  },
}))
