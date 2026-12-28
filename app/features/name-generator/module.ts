import GeneratorPanel from './GeneratorPanel.vue'
import type { FeatureModule } from '../../shared/modules/types'

const module: FeatureModule = {
  id: 'name-generator',
  title: 'Name generator',
  summary: 'Generate Chinese names from an English name or a guided set of choices.',
  order: 10,
  alwaysVisible: true,
  component: GeneratorPanel,
}

export default module
