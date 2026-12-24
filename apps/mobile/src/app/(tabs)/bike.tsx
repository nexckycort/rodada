import { BikeScreen } from '../../bike/bike-screen'
import { useBikes } from '../../bike/queries'
import { VehicleScreen } from '../../vehicle/vehicle-screen'

export default function VehicleTab() {
  const { data } = useBikes()
  const bike = data?.[0]
  if (data === undefined || bike === undefined) return <BikeScreen />
  return <VehicleScreen bike={bike} bikes={data} />
}
