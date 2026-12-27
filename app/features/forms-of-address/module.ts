import FormsOfAddress from './FormsOfAddress.vue'
import type { FeatureModule } from '../../shared/modules/types'

const module: FeatureModule = {
  id: 'forms-of-address',
  title: 'Forms of address',
  summary: 'Names and titles for friends, work, family, and more.',
  order: 60,
  component: FormsOfAddress,
}

export default module
