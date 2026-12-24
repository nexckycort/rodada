import { useRouter } from 'expo-router'
import { Button, ButtonText } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { SwitchRow } from '../components/ui/switch-row'
import { strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { setGroupSharing } from './group-store'
import { useShareState } from './use-roster'

export function SharingCard({ sharing }: { sharing: boolean }) {
  const { navigate } = useRouter()
  const idle = useRecorder((state) => state.status === 'idle')
  const state = useShareState() ?? 'off'
  return (
    <Card>
      <SwitchRow
        label={strings.groups.share}
        hint={strings.groups.shareState[state]}
        value={sharing}
        onChange={(value) => void setGroupSharing(value)}
      />
      {idle ? (
        <Button onPress={() => navigate('/record')}>
          <ButtonText>{strings.groups.record}</ButtonText>
        </Button>
      ) : null}
    </Card>
  )
}
