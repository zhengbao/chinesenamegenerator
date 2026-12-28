import PopularRankings from './PopularRankings.vue'
import type { FeatureModule } from '../../shared/modules/types'

const module: FeatureModule = {
  id: 'popular-rankings',
  title: 'Community favorites',
  summary: 'Live popular surnames and generated names from visitor picks.',
  order: 15,
  alwaysVisible: true,
  component: PopularRankings,
}

export default module
