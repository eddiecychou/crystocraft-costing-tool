import logo from '../assets/logo.png'
import CollectionHero from './CollectionHero'
import './collectionHero.css'

// Public artwork and copy only. No profile, navigation, cached previews or
// mounted customer providers while Auth and the live profile are unresolved.
export default function ShopLoading() {
  return (
    <div className="oc-auth min-h-screen overflow-x-clip">
      <div className="bg-[var(--oc-deep)] text-white">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">
          <img src={logo} alt="Crystocraft" className="h-7 w-auto brightness-0 invert" />
          <span className="text-xs text-white/85 uppercase tracking-widest hidden md:inline">Wholesale Catalogue</span>
        </div>
      </div>
      <div className="bg-white md:h-[55px] border-b border-line" aria-hidden="true" />
      <main className="max-w-6xl mx-auto px-4 py-6">
        <CollectionHero eyebrow="Welcome">
          <p className="buyer-checking flex items-center gap-3 text-sm" role="status">
            <span aria-hidden="true" className="size-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />
            Checking access…
          </p>
        </CollectionHero>
      </main>
    </div>
  )
}
