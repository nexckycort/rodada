import { Directory, File, Paths } from 'expo-file-system'

export const photosDir = () => {
  const dir = new Directory(Paths.document, 'stop-photos')
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true })
  return dir
}

export const deleteFile = (uri: string) => {
  const file = new File(uri)
  if (file.exists) file.delete()
}
