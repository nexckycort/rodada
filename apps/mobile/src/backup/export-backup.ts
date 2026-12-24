import { File, FileMode, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { isoDay } from '../garage/days'
import { strings } from '../i18n/strings'
import { rideTitle } from '../rides/ride-title'
import { routeData } from '../routes/route-row'
import {
  backupBikes,
  backupGarage,
  backupRideIds,
  LAST_BACKUP_KEY,
} from '../storage/backup'
import { setKv } from '../storage/db'
import { photoFile } from '../storage/files'
import { getRoute, listRoutes } from '../storage/planned-routes'
import { getRide } from '../storage/rides'
import { bikeInput, rideInput } from '../sync/payload'
import { type BackupEntry, entryLine, headerLine } from './format'

export const exportBackup = async () => {
  const now = new Date()
  const file = new File(Paths.cache, `rodada-${isoDay(now)}.jsonl`)
  file.create({ overwrite: true })
  const handle = file.open(FileMode.WriteOnly)
  const encoder = new TextEncoder()
  const writeLine = (line: string) =>
    handle.writeBytes(encoder.encode(`${line}\n`))
  await writeEntries(writeLine, now.getTime()).finally(() => handle.close())
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/octet-stream',
    dialogTitle: strings.backup.save,
    UTI: 'public.data',
  })
  await setKv(LAST_BACKUP_KEY, String(now.getTime()))
}

const writeEntries = async (
  writeLine: (line: string) => Promise<void>,
  createdAt: number
) => {
  const write = (entry: BackupEntry) => writeLine(entryLine(entry))
  await writeLine(headerLine(createdAt))
  await inOrder(await backupBikes(), ({ bike, editedAt }) =>
    write({
      type: 'bike',
      bike: { id: bike.id, ...bikeInput(bike), updatedAt: editedAt },
    })
  )
  await inOrder(await backupGarage(), (entry) =>
    write({ type: 'garage', ...entry })
  )
  await inOrder(await listRoutes(), async ({ id }) => {
    const route = await getRoute(id)
    if (route === null) return
    await write({
      type: 'route',
      id,
      name: route.name,
      source: route.source,
      distanceM: route.distanceM,
      gainM: route.gainM,
      lossM: route.lossM,
      createdAt: route.createdAt,
      data: routeData(route),
    })
  })
  await inOrder(await backupRideIds(), async (id) => {
    const ride = await getRide(id)
    if (ride === null) return
    await write({ type: 'ride', id, ride: rideInput(ride, rideTitle(ride)) })
    await inOrder(
      ride.allStops.flatMap((stop) =>
        stop.photos.map((photo) => ({ ...photo, stopId: stop.id }))
      ),
      async (photo) => {
        const saved = photoFile(photo.uri)
        if (!saved.exists) return
        await write({
          type: 'photo',
          id: photo.id,
          stopId: photo.stopId,
          base64: await saved.base64(),
        })
      }
    )
  })
}

const inOrder = <T>(items: readonly T[], task: (item: T) => Promise<void>) =>
  items.reduce(
    (previous, item) => previous.then(() => task(item)),
    Promise.resolve()
  )
