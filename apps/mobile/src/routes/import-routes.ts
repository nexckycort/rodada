import { routesFromGpx, shapeRoute } from '@rodada/core'
import type { File } from 'expo-file-system'
import { pickGpxFiles } from '../backup/import-gpx'
import { strings } from '../i18n/strings'
import { saveRoute } from '../storage/planned-routes'

export const importRoutes = async () => {
  const files = await pickGpxFiles()
  if (files === null) return null
  return files.reduce<Promise<readonly string[]>>(
    (previous, file) =>
      previous.then(async (ids) => [...ids, ...(await importFile(file))]),
    Promise.resolve([])
  )
}

const importFile = async (file: File) => {
  const found = routesFromGpx(await file.text()).flatMap((route) => {
    const shape = shapeRoute(route.points)
    return shape === null ? [] : [{ ...shape, name: route.name }]
  })
  return found.reduce<Promise<readonly string[]>>(
    (previous, route) =>
      previous.then(async (ids) => [
        ...ids,
        await saveRoute({
          ...route,
          name: route.name ?? fallbackName(file.name),
          source: 'gpx',
        }),
      ]),
    Promise.resolve([])
  )
}

const fallbackName = (file: string) =>
  file.replace(/\.[^.]*$/, '').trim() || strings.routes.untitled
