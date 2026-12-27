import SelfIntroduction from './SelfIntroduction.vue'
import type { FeatureModule } from '../../shared/modules/types'

const module: FeatureModule = {
  id: 'self-introduction',
  title: 'Self-introduction',
  summary: 'Copyable English templates that use the Chinese name.',
  order: 70,
  component: SelfIntroduction,
}

export default module
