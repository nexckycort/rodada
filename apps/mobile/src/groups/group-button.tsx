import { useRouter } from 'expo-router'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { strings } from '../i18n/strings'
import { useGroup } from './group-store'

export function GroupButton() {
  const { push } = useRouter()
  const name = useGroup((state) =>
    state.membership?.exit === null ? state.membership.name : null
  )
  const count = useGroup((state) => state.members.length)
  return (
    <Button
      size='sm'
      variant={name === null ? 'secondary' : 'default'}
      accessibilityLabel={
        name === null ? strings.groups.title : strings.groups.open(name)
      }
      onPress={() => push('/group')}
    >
      <ButtonIcon
        name={{ ios: 'person.3.fill', android: 'groups', web: 'groups' }}
      />
      <ButtonText>
        {name !== null && count > 1
          ? `${strings.groups.button} · ${count}`
          : strings.groups.button}
      </ButtonText>
    </Button>
  )
}
