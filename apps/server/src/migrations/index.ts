import init from './0001_init.ts'
import papers from './0002_papers.ts'
import maintenance from './0003_maintenance.ts'
import garage from './0004_garage.ts'
import sync from './0005_sync.ts'
import liveShares from './0006_live_shares.ts'
import rideGroups from './0007_ride_groups.ts'
import emergencyAlerts from './0008_emergency_alerts.ts'
import routingUsage from './0009_routing_usage.ts'

export const migrations = {
  '0001_init': init,
  '0002_papers': papers,
  '0003_maintenance': maintenance,
  '0004_garage': garage,
  '0005_sync': sync,
  '0006_live_shares': liveShares,
  '0007_ride_groups': rideGroups,
  '0008_emergency_alerts': emergencyAlerts,
  '0009_routing_usage': routingUsage,
}
