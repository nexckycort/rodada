export type PermissionStep =
  | 'location'
  | 'background'
  | 'notifications'
  | 'battery'

export type PermissionGrant = {
  readonly granted: boolean
  readonly canAskAgain: boolean
}

export type PermissionSnapshot = {
  readonly location: PermissionGrant
  readonly background: PermissionGrant
  readonly notifications: PermissionGrant
  readonly batteryOptimized: boolean
}

export const pendingSteps = (
  snapshot: PermissionSnapshot,
  platform: 'android' | 'ios'
): PermissionStep[] => [
  ...(snapshot.location.granted ? [] : ['location' as const]),
  ...(snapshot.background.granted ? [] : ['background' as const]),
  ...(snapshot.notifications.granted ? [] : ['notifications' as const]),
  ...(platform === 'android' && snapshot.batteryOptimized
    ? ['battery' as const]
    : []),
]

export const needsSettings = (grant: PermissionGrant) =>
  !grant.granted && !grant.canAskAgain
