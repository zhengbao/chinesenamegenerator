import SurnameDistribution from './SurnameDistribution.vue'
import type { FeatureModule } from '../../shared/modules/types'

const module: FeatureModule = {
  id: 'surname-distribution',
  title: 'Distribution',
  summary: 'Where the surname is concentrated.',
  order: 40,
  component: SurnameDistribution,
}

export default module
