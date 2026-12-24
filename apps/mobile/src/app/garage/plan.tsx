import { FormTargetGate } from '../../garage/forms/form-target'
import { PlanForm } from '../../garage/forms/plan-form'

export default function PlanRoute() {
  return <FormTargetGate>{(target) => <PlanForm {...target} />}</FormTargetGate>
}
