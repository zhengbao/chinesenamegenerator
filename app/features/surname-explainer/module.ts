import SurnameExplainer from './SurnameExplainer.vue'
import type { FeatureModule } from '../../shared/modules/types'

const module: FeatureModule = {
  id: 'surname-explainer',
  title: 'Surname guide',
  summary: 'Origin and meaning of the current surname.',
  order: 20,
  component: SurnameExplainer,
}

export default module
