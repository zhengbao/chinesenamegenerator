/**
 * Turn a module off without deleting its folder.
 * A missing key is treated as enabled, so a newly added module folder shows up
 * automatically. Set a key to false to hide that module.
 *
 * Deleting `app/features/<id>/` is also safe: the registry only loads folders
 * that exist, and the other modules keep working.
 */
export const moduleFlags: Record<string, boolean> = {
  'name-generator': true,
  'name-checkup': true,
  'surname-explainer': true,
  'famous-people': true,
  'stroke-calligraphy': true,
  'surname-distribution': true,
  'forms-of-address': true,
  'self-introduction': true,
  'business-card': true,
  'popular-rankings': true,
}

export function moduleEnabled(id: string): boolean {
  return moduleFlags[id] !== false
}
