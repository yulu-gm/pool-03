import type { WingModule } from '../shared/contract'
import { views } from './views'
import { upperViews } from './upper/views'

export const mall: WingModule = {
  floors: {
    M1: () => import('./index'),
    M2: () => import('./upper/index'),
    'M−1': async () => ({create:(await import('./deck')).basement}),
  },
  entries: {
    court:{ pose:views.court, flags:{power:1} },
    balcony:{pose:upperViews.gallery,flags:{power:1,view:1}},
    cinema:{pose:upperViews.cinema,flags:{power:1,view:1}},
  },
  views:{...views,...upperViews},
}
