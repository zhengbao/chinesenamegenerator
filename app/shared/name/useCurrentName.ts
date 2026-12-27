import type { ChineseName } from './types'

export function useCurrentName() {
  return useState<ChineseName | null>('current-chinese-name', () => null)
}
