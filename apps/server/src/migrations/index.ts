import init from './0001_init.ts'
import papers from './0002_papers.ts'
import maintenance from './0003_maintenance.ts'

export const migrations = {
  '0001_init': init,
  '0002_papers': papers,
  '0003_maintenance': maintenance,
}
