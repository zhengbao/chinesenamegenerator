import FamousPeople from './FamousPeople.vue'
import type { FeatureModule } from '../../shared/modules/types'

const module: FeatureModule = {
  id: 'famous-people',
  title: 'Famous people',
  summary: 'Well-known people who share the surname.',
  order: 30,
  component: FamousPeople,
}

export default module
