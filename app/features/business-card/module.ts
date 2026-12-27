import BusinessCard from './BusinessCard.vue'
import type { FeatureModule } from '../../shared/modules/types'

const module: FeatureModule = {
  id: 'business-card',
  title: 'Business card',
  summary: 'Templates, selectable fields, and PNG or PDF download.',
  order: 80,
  component: BusinessCard,
}

export default module
