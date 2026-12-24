import { FormTargetGate } from '../../garage/forms/form-target'
import { OdometerForm } from '../../garage/forms/odometer-form'

export default function OdometerRoute() {
  return (
    <FormTargetGate>{(target) => <OdometerForm {...target} />}</FormTargetGate>
  )
}
