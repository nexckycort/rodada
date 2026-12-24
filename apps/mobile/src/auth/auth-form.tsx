import { useMutation } from '@tanstack/react-query'
import { type Href, router } from 'expo-router'
import type { ReactNode } from 'react'
import { Text } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { ScreenTitle, ScrollScreen } from '../components/ui/screen'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { AuthError } from './session'

export const authErrorText = (error: Error | null) =>
  strings.account.errors[error instanceof AuthError ? error.key : 'unknown']

export function AuthForm({
  submitLabel,
  title = submitLabel,
  submitVariant = 'default',
  submit,
  footer,
  children,
}: {
  submitLabel: string
  title?: string
  submitVariant?: 'default' | 'destructive'
  submit: () => Promise<void>
  footer?: ReactNode
  children: ReactNode
}) {
  const styles = useStyles()
  const { mutate, isPending, isError, error } = useMutation({
    mutationFn: submit,
    onSuccess: () => router.back(),
  })
  return (
    <ScrollScreen edges='bottom'>
      <ScreenTitle>{title}</ScreenTitle>
      <Card>
        {children}
        {isError ? (
          <Text accessibilityRole='alert' style={styles.error}>
            {authErrorText(error)}
          </Text>
        ) : null}
      </Card>
      <Button
        size='lg'
        variant={submitVariant}
        disabled={isPending}
        onPress={() => mutate()}
      >
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>{submitLabel}</ButtonText>
      </Button>
      {footer}
    </ScrollScreen>
  )
}

export function AuthLink({ label, to }: { label: string; to: Href }) {
  return (
    <Button variant='ghost' onPress={() => router.replace(to)}>
      <ButtonText>{label}</ButtonText>
    </Button>
  )
}

const useStyles = createStyles((colors) => ({
  error: { ...font.label, color: colors.destructive },
}))
