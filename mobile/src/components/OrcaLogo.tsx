import Svg, { Path } from 'react-native-svg'
import { colors } from '../theme/mobile-theme'
import { LUA_MARK_HEIGHT, LUA_MARK_PATH, LUA_MARK_VIEW_BOX, LUA_MARK_WIDTH } from './lua-mark-path'

type Props = {
  size?: number
  color?: string
}

export function OrcaLogo({ size = 24, color = colors.textPrimary }: Props) {
  const width = size * (LUA_MARK_WIDTH / LUA_MARK_HEIGHT)
  return (
    <Svg width={width} height={size} viewBox={LUA_MARK_VIEW_BOX}>
      <Path fill={color} fillRule="evenodd" d={LUA_MARK_PATH} />
    </Svg>
  )
}
