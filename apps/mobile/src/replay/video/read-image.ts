import { Skia } from '@shopify/react-native-skia'
import { File } from 'expo-file-system'

export const readImage = async (uri: string) => {
  const data = Skia.Data.fromBytes(await new File(uri).bytes())
  const image = Skia.Image.MakeImageFromEncoded(data)
  data.dispose()
  return image
}
