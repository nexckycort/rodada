import { BikeScreen } from '../../bike/bike-screen'
import { useBikes } from '../../bike/queries'
import { VehicleScreen } from '../../vehicle/vehicle-screen'

function VehicleTab() {
  const { data } = useBikes()
  if (data === undefined || data.length === 0) return <BikeScreen />
  return <VehicleScreen bikes={data} />
}

export default VehicleTab
