import { homeHero } from './homeHero'
import { heroContent } from './homepageContent'

export default function CollectionHero({ eyebrow, children }) {
  return (
    <section className="buyer-hero -mt-6">
      <picture>
        <source media={homeHero.mobileQuery} srcSet={homeHero.mobile} />
        <img src={homeHero.desktop} alt="" width="1200" height="900" fetchpriority="high" />
      </picture>
      <div className="buyer-intro">
        <p className="eyebrow break-words">{eyebrow}</p>
        <h1>{heroContent.heading} <em>{heroContent.emphasis}</em></h1>
        <p className="buyer-summary">{heroContent.supporting}</p>
        {children}
      </div>
    </section>
  )
}
