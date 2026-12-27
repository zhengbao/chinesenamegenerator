import { moduleEnabled } from './flags'
import type { FeatureModule } from './types'

const discovered = import.meta.glob<{ default: FeatureModule }>('../../features/*/module.ts', {
  eager: true,
})

export function listModules(): FeatureModule[] {
  return Object.values(discovered)
    .map((entry) => entry.default)
    .filter((mod) => mod && moduleEnabled(mod.id))
    .sort((a, b) => a.order - b.order)
}
