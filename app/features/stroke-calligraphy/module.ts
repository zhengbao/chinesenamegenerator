import StrokeCalligraphy from './StrokeCalligraphy.vue'
import type { FeatureModule } from '../../shared/modules/types'

const module: FeatureModule = {
  id: 'stroke-calligraphy',
  title: 'Strokes and calligraphy',
  summary: 'Stroke-order animation and several script styles.',
  order: 50,
  component: StrokeCalligraphy,
}

export default module
