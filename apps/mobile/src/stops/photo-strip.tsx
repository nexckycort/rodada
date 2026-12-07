import type { Stop } from '@rodada/core'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { SymbolView } from 'expo-symbols'
import { Alert, FlatList, Pressable, View } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'
import { useAddStopPhoto, useRemoveStopPhoto } from './queries'

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.7,
}

export function PhotoStrip({ stop }: { stop: Stop }) {
  const styles = useStyles()
  const colors = useColors()
  const addPhoto = useAddStopPhoto(stop.id)
  const removePhoto = useRemoveStopPhoto()

  const addAll = async (uris: string[]) => {
    await Promise.all(uris.map((uri) => addPhoto.mutateAsync(uri))).catch(() =>
      Alert.alert(strings.stops.photoError)
    )
  }
  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync()
    if (!permission.granted) return Alert.alert(strings.stops.cameraDenied)
    const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS)
    if (result.canceled) return
    await addAll(result.assets.map((asset) => asset.uri))
  }
  const pickPhotos = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      ...PICKER_OPTIONS,
      allowsMultipleSelection: true,
    })
    if (result.canceled) return
    await addAll(result.assets.map((asset) => asset.uri))
  }

  return (
    <>
      {stop.photos.length > 0 ? (
        <FlatList
          horizontal
          data={stop.photos}
          keyExtractor={(photo) => photo.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.strip}
          renderItem={({ item }) => (
            <View>
              <Image
                source={item.uri}
                style={styles.photo}
                contentFit='cover'
                transition={150}
              />
              <Pressable
                accessibilityRole='button'
                accessibilityLabel={strings.stops.removePhoto}
                hitSlop={8}
                onPress={() => removePhoto.mutate(item.id)}
                style={styles.remove}
              >
                <SymbolView
                  name={{ ios: 'xmark', android: 'close', web: 'close' }}
                  size={14}
                  tintColor={colors.foreground}
                />
              </Pressable>
            </View>
          )}
        />
      ) : null}
      <View style={styles.buttons}>
        <Button
          variant='secondary'
          style={styles.grow}
          disabled={addPhoto.isPending}
          onPress={() => void takePhoto()}
        >
          <ButtonIcon
            name={{
              ios: 'camera',
              android: 'photo_camera',
              web: 'photo_camera',
            }}
          />
          <ButtonText>{strings.stops.takePhoto}</ButtonText>
        </Button>
        <Button
          variant='secondary'
          style={styles.grow}
          disabled={addPhoto.isPending}
          onPress={() => void pickPhotos()}
        >
          <ButtonIcon
            name={{
              ios: 'photo.on.rectangle',
              android: 'photo_library',
              web: 'photo_library',
            }}
          />
          <ButtonText>{strings.stops.pickPhoto}</ButtonText>
        </Button>
      </View>
    </>
  )
}

const useStyles = createStyles((colors) => ({
  strip: { gap: space.sm },
  photo: { width: 112, height: 112, borderRadius: radius.md },
  remove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.card,
  },
  buttons: { flexDirection: 'row', gap: space.sm },
  grow: { flex: 1 },
}))
