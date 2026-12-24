import { Directory, File, Paths } from 'expo-file-system'

export const photosDir = () => {
  const dir = new Directory(Paths.document, 'stop-photos')
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true })
  return dir
}

// iOS moves the app's folder on updates, so the saved path goes stale.
export const photoFile = (savedUri: string) =>
  new File(photosDir(), savedUri.slice(savedUri.lastIndexOf('/') + 1))

export const deletePhoto = (savedUri: string) => {
  const file = photoFile(savedUri)
  if (file.exists) file.delete()
}
