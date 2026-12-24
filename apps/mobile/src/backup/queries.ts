import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LAST_BACKUP_KEY } from '../storage/backup'
import { getKv } from '../storage/db'
import { exportBackup } from './export-backup'
import { importBackup, pickBackup } from './import-backup'
import { importGpxFiles, pickGpxFiles } from './import-gpx'

const lastBackupKey = ['backup', 'last'] as const

export const useLastBackup = () =>
  useQuery({
    queryKey: lastBackupKey,
    queryFn: async () => {
      const saved = await getKv(LAST_BACKUP_KEY)
      return saved === null ? null : Number(saved)
    },
  })

export const useExportBackup = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: exportBackup,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: lastBackupKey }),
  })
}

export const useImportBackup = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const file = await pickBackup()
      return file === null ? null : importBackup(file)
    },
    onSettled: () => queryClient.invalidateQueries(),
  })
}

export const useImportGpx = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const files = await pickGpxFiles()
      return files === null ? null : importGpxFiles(files)
    },
    onSettled: () => queryClient.invalidateQueries(),
  })
}
