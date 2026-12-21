import type { EffectName } from '../types'
import type { Effect } from './effect'
import { wave } from './wave'

export const effects: Record<EffectName, Effect> = { wave }
