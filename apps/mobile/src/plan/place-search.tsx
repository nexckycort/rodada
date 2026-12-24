import type { Place } from '@rodada/contracts'
import type { LatLon } from '@rodada/core'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Keyboard, Pressable, Text, View } from 'react-native'
import { Skeleton } from '../components/ui/skeleton'
import { TextField } from '../components/ui/text-field'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { language, strings } from '../i18n/strings'
import { api } from '../lib/api'
import { createStyles, useColors } from '../theme/use-theme'
import { addStop } from './plan-draft'
import { usePlan } from './plan-provider'

const TYPING_PAUSE_MS = 400
const MIN_LETTERS = 2

export function PlaceSearch() {
  const styles = useStyles()
  const { draft, here, change, lookAt } = usePlan()
  const [text, setText] = useState('')
  const query = useSettled(text.trim())
  const near = draft.origin ?? here
  const onPick = (place: Place) => {
    Keyboard.dismiss()
    setText('')
    change(addStop(draft, place))
    lookAt([...(near ? [near] : []), ...draft.stops, place])
  }
  return (
    <View style={styles.search}>
      <TextField
        label={strings.plan.search}
        placeholder={strings.plan.searchHint}
        value={text}
        onChangeText={setText}
        autoCorrect={false}
        maxLength={80}
        returnKeyType='search'
      />
      {text.trim().length >= MIN_LETTERS && query.length >= MIN_LETTERS ? (
        <Results query={query} near={near} onPick={onPick} />
      ) : null}
    </View>
  )
}

function Results({
  query,
  near,
  onPick,
}: {
  query: string
  near: LatLon | null
  onPick: (place: Place) => void
}) {
  const styles = useStyles()
  const { data, isPending, isError } = useQuery({
    queryKey: ['plan', 'places', query, near?.lat, near?.lon],
    queryFn: () =>
      api.routing.places.request({
        query: {
          q: query,
          language,
          ...(near && { lat: near.lat, lon: near.lon }),
        },
      }),
    retry: false,
  })
  if (isPending) return <Skeleton height={MIN_TOUCH} rounded='md' />
  if (isError)
    return <Text style={styles.hint}>{strings.plan.searchError}</Text>
  if (data.data.length === 0)
    return <Text style={styles.hint}>{strings.plan.searchEmpty}</Text>
  return (
    <View style={styles.results}>
      {data.data.map((place) => (
        <PlaceRow key={place.id} place={place} onPick={onPick} />
      ))}
    </View>
  )
}

function PlaceRow({
  place,
  onPick,
}: {
  place: Place
  onPick: (place: Place) => void
}) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <Pressable
      accessibilityRole='button'
      android_ripple={{ color: colors.pressed }}
      onPress={() => onPick(place)}
      style={styles.result}
    >
      <Text numberOfLines={1} style={styles.name}>
        {place.name}
      </Text>
      {place.area ? (
        <Text numberOfLines={1} style={styles.hint}>
          {place.area}
        </Text>
      ) : null}
    </Pressable>
  )
}

const useSettled = (text: string) => {
  const [settled, setSettled] = useState(text)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), TYPING_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [text])
  return settled
}

const useStyles = createStyles((colors) => ({
  search: { gap: space.sm },
  hint: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
  results: {
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  result: {
    minHeight: MIN_TOUCH,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  name: { ...font.body, fontWeight: '700', color: colors.foreground },
}))
