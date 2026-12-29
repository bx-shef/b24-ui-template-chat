import type { Bx24Icon } from '@bxshefby/icons-json'

const actionIcons = [
  [/^(найд|найт|ищи|иска|поиск|провер\S* в интернет|погугл)/iu, 'i-bx24-main-search-2'],
  [/^(позвон|перезвон|набрат|набери|звонок)/iu, 'i-bx24-outline-phone-out'],
  [/^(добав|прибав|внест|внеси|завест|заведи)/iu, 'i-bx24-outline-circle-plus'],
  [/^(напомн|напомин)/iu, 'i-bx24-outline-notification'],
  [/^(письм|отправ\S* письмо|перешли письмо)/iu, 'i-bx24-outline-mail'],
  [/^(открыт|открой|перейт|перейди|(?:показать|покажи) карточк)/iu, 'i-bx24-outline-link'],
  [/^(назнач|запланир|календар|встреч|(?:записать|запиши|перенести|перенеси) (?:встреч|в календар|на при[её]м))/iu, 'i-bx24-outline-calendar'],
  [/^(напиш|написат|черновик|подготов\S* (письм|ответ|черновик))/iu, 'i-bx24-outline-edit-m']
] as const satisfies ReadonlyArray<readonly [RegExp, Bx24Icon]>


export function actionIcon(label: string): Bx24Icon | '' {
  const text = label.replace(/^[\s«"'✦•\-–—]+/u, '')
  return actionIcons.find(([pattern]) => pattern.test(text))?.[1] ?? ''
}
