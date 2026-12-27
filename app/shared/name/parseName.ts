const COMPOUND_SURNAMES = [
  '欧阳', '司马', '上官', '诸葛', '东方', '皇甫', '尉迟', '公孙',
  '慕容', '长孙', '宇文', '司徒', '司空', '夏侯', '令狐', '端木',
  '独孤', '南宫', '万俟', '闻人', '赫连', '澹台', '公羊', '濮阳',
  '淳于', '单于', '太叔', '申屠', '公冶', '宗政', '濮阳', '仲孙',
  '钟离', '宇文', '鲜于', '闾丘', '司寇', '亓官', '司徒',
]

const HAN = /\p{Script=Han}/u

export function hanCharacters(input: string): string[] {
  return [...input].filter((ch) => HAN.test(ch))
}

export function splitChineseName(characters: string): { surname: string, givenName: string } {
  const chars = hanCharacters(characters).join('')
  if (!chars) return { surname: '', givenName: '' }
  const compound = COMPOUND_SURNAMES.find((surname) => chars.startsWith(surname) && chars.length > surname.length)
  if (compound) {
    return { surname: compound, givenName: chars.slice(compound.length) }
  }
  return { surname: chars.slice(0, 1), givenName: chars.slice(1) }
}

export function isHanName(input: string): boolean {
  const chars = hanCharacters(input)
  return chars.length >= 1 && chars.length <= 4 && chars.join('') === input.trim()
}
