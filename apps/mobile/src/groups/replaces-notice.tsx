import { Text } from 'react-native'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { useGroup } from './group-store'

export function ReplacesNotice() {
  const styles = useStyles()
  const name = useGroup((state) =>
    state.membership?.exit === null ? state.membership.name : null
  )
  if (name === null) return null
  return <Text style={styles.text}>{strings.groups.join.replaces(name)}</Text>
}

const useStyles = createStyles((colors) => ({
  text: { ...font.body, color: colors.warning },
}))
