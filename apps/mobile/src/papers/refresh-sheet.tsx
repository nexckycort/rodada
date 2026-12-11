import type { BikeDocuments, OwnerDocumentType } from '@rodada/contracts'
import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Chip, ChipGroup } from '../components/ui/chip'
import { font, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'
import { useRefreshDocuments } from './queries'

const OWNER_TYPES = [
  'cc',
  'ce',
  'nit',
  'passport',
  'ppt',
  'ti',
] as const satisfies readonly OwnerDocumentType[]

export function RefreshSheet({
  bikeId,
  stored,
  onDone,
}: {
  bikeId: string
  stored: BikeDocuments | undefined
  onDone: () => void
}) {
  const styles = useStyles()
  const colors = useColors()
  const { mutate, isPending, error, reset } = useRefreshDocuments()
  const needsPlate = stored?.plate == null
  const needsOwner = stored?.owner == null
  const [plate, setPlate] = useState('')
  const [ownerType, setOwnerType] = useState<OwnerDocumentType>('cc')
  const [document, setDocument] = useState('')
  const message =
    error != null
      ? error._tag === 'DocumentsRejected'
        ? error.message
        : strings.papers.consultError
      : null
  const ready =
    (!needsPlate || plate.trim().length >= 5) &&
    (!needsOwner || document.trim().length >= 3)

  const consult = () => {
    mutate(
      {
        params: { id: bikeId },
        payload: {
          ...(needsPlate && plate.trim()
            ? { plate: plate.trim().toUpperCase() }
            : {}),
          ...(needsOwner && document.trim()
            ? { owner: { documentType: ownerType, document: document.trim() } }
            : {}),
        },
      },
      {
        onSuccess: () => {
          reset()
          onDone()
        },
      }
    )
  }

  return (
    <>
      <Text style={styles.sheetTitle}>{strings.papers.refreshTitle}</Text>
      <Text style={styles.hint}>{strings.papers.refreshHint}</Text>
      {needsPlate ? (
        <View style={styles.field}>
          <Text style={styles.label}>{strings.papers.plate}</Text>
          <TextInput
            style={styles.input}
            placeholder={strings.papers.platePlaceholder}
            placeholderTextColor={colors.mutedForeground}
            value={plate}
            onChangeText={(value) => setPlate(value.toUpperCase())}
            autoCapitalize='characters'
            autoCorrect={false}
            maxLength={6}
          />
        </View>
      ) : null}
      {needsOwner ? (
        <>
          <Text style={styles.label}>{strings.papers.ownerType}</Text>
          <ChipGroup>
            {OWNER_TYPES.map((type) => (
              <Chip
                key={type}
                label={strings.papers.ownerTypes[type]}
                selected={type === ownerType}
                onPress={() => setOwnerType(type)}
              />
            ))}
          </ChipGroup>
          <View style={styles.field}>
            <Text style={styles.label}>{strings.papers.ownerDocument}</Text>
            <TextInput
              style={styles.input}
              placeholder={strings.papers.ownerDocumentPlaceholder}
              placeholderTextColor={colors.mutedForeground}
              value={document}
              onChangeText={(value) =>
                setDocument(value.replace(/[^A-Za-z\d]/g, ''))
              }
              autoCapitalize='characters'
              autoCorrect={false}
              maxLength={15}
            />
          </View>
        </>
      ) : null}
      {message != null ? (
        <Text style={[styles.hint, { color: colors.destructive }]}>
          {message}
        </Text>
      ) : null}
      <Button size='lg' disabled={!ready || isPending} onPress={consult}>
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>
          {isPending ? strings.papers.consulting : strings.papers.consult}
        </ButtonText>
      </Button>
      <Text style={styles.source}>{strings.papers.source}</Text>
    </>
  )
}

const useStyles = createStyles((colors) => ({
  sheetTitle: { ...font.heading, color: colors.foreground },
  hint: { ...font.label, color: colors.mutedForeground },
  label: { ...font.label, color: colors.mutedForeground },
  field: { gap: space.xs },
  input: {
    ...font.body,
    color: colors.foreground,
    minHeight: 44,
    paddingHorizontal: space.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  source: { ...font.label, color: colors.mutedForeground, textAlign: 'center' },
}))
