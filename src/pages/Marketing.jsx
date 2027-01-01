import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Catalogues from './Catalogues'
import BlogGenerator from './BlogGenerator'
import MarketingContacts from './MarketingContacts'
import Campaigns from './Campaigns'
import PortalUpdatesAdmin from './PortalUpdatesAdmin'
import FrontPageConfig from './FrontPageConfig'
import DailyDrafts from '../marketing/DailyDrafts'
import { useRole } from '../access'

const TABS = [
  { v: 'drafts',     label: 'Daily Drafts' },
  { v: 'contacts',   label: 'Contacts' },
  { v: 'campaigns',  label: 'Campaigns' },
  // Front Page config writes settings/front_page, which is admin-only in
  // firestore.rules — so hide it from sales (they'd only hit a save error).
  { v: 'frontpage',  label: 'Front Page', adminOnly: true },
  { v: 'updates', label: 'Portal Updates' },
  { v: 'blog',       label: 'Blog Writer' },
  { v: 'catalogues', label: 'Catalogues' },
]

export default function Marketing() {
  const role = useRole()
  const tabs = TABS.filter(t => !t.adminOnly || role === 'admin')
  // Contact detail pages return with ?tab=contacts.  The old bare /marketing
  // route always opens Daily Drafts, which made an edit feel like it had sent
  // the operator to a different area of the app.
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const initialTab = tabs.some(t => t.v === requestedTab) ? requestedTab : 'drafts'
  const [tab, setTab] = useState(initialTab)
  // Contacts tab hands off a hand-picked contact list to the Campaigns tab
  // (owner: "click a few contacts and send a template email") — lifted here
  // since both are sibling tabs of the same page, not separate routes.
  const [presetContactIds, setPresetContactIds] = useState(null)

  // Also honour browser Back/Forward and a direct Marketing link with a tab.
  useEffect(() => {
    setTab(tabs.some(t => t.v === requestedTab) ? requestedTab : 'drafts')
  }, [requestedTab, role])

  // A deep link can open a tab beyond the first screen. Scroll only this strip.
  const activeTab = useRef(null)
  useLayoutEffect(() => {
    const button = activeTab.current
    if (!button) return
    const strip = button.parentElement
    const reveal = () => {
      const item = button.getBoundingClientRect()
      const bounds = strip.getBoundingClientRect()
      if (item.left < bounds.left || item.right > bounds.right) {
        strip.scrollLeft += item.left - bounds.left + (item.width - bounds.width) / 2
      }
    }
    reveal()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(reveal)
    observer.observe(strip)
    observer.observe(button)
    return () => observer.disconnect()
  }, [tab, role])

  function selectTab(nextTab) {
    setTab(nextTab)
    const next = new URLSearchParams(searchParams)
    if (nextTab === 'drafts') next.delete('tab')
    else next.set('tab', nextTab)
    setSearchParams(next)
  }

  return (
    <div>
      <div className="px-4 md:px-6 pt-4 md:pt-6 pb-0 border-b border-ivory-dark">
        <h1 className="text-xl md:text-2xl mb-4">Marketing</h1>
        <div role="group" aria-label="Marketing sections" className="marketing-sections flex overflow-x-auto overflow-y-hidden whitespace-nowrap">
          {tabs.map(t => (
            <button key={t.v} ref={tab === t.v ? activeTab : null} aria-pressed={tab === t.v} onClick={() => selectTab(t.v)}
              className={`min-h-11 px-4 py-2 text-sm font-medium border-b-2 focus-visible:outline-offset-[-3px] transition-colors -mb-px shrink-0 ${
 tab === t.v ? 'border-brand-600 text-brand-600' : 'border-transparent text-ink-60 hover:text-ink'
              }`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'catalogues' && <Catalogues embedded />}
      {tab === 'frontpage'  && <FrontPageConfig embedded />}
      {tab === 'updates' && <PortalUpdatesAdmin />}
      {tab === 'blog'       && <BlogGenerator embedded />}
      {tab === 'contacts'   && (
        <MarketingContacts onSendEmail={ids => { setPresetContactIds(ids); selectTab('campaigns') }} />
      )}
      {tab === 'campaigns'  && (
        <Campaigns presetContactIds={presetContactIds} onConsumedPreset={() => setPresetContactIds(null)} />
      )}
      {tab === 'drafts'     && <DailyDrafts initialContactMode={searchParams.get('contact')==='quiet90'?'quiet90':'all'} />}
    </div>
  )
}
