import { registerAutoEnd } from './auto-end'
import { useAutoRide } from './settings'
import { registerTripWatch, startTripWatch } from './watch'

export const registerAutoRide = () => {
  registerTripWatch()
  registerAutoEnd()
  const settings = useAutoRide.getState()
  if (settings.enabled)
    void startTripWatch(settings.mode).catch(() => undefined)
}
