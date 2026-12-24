import { useState } from 'react'
import { Button, ButtonText } from '../components/ui/button'
import { strings } from '../i18n/strings'

const PAGE = 12

export const useShowMore = <T,>(items: readonly T[]) => {
  const [count, setCount] = useState(PAGE)
  return {
    visible: items.slice(0, count),
    more:
      items.length > count ? (
        <Button
          variant='ghost'
          onPress={() => setCount((current) => current + PAGE * 2)}
        >
          <ButtonText>{strings.garage.showMore}</ButtonText>
        </Button>
      ) : null,
  }
}
