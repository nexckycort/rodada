import { Share } from 'react-native'
import { strings } from '../i18n/strings'
import { currentPosition } from '../map/current-position'
import { mapsUrl } from '../sos/emergency'
import { startLiveShare } from './live-share'

export const shareCurrentLocation = async () => {
  await Share.share({
    message: strings.rides.record.shareLocationText(
      mapsUrl(await currentPosition())
    ),
  })
}

export const shareLiveLink = async (url: string) => {
  await Share.share({ message: strings.live.message(url) })
}

export const goLive = async () => shareLiveLink(await startLiveShare())
