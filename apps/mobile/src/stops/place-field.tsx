import type { Stop } from '@rodada/core'
import { useQuery } from '@tanstack/react-query'
import * as Location from 'expo-location'
import { Chip, ChipGroup } from '../components/ui/chip'
import { TextField } from '../components/ui/text-field'
import { strings } from '../i18n/strings'

export function PlaceField({
  stop,
  value,
  onChange,
}: {
  stop: Stop
  value: string
  onChange: (place: string) => void
}) {
  const suggestion = useQuery({
    queryKey: ['place-suggestion', stop.lat, stop.lon],
    queryFn: () => suggestPlace(stop.lat, stop.lon),
    staleTime: Infinity,
    retry: false,
  })
  return (
    <>
      <TextField
        label={strings.stops.place}
        placeholder={strings.stops.placePlaceholder}
        value={value}
        onChangeText={onChange}
      />
      {suggestion.data && suggestion.data !== value ? (
        <ChipGroup>
          <Chip
            label={`${strings.stops.suggestPlace}: ${suggestion.data}`}
            icon={{
              ios: 'location.fill',
              android: 'location_on',
              web: 'location_on',
            }}
            selected={false}
            onPress={() => onChange(suggestion.data ?? '')}
          />
        </ChipGroup>
      ) : null}
    </>
  )
}

const suggestPlace = async (latitude: number, longitude: number) => {
  const results = await Location.reverseGeocodeAsync({ latitude, longitude })
  const place = results[0]
  if (!place) return null
  const name = place.name ?? place.street
  const area = place.district ?? place.city
  return (
    [name, area]
      .filter((part) => part !== null && part !== undefined && part !== '')
      .join(', ') || null
  )
}
