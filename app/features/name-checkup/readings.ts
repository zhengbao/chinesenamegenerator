import { lookupGivenCharacter, SURNAME_PINYIN } from '../../shared/name/lexicon'
import { fallbackPinyin } from '../../shared/name/pinyinFallback'
import { lookupSurname } from '../../shared/surnames/lookup'
import { stripPinyinTone, toneFromPinyin } from '../../shared/name/phonetics'

/** Extra readings for characters that appear in checkup examples but not in the generator pool. */
const EXTRA_READINGS: Record<string, string> = {
  狗: 'gǒu', 屎: 'shǐ', 贱: 'jiàn', 丑: 'chǒu', 死: 'sǐ', 瓜: 'guā', 傻: 'shǎ',
  笨: 'bèn', 鬼: 'guǐ', 外: 'wài', 佬: 'lǎo', 洋: 'yáng', 子: 'zǐ', 腾: 'téng',
  统: 'tǒng', 礼: 'lǐ', 珍: 'zhēn', 香: 'xiāng', 肚: 'dù', 疼: 'téng', 饭: 'fàn',
  桶: 'tǒng', 无: 'wú', 禽: 'qín', 兽: 'shòu', 猪: 'zhū', 神: 'shén', 经: 'jīng',
  病: 'bìng', 犯: 'fàn', 下: 'xià', 脐: 'qí', 眼: 'yǎn', 阳: 'yáng', 痿: 'wěi',
  假: 'jiǎ', 二: 'èr', 剩: 'shèng', 铁: 'tiě', 柱: 'zhù', 翠: 'cuì', 花: 'huā',
  建: 'jiàn', 国: 'guó', 丽: 'lì', 红: 'hóng', 美: 'měi', 秀: 'xiù', 英: 'yīng',
  桂: 'guì', 芬: 'fēn', 卫: 'wèi', 军: 'jūn', 芝: 'zhī', 深: 'shēn', 障: 'zhàng',
  残: 'cán', 迈: 'mài', 克: 'kè', 尔: 'ěr', 艾: 'ài', 米: 'mǐ', 莉: 'lì',
  约: 'yuē', 翰: 'hàn', 汤: 'tāng', 姆: 'mǔ', 杰: 'jié', 露: 'lù', 西: 'xī',
  彼: 'bǐ', 得: 'dé', 威: 'wēi', 廉: 'lián', 佐: 'zuǒ', 藤: 'téng', 渡: 'dù',
  边: 'biān', 智: 'zhì', 吴: 'wú', 范: 'fàn', 史: 'shǐ', 杜: 'dù', 秦: 'qín',
  朱: 'zhū', 沈: 'shěn', 夏: 'xià', 杨: 'yáng', 贾: 'jiǎ', 京: 'jīng', 兵: 'bīng',
  群: 'qún', 逸: 'yì', 琦: 'qí', 燕: 'yàn', 伟: 'wěi', 正: 'zhèng', 月: 'yuè',
  老: 'lǎo',
}

export function readingFor(character: string): string {
  const given = lookupGivenCharacter(character)
  if (given) return given.pinyin
  const surname = lookupSurname(character)
  if (surname) return surname.pinyin
  if (SURNAME_PINYIN[character]) return SURNAME_PINYIN[character]
  return EXTRA_READINGS[character] || fallbackPinyin(character) || ''
}

export function plainReading(character: string): string {
  return stripPinyinTone(readingFor(character))
}

export function toneOf(character: string): number {
  return toneFromPinyin(readingFor(character))
}

export function plainName(characters: string): string {
  return [...characters].map(plainReading).join('')
}
