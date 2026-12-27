import GeneratorPanel from './GeneratorPanel.vue'
import type { FeatureModule } from '../../shared/modules/types'

const module: FeatureModule = {
  id: 'name-generator',
  title: 'Name generator',
  summary: 'Turn an English name into a Chinese name with a local, repeatable method.',
  order: 10,
  alwaysVisible: true,
  component: GeneratorPanel,
}

export default module
