import { copy, escapeHtml, newsletterFooterLink, wordmark } from './content.js'

export const roseIssue = {
  id: 'newsletter-crystal-fabric-rose-intro',
  subject: 'A crystal rose you can make your own',
  preheader: 'A closer look at the petals and the little plaque you can personalise.',
  article: 'https://www.crystocraft.com/blog/crystal-fabric-rose-figurine/?utm_source=crystocraft&utm_medium=email&utm_campaign=crystal_fabric_rose_intro&utm_content=story_button',
  photoAlt: 'Fuchsia Crystal Fabric rose with a heart-shaped plaque.',
  rangeId: 'wnwHz9OTG7PHipq8a0qp',
  caption: 'D0605-001-CFU000',
  bucket: 'crystocraft-costing.firebasestorage.app',
  path: 'range_products/wnwHz9OTG7PHipq8a0qp/1791364193467-D0605-001-CFU000.jpg',
  md5: '5B/f9onBcR9ijjiyiP66wA==',
  sha256: 'bc9d2ebae1dba7cafc1c59de36e855d292844e8f5cac60c07f64d5d4dd955ad4',
}

export function reviewedRoseHtml(photoUrl) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${roseIssue.subject}</title></head>
<body style="margin:0;background:#f7f4ed;color:#292725;font-family:Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${roseIssue.preheader}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f7f4ed"><tr><td align="center" style="padding:20px 8px">
<!--[if mso]><table role="presentation" width="580"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#fffdf8" style="max-width:580px;border:1px solid #ded9cf"><tr><td style="padding:28px 24px;color:#292725;font:16px/1.6 Arial,Helvetica,sans-serif">
<img width="156" height="25" src="${wordmark}" alt="Crystocraft" style="display:block;width:156px;height:25px">
<p style="margin:28px 0 8px;font:bold 11px/1.5 Arial,Helvetica,sans-serif;letter-spacing:1.6px;color:#702639">THE CRYSTAL FABRIC ROSE</p>
<h1 style="margin:0 0 20px;font:normal 34px/1.13 Georgia,'Times New Roman',serif">A rose made to hold a message.</h1>
<p style="margin:0 0 20px">If you’re new to Crystocraft, here’s one piece that shows what we make: crystal gifts you can make your own.</p>
<img width="530" src="${escapeHtml(photoUrl)}" alt="${roseIssue.photoAlt}" style="display:block;width:100%;max-width:530px;height:auto;margin:0;color:#292725">
<p style="margin:20px 0">Tiny crystals catch the light across each petal. The little engraved plaque is where you can add a name, a date or a few words that matter.</p>
<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td bgcolor="#702639" style="mso-padding-alt:12px 18px"><a href="${escapeHtml(roseIssue.article)}" style="display:inline-block;padding:12px 18px;color:#ffffff;font:bold 15px/1.4 Arial,Helvetica,sans-serif;text-decoration:none">See the rose and engraving ideas</a></td></tr></table>
<p style="margin:24px 0 16px">Sourcing for a shop, brand or event? Reply and tell me what you’re looking for. I can suggest a few ideas.</p>
<p style="margin:0 0 24px">Best regards,<br>Eddie<br>Crystocraft</p>
<p style="border-top:1px solid #ded9cf;padding-top:16px;margin:0;font:13px/1.6 Arial,Helvetica,sans-serif">Crystocraft · United Art Metals Factory Limited · Hong Kong<br>${newsletterFooterLink(copy.en.unsubscribe)}</p>
</td></tr></table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`
}
