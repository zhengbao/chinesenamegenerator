import { lookupSurname, listSurnameRecords } from '../../shared/surnames/lookup'

/** Additional real Chinese surnames beyond the MPS 2020 top-100 set bundled for ranking. */
const EXTRA_SURNAMES = new Set(
  [...'乔倪汤滕殷毕邬安乐时皮卞齐康伍元卜和穆祁禹狄米贝明臧计伏成谈茅庞纪舒屈项祝阮蓝闵席季麻强路娄危童颜梅盛刁骆樊凌霍虞支柯管经房裘缪干解应宗宣郁单杭包诸左吉钮嵇邢滑裴荣翁荀羊於惠甄曲家封芮羿储靳汲邴糜松井富巫乌焦巴弓牧隗山谷车宓蓬全郗班仰秋仲伊宫宁仇栾暴甘厉戎祖符景詹束幸司韶郜蓟薄印宿怀蒲邰从鄂索咸籍卓蔺屠蒙池阴郁胥能苍双闻莘党翟贡劳逄姬申扶堵冉宰郦雍郤璩桑桂濮牛寿通边扈燕冀郏浦尚农温别庄晏柴瞿充慕连茹习宦艾鱼容古易慎戈庾终暨居衡步都耿满弘匡国文寇广禄阙东欧殳沃利蔚越夔隆师巩厍聂晁勾敖融冷訾辛阚那简饶空毋沙乜养鞠须丰巢关蒯相查后荆红游竺权逯盖益桓'],
)

const JAPANESE_SURNAMES = new Set([
  '佐藤', '鈴木', '铃木', '高橋', '高橋', '高桥', '田中', '伊藤', '渡辺', '渡边',
  '山本', '中村', '小林', '加藤', '吉田', '山田', '山口', '松本', '井上', '木村',
  '清水', '山崎', '池田', '橋本', '桥本', '阿部', '石川', '山下', '中島', '中岛',
  '佐佐木', '佐々木',
])

const JAPANESE_CHARS = new Set([...'佐藤渡辺斎斉嶋畑辻込峠俣凪雫椛笹岡島沢浜瀬桜竜広恵穂'])

const SIMILAR: Record<string, string[]> = {
  佐: ['左', '邹', '张'],
  藤: ['滕', '邓', '冯'],
  渡: ['杜', '董', '邓'],
  边: ['卞', '范', '潘'],
  木: ['林', '宋', '李'],
  山: ['单', '沈', '孙'],
  本: ['贲', '潘', '范'],
  井: ['金', '姜', '江'],
  村: ['陈', '程', '崔'],
}

export function isKnownChineseSurname(surname: string): boolean {
  if (!surname) return false
  if (lookupSurname(surname)) return true
  if (surname.length === 1 && EXTRA_SURNAMES.has(surname)) return true
  return listSurnameRecords().some((record) => record.character === surname)
}

export function looksJapanese(full: string, surname: string): boolean {
  if (JAPANESE_SURNAMES.has(full.slice(0, 2)) || JAPANESE_SURNAMES.has(surname)) return true
  if (surname.length === 1 && JAPANESE_CHARS.has(surname) && !isKnownChineseSurname(surname)) return true
  return false
}

export function similarSurnames(surname: string): string[] {
  if (SIMILAR[surname]) return SIMILAR[surname]
  return ['王', '李', '张']
}

export function isTopSurname(surname: string): boolean {
  return Boolean(lookupSurname(surname)?.rank2020)
}
