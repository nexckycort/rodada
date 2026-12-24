import { Text, View } from 'react-native'
import { Button, ButtonText } from '../components/ui/button'
import { Icon } from '../components/ui/icon'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'
import { setGroupSharing, useGroup } from './group-store'
import { useShareState } from './use-roster'

export function GroupBanner() {
  const styles = useStyles()
  const state = useShareState()
  const leaving = useGroup((group) => group.membership?.exit != null)
  if (state === null) return null
  return (
    <View style={styles.banner}>
      <GroupIcon />
      <Text accessibilityLiveRegion='polite' style={styles.text}>
        {strings.groups.banner[leaving ? 'leaving' : state]}
      </Text>
      {leaving ? null : <SharingButton />}
    </View>
  )
}

function SharingButton() {
  const sharing = useGroup((state) => state.membership?.sharing ?? false)
  return (
    <Button
      size='sm'
      variant='ghost'
      accessibilityLabel={
        sharing
          ? `${strings.groups.banner.stop}: ${strings.groups.share}`
          : strings.groups.share
      }
      onPress={() => void setGroupSharing(!sharing)}
    >
      <ButtonText>
        {sharing ? strings.groups.banner.stop : strings.groups.banner.resume}
      </ButtonText>
    </Button>
  )
}

function GroupIcon() {
  const colors = useColors()
  return (
    <Icon
      name={{ ios: 'person.3.fill', android: 'groups', web: 'groups' }}
      size={18}
      tintColor={colors.primary}
    />
  )
}

const useStyles = createStyles((colors) => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 48,
    paddingLeft: space.md,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySubtle,
  },
  text: { ...font.label, flex: 1, color: colors.foreground },
}))
