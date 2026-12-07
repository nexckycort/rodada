import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'
import { type ReactNode } from 'react'
import { Text } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { ScreenTitle, ScrollScreen } from '../components/ui/screen'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { AuthError } from './session'

export function AuthForm({
  submitLabel,
  submit,
  switchLabel,
  switchTo,
  children,
}: {
  submitLabel: string
  submit: () => Promise<void>
  switchLabel: string
  switchTo: '/account/sign-in' | '/account/sign-up'
  children: ReactNode
}) {
  const styles = useStyles()
  const { mutate, isPending, isError, error } = useMutation({
    mutationFn: submit,
    onSuccess: () => router.back(),
  })
  const message = error instanceof AuthError ? error.key : 'unknown'
  return (
    <ScrollScreen edges='bottom'>
      <ScreenTitle>{submitLabel}</ScreenTitle>
      <Card>
        {children}
        {isError ? (
          <Text accessibilityRole='alert' style={styles.error}>
            {strings.account.errors[message]}
          </Text>
        ) : null}
      </Card>
      <Button size='lg' disabled={isPending} onPress={() => mutate()}>
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>{submitLabel}</ButtonText>
      </Button>
      <Button variant='ghost' onPress={() => router.replace(switchTo)}>
        <ButtonText>{switchLabel}</ButtonText>
      </Button>
    </ScrollScreen>
  )
}

const useStyles = createStyles((colors) => ({
  error: { ...font.label, color: colors.destructive },
}))
