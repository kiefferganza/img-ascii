import type { EffectName } from '../types'
import type { Effect } from './effect'
import { rain } from './rain'
import { reveal } from './reveal'
import { shimmer } from './shimmer'
import { wave } from './wave'

export const effects: Record<EffectName, Effect> = { reveal, wave, shimmer, rain }
