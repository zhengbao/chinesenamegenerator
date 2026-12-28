/**
 * Lightweight pinyin fallback for characters outside the curated given-name list.
 * Used when a visitor types a name such as 王尼格, whose characters are real
 * but not in the generator pool.
 */
export const PINYIN_FALLBACK: Record<string, string> = {
  尼: 'ní', 格: 'gé', 内: 'nèi', 个: 'gè', 倪: 'ní', 葛: 'gé',
  付: 'fù', 克: 'kè', 发: 'fā', 科: 'kē', 碧: 'bì', 琪: 'qí',
  比: 'bǐ', 奇: 'qí', 迪: 'dí', 史: 'shǐ', 特: 'tè', 诗: 'shī',
  福: 'fú', 东: 'dōng', 汪: 'wāng', 何: 'hé', 龙: 'lóng', 尤: 'yóu',
  裴: 'péi', 胡: 'hú', 卡: 'kǎ', 可: 'kě', 法: 'fǎ', 施: 'shī',
  汤: 'tāng', 殷: 'yīn', 樊: 'fán', 萧: 'xiāo', 傅: 'fù', 阎: 'yán',
  尔: 'ěr', 斯: 'sī', 姆: 'mǔ', 森: 'sēn', 顿: 'dùn', 德: 'dé',
  布: 'bù', 莱: 'lái', 娜: 'nà', 莎: 'shā', 丽: 'lì', 丝: 'sī',
  丹: 'dān', 彼: 'bǐ', 得: 'dé', 约: 'yuē', 翰: 'hàn', 迈: 'mài',
  杰: 'jié', 威: 'wēi', 廉: 'lián', 亚: 'yà', 历: 'lì', 山: 'shān',
  大: 'dà', 路: 'lù', 易: 'yì', 玛: 'mǎ', 瑞: 'ruì', 蒂: 'dì',
  芬: 'fēn', 洛: 'luò', 伦: 'lún', 佐: 'zuǒ', 治: 'zhì', 查: 'chá',
  理: 'lǐ', 亨: 'hēng', 利: 'lì', 詹: 'zhān', 艾: 'ài', 米: 'mǐ',
  莉: 'lì', 露: 'lù', 西: 'xī', 乔: 'qiáo', 保: 'bǎo', 罗: 'luó',
  马: 'mǎ', 古: 'gǔ', 拉: 'lā', 维: 'wéi', 多: 'duō', 凯: 'kǎi',
  琳: 'lín', 达: 'dá', 珍: 'zhēn', 妮: 'nī', 姬: 'jī', 芙: 'fú',
  蕾: 'lěi', 娅: 'yà', 娃: 'wá', 狗: 'gǒu', 屎: 'shǐ', 贱: 'jiàn',
  丑: 'chǒu', 死: 'sǐ', 瓜: 'guā', 傻: 'shǎ', 笨: 'bèn', 鬼: 'guǐ',
  外: 'wài', 佬: 'lǎo', 洋: 'yáng', 子: 'zǐ', 腾: 'téng', 统: 'tǒng',
  礼: 'lǐ', 香: 'xiāng', 肚: 'dù', 疼: 'téng', 饭: 'fàn', 桶: 'tǒng',
  无: 'wú', 禽: 'qín', 兽: 'shòu', 猪: 'zhū', 神: 'shén', 经: 'jīng',
  病: 'bìng', 犯: 'fàn', 下: 'xià', 脐: 'qí', 眼: 'yǎn', 阳: 'yáng',
  痿: 'wěi', 假: 'jiǎ', 二: 'èr', 剩: 'shèng', 铁: 'tiě', 柱: 'zhù',
  翠: 'cuì', 花: 'huā', 建: 'jiàn', 国: 'guó', 红: 'hóng', 美: 'měi',
  秀: 'xiù', 英: 'yīng', 桂: 'guì', 卫: 'wèi', 军: 'jūn', 芝: 'zhī',
  深: 'shēn', 障: 'zhàng', 残: 'cán', 吴: 'wú', 范: 'fàn', 杜: 'dù',
  秦: 'qín', 朱: 'zhū', 沈: 'shěn', 夏: 'xià', 杨: 'yáng', 贾: 'jiǎ',
  京: 'jīng', 兵: 'bīng', 群: 'qún', 逸: 'yì', 琦: 'qí', 燕: 'yàn',
  伟: 'wěi', 正: 'zhèng', 月: 'yuè', 老: 'lǎo', 逼: 'bī', 操: 'cāo',
  滚: 'gǔn', 蛋: 'dàn', 妈: 'mā', 的: 'de', 婊: 'biǎo', 尿: 'niào',
  屁: 'pì', 你: 'nǐ', 我: 'wǒ', 他: 'tā', 她: 'tā', 们: 'men',
  是: 'shì', 不: 'bù', 了: 'le', 在: 'zài', 有: 'yǒu', 和: 'hé',
  这: 'zhè', 那: 'nà', 女: 'nǚ', 人: 'rén', 名: 'míng', 姓: 'xìng',
}

export function fallbackPinyin(character: string): string {
  return PINYIN_FALLBACK[character] || ''
}
