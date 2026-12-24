import init from './0001_init.ts'
import papers from './0002_papers.ts'
import maintenance from './0003_maintenance.ts'
import garage from './0004_garage.ts'
import sync from './0005_sync.ts'

export const migrations = {
  '0001_init': init,
  '0002_papers': papers,
  '0003_maintenance': maintenance,
  '0004_garage': garage,
  '0005_sync': sync,
}
