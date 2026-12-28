export type CheckSeverity = 'avoid' | 'caution' | 'pass'

export interface SensitiveHit {
  severity: Exclude<CheckSeverity, 'pass'>
  title: string
  explanation: string
  replacements: string[]
}

interface Rule {
  test: (full: string, surname: string, given: string, plain: string) => boolean
  severity: Exclude<CheckSeverity, 'pass'>
  title: string
  explanation: string
  replacements: (surname: string) => string[]
}

function withSurname(surname: string, givens: string[]): string[] {
  const family = surname || '王'
  return givens.map((given) => family + given)
}

const RULES: Rule[] = [
  {
    test: (full) => /老外|洋鬼子|鬼佬|鬼子|倭奴|洋人|黑鬼|白皮|东亚病夫/.test(full),
    severity: 'avoid',
    title: 'Ethnic or xenophobic wording',
    explanation: 'A native speaker hears a slur or a mocking label for foreigners, not a personal name. Using it as a Chinese name reads as a joke at someone else’s expense.',
    replacements: (surname) => withSurname(surname === '老' ? '王' : surname, ['明安', '浩然', '清和']),
  },
  {
    test: (full, _surname, given) => /傻瓜|笨蛋|白痴|蠢货|废物|混蛋|王八|滚蛋|狗屎|他妈|妈的|傻逼|傻B|脑残|智障|智残/.test(full + given),
    severity: 'avoid',
    title: 'Insult or profanity',
    explanation: 'These characters are everyday insults. As a name they sound like the bearer is being mocked, which is offensive in any formal or social setting.',
    replacements: (surname) => withSurname(surname, ['明哲', '嘉宁', '文雅']),
  },
  {
    test: (_full, _surname, given) => /[丑贱死屎尿屁狗婊]/.test(given) || /二狗|狗剩|狗蛋|狗子/.test(given),
    severity: 'avoid',
    title: 'Derogatory or mocking given name',
    explanation: 'Names such as 二狗 or characters like 丑, 贱, 死, and 狗 are rural nicknames or insults. Native speakers treat them as crude or comic, not as a respectful personal name.',
    replacements: (surname) => withSurname(surname, ['明安', '子恒', '清扬']),
  },
  {
    test: (full) => full === '翠花' || /翠花$/.test(full) || full.includes('翠花'),
    severity: 'caution',
    title: 'Stereotyped comic name',
    explanation: '翠花 is a real older given name, but in jokes it is used as a stock “country girl” label. Many listeners will hear a stereotype rather than a chosen modern name.',
    replacements: (surname) => withSurname(surname, ['雨桐', '嘉怡', '婉清']),
  },
  {
    test: (full, _s, _g, plain) =>
      full.includes('杜子腾') || plain.includes('duziteng') || full.includes('肚子疼'),
    severity: 'avoid',
    title: 'Homophone of 肚子疼',
    explanation: '杜子腾 is a classic joke name: it sounds like 肚子疼, “stomachache”. Native speakers will laugh or wince, and the person may be teased.',
    replacements: () => ['杜子恒', '杜明安', '杜清和'],
  },
  {
    test: (full, _s, _g, plain) =>
      full.includes('史珍香') || plain.includes('shizhenxiang') || full.includes('屎真香'),
    severity: 'avoid',
    title: 'Homophone of 屎真香',
    explanation: '史珍香 is a well-known vulgar pun on 屎真香. Even if each character looks elegant alone, the full name is heard as a toilet joke.',
    replacements: () => ['史清扬', '史嘉宁', '史明轩'],
  },
  {
    test: (full, _s, _g, plain) =>
      full === '范统' || full.endsWith('范统') || plain === 'fantong' || full.includes('饭桶'),
    severity: 'avoid',
    title: 'Homophone of 饭桶',
    explanation: '范统 sounds like 饭桶, a rude word for a useless person. It is a standard example of a name that native speakers immediately hear as an insult.',
    replacements: () => ['范明哲', '范清和', '范嘉树'],
  },
  {
    test: (full, surname, given, plain) =>
      (surname === '吴' && given === '礼') || full === '吴礼' || (plain === 'wuli' && surname === '吴'),
    severity: 'avoid',
    title: 'Homophone of 无礼',
    explanation: '吴礼 sounds like 无礼, “rude” or “without manners”. The joke is immediate for Mandarin speakers.',
    replacements: () => ['吴明礼', '吴嘉言', '吴清和'],
  },
  {
    test: (full, _s, _g, plain) =>
      /秦寿|禽兽/.test(full) || plain === 'qinshou',
    severity: 'avoid',
    title: 'Homophone of 禽兽',
    explanation: '秦寿 sounds like 禽兽, “beast”. It is a common teasing name and reads as an insult.',
    replacements: () => ['秦嘉树', '秦明安', '秦清和'],
  },
  {
    test: (full, surname, given) =>
      surname === '朱' && /肉|猪|八戒|大肠|狗|屎/.test(given),
    severity: 'avoid',
    title: 'Surname pun with 朱',
    explanation: '朱 is a real surname, but pairing it with food or animal characters invites 猪 (“pig”) jokes. Native speakers will hear the pun even if you meant the dictionary meaning.',
    replacements: () => ['朱明安', '朱清和', '朱嘉宁'],
  },
  {
    test: (full, _s, _g, plain) =>
      /沈京兵|神经病/.test(full) || plain.includes('shenjingbing'),
    severity: 'avoid',
    title: 'Homophone of 神经病',
    explanation: '沈京兵 sounds like 神经病, a rude way to say someone is crazy. It is not usable as a respectful name.',
    replacements: () => ['沈嘉言', '沈明安', '沈清和'],
  },
  {
    test: (full, surname, given) =>
      (surname === '范' && given === '剑') || full.includes('犯贱'),
    severity: 'avoid',
    title: 'Homophone of 犯贱',
    explanation: '范剑 sounds like 犯贱, a vulgar insult. Listeners will hear the swear, not the surname and given name.',
    replacements: () => ['范明哲', '范清和', '范嘉树'],
  },
  {
    test: (full, _s, _g, plain) =>
      /夏建仁|下贱人/.test(full) || plain.includes('xiajianren'),
    severity: 'avoid',
    title: 'Homophone of 下贱人',
    explanation: '夏建仁 sounds like 下贱人, a class-based insult. It is a known joke name and should be avoided.',
    replacements: () => ['夏嘉宁', '夏明安', '夏清和'],
  },
  {
    test: (full, surname, given, plain) =>
      (surname === '杨' && given === '伟') || plain === 'yangwei',
    severity: 'caution',
    title: 'Homophone of 阳痿',
    explanation: '杨伟 is a real name borne by many people, but it sounds like 阳痿. Some listeners will smirk; others will not. Be aware of the pun before using it as a chosen English-to-Chinese name.',
    replacements: () => ['杨明伟', '杨嘉树', '杨清和'],
  },
  {
    test: (full, _s, given) =>
      given === '智深' || given === '芝深' || full.endsWith('智深') || full.endsWith('芝深'),
    severity: 'caution',
    title: 'Sounds close to insulting slang',
    explanation: '智深 is a literary name from 鲁智深, but 芝深 / 智深 can be misheard toward disability insults in fast speech. Prefer a clearer given name unless you specifically want the Water Margin allusion.',
    replacements: (surname) => withSurname(surname, ['明哲', '睿安', '文博']),
  },
  {
    test: (full) => /法轮|台独|藏独|疆独|共匪|反共|六四|文革余孽/.test(full),
    severity: 'avoid',
    title: 'Politically sensitive wording',
    explanation: 'These terms are politically charged. As a personal name they will distract from the person and can cause real social or official trouble.',
    replacements: (surname) => withSurname(surname, ['明安', '清和', '嘉言']),
  },
]

export function findSensitiveHits(
  full: string,
  surname: string,
  given: string,
  plain: string,
): SensitiveHit[] {
  const hits: SensitiveHit[] = []
  for (const rule of RULES) {
    if (!rule.test(full, surname, given, plain)) continue
    hits.push({
      severity: rule.severity,
      title: rule.title,
      explanation: rule.explanation,
      replacements: rule.replacements(surname),
    })
  }
  return hits
}
