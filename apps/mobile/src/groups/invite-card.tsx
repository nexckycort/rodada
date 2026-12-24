import { useState } from 'react'
import { Share, Text } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { formatCode, spellCode } from './code'
import { QrCode } from './qr-code'

const QR_SIZE = 240

export function InviteCard({
  name,
  code,
  url,
}: {
  name: string
  code: string
  url: string
}) {
  const styles = useStyles()
  const [open, setOpen] = useState(false)
  return (
    <Card>
      <CardTitle>{strings.groups.invite}</CardTitle>
      <Text
        selectable
        adjustsFontSizeToFit
        numberOfLines={1}
        accessibilityLabel={strings.groups.codeLabel(spellCode(code))}
        style={styles.code}
      >
        {formatCode(code)}
      </Text>
      <Text style={styles.hint}>{strings.groups.inviteHint}</Text>
      {open ? <QrCode value={url} size={QR_SIZE} /> : null}
      <Button
        onPress={() =>
          void Share.share({
            message: strings.groups.message(name, url, formatCode(code)),
          }).catch(() => undefined)
        }
      >
        <ButtonIcon
          name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
        />
        <ButtonText>{strings.groups.invite}</ButtonText>
      </Button>
      <Button variant='outline' onPress={() => setOpen((shown) => !shown)}>
        <ButtonIcon
          name={{ ios: 'qrcode', android: 'qr_code_2', web: 'qr_code_2' }}
        />
        <ButtonText>
          {open ? strings.groups.hideQr : strings.groups.showQr}
        </ButtonText>
      </Button>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  code: { ...font.display, color: colors.foreground, letterSpacing: 2 },
  hint: { ...font.label, color: colors.mutedForeground },
}))
