import type { WingModule } from '../shared/contract'
import { views } from './views'

export const mall: WingModule = {
  floors: {
    M1: () => import('./index'),
    M2: async () => ({create:(await import('./deck')).upper}),
    'M−1': async () => ({create:(await import('./deck')).basement}),
  },
  entries: { court:{ pose:views.court, flags:{power:1} } },
  views,
}
