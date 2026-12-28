import NameCheckup from './NameCheckup.vue'
import type { FeatureModule } from '../../shared/modules/types'

const module: FeatureModule = {
  id: 'name-checkup',
  title: 'Name checkup',
  summary: 'Local review of sensitive wording, English-ear pronunciation, surname authenticity, sound, and vibe.',
  order: 15,
  component: NameCheckup,
}

export default module
