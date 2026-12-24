import { fromGpx } from '@rodada/core'
import { File } from 'expo-file-system'
import { importTrack } from '../storage/import-track'

export type GpxImport = { readonly imported: number; readonly skipped: number }

export const pickGpxFiles = async () => {
  const picked = await File.pickFileAsync({ multipleFiles: true })
  return picked.canceled ? null : picked.result
}

export const importGpxFiles = (files: readonly File[]): Promise<GpxImport> =>
  files.reduce<Promise<GpxImport>>(
    (previous, file) =>
      previous.then(async (total) => {
        const tracks = fromGpx(await file.text())
        const imported = await importTracks(tracks)
        return {
          imported: total.imported + imported,
          skipped: total.skipped + Math.max(1, tracks.length) - imported,
        }
      }),
    Promise.resolve({ imported: 0, skipped: 0 })
  )

const importTracks = (tracks: ReturnType<typeof fromGpx>) =>
  tracks.reduce(
    (previous, track) =>
      previous.then(
        async (count) => count + ((await importTrack(track)) ? 1 : 0)
      ),
    Promise.resolve(0)
  )
