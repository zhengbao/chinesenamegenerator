export interface HanziCharData {
  strokes: string[]
  medians: number[][][]
}

const shardCache = new Map<number, Promise<Record<string, HanziCharData>>>()

function shardIndex(character: string): number {
  return (character.codePointAt(0) || 0) % 16
}

async function loadShard(index: number): Promise<Record<string, HanziCharData>> {
  const cached = shardCache.get(index)
  if (cached) return cached
  const pending = fetch(`/hanzi/${index}.json`).then(async (response) => {
    if (!response.ok) throw new Error(`Stroke data shard ${index} failed to load`)
    return response.json() as Promise<Record<string, HanziCharData>>
  })
  shardCache.set(index, pending)
  return pending
}

export async function loadCharacterData(character: string): Promise<HanziCharData | null> {
  const shard = await loadShard(shardIndex(character))
  return shard[character] ?? null
}
