import type { Component } from 'vue'

export interface FeatureModule {
  id: string
  title: string
  summary: string
  order: number
  /** When true, the module renders even before a Chinese name is chosen. */
  alwaysVisible?: boolean
  component: Component
}
