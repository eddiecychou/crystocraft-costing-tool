const mirror = 'wordpress_mc_popup'
const footer = (template, locale, wording, from) => ({
  placement: 'footer', capture: mirror, template, locale, wording, from,
})

// Archived in the pre-cutover export on Dec 6. The mirror alone identifies
// neither widget nor wording. Its footer profiles require a widget-specific receipt.
export const legacyForms = {
  '57616-popup': {
    placement: 'popup', capture: 'wordpress_popup', template: 57616, locale: 'en',
    wording: 'Join our newsletter. New designs, offers and stories — straight to your inbox. Subscribe.',
    from: '2026-07-28T17:05:02Z',
  },
  '67-footer': footer(67, 'en', 'Join Our Newsletter · Subscribe', '2026-07-28T14:59:18Z'),
  '20847-footer': footer(20847, 'zh-hant', '獲知Crystocraft最新消息 · 立即登記', '2026-10-03T16:44:06Z'),
  '60856-footer': footer(60856, 'ja', 'ニュースレター登録 · Subscribe', '2026-08-28T14:32:09Z'),
  '65275-footer': footer(65275, 'fr', 'Rejoignez notre newsletter · S’abonner', '2026-09-01T11:13:19Z'),
}

export const legacyArchiveThrough = '2026-12-06T08:11:06Z'

export function legacyPageLocale(path) {
  const prefix = path.split('/')[1]
  return ['zh-hant', 'ja', 'fr', 'es'].includes(prefix) ? prefix : 'en'
}
