import { formatOcDate } from '../ocTime.js'
import { useState, useMemo, useCallback, useEffect, Fragment } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { wooCataloguePage, wooProbeI18nSeo } from '../wooSyncApi'
import { seoLanguages } from '../seoStateApi'
import { loadWooCatalogueOverviewCache, saveWooCatalogueOverviewCache } from '../wooCache'
import { loadB2cStock } from '../b2cStock'
import { downloadCsv } from '../exportCsv'
import LoadingBar from '../components/LoadingBar'
import { RefreshCcw, Download, AlertTriangle, ShoppingCart, ExternalLink, ChevronRight, ArrowUp, ArrowDown } from 'lucide-react'

// A product code's join stems. Woo SKUs carry a 1–2 letter prefix
// ("U0265-001", "UA062-224") but the internal catalogue often stores only the
// bare design number ("0265", "0088") or one of the two letters. So we emit
// the letters+digits form, each single-letter form, AND the bare digits — a
// match on any counts. Suffix (format / colour / running-no) is always
// dropped; per owner the prefix isn't load-bearing for "is this in our
// catalogue".
function stems(code) {
  const m = String(code || '').toUpperCase().match(/^([A-Z]{0,3})(\d{2,6})/)
  if (!m) return []
  const [, letters, digits] = m
  const out = [letters + digits, digits]
  if (letters.length >= 2) out.push(letters[0] + digits, letters[letters.length - 1] + digits)
  return [...new Set(out.filter(Boolean))]
}

// WooCommerce catalogue overview + SEO checklist + WPML translation coverage
// (Ecommerce, admin). Read-only. Cached (chunked) to woo_cache so it loads
// without waiting on the slow WordPress admin. SEO tab shows the real Yoast
// title / meta description (v28.4) alongside heuristics; Translations tab
// classifies each published English product's language pages as translated /
// draft / stub / missing (see classifyLang — WPML's own "translation exists"
// flag is set even for the empty draft duplicates it auto-creates, so it can't
// be trusted alone). wc/v3 serves one language per call, so the catalogue is
// fetched once per active WPML language (Simplified Chinese excluded — not
// planned). Both confirmed available via the Diagnostics probe.

const fmtWhen = (d) => {
  if (!d) return ''
  const mins = Math.round((Date.now() - d.getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  if (mins < 1440) return `${Math.round(mins / 60)} h ago`
  return formatOcDate(d, { day: 'numeric', month: 'short', year: 'numeric' }, 'en-GB')
}
const fmtDate = (s) => (s ? formatOcDate(s, { day: 'numeric', month: 'short', year: '2-digit' }, 'en-GB') : '—')
const num = (v) => {
  if (v === null || v === undefined || v === '') return null // Number(null) is 0 — guard it
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

// Min/max selling price across a product's own price or its variations.
function priceRange(p) {
  const vals = p.variations?.length
    ? p.variations.map(v => num(v.price)).filter(v => v != null)
    : [num(p.sale_price) ?? num(p.price) ?? num(p.regular_price)].filter(v => v != null)
  if (!vals.length) return null
  const lo = Math.min(...vals), hi = Math.max(...vals)
  return lo === hi ? `${lo}` : `${lo}–${hi}`
}

// WPML language codes → short display labels. Order = display order.
const LANG_LABEL = { en: 'EN', fr: 'FR', ja: 'JA', es: 'ES', 'zh-hans': '简', 'zh-hant': '繁', de: 'DE', it: 'IT' }
const LANG_ORDER = ['en', 'zh-hant', 'fr', 'ja', 'es', 'de', 'it']
const langLabel = (c) => LANG_LABEL[c] || c.toUpperCase()
// Languages we deliberately do NOT translate into — excluded from the fetch,
// the coverage cards and the matrix. Simplified Chinese: not planned (owner).
const SKIP_LANGS = new Set(['zh-hans'])
// The site's frontend languages (per the 2026-09-02 WPML probe) — used when
// seoLanguages() isn't reachable (it's admin-only; a `woo` staff account
// can't call it).
const SITE_LANGS = ['en', 'zh-hant', 'fr', 'ja', 'es']

// Per-language translation state for one product, judged against the source
// (default-language) row. WPML records a `translations` entry the moment a
// translation POST exists — including the empty draft duplicates it
// auto-creates — so the raw flag reads "complete" even when nothing was
// translated. We classify instead:
//   source  — this IS the default-language row
//   missing — no product row for this language
//   draft   — a row exists but isn't published
//   stub    — published, but no body text OR the name is byte-identical to the
//             English name (a duplicate that was never actually translated)
//   ok      — published, has a description, and the name differs from English
const norm = (s) => String(s || '').trim().toLowerCase()
function classifyLang(group, code, src) {
  const srcCode = group.canonical.lang || 'en'
  if (code === srcCode) return 'source'
  const row = group.byLang.get(code)
  if (!row) return 'missing'
  if (row.status !== 'publish') return 'draft'
  // "Really translated" = published AND at least one visible field diverges
  // from English. WPML's auto-created duplicates copy every field verbatim, so
  // a straight copy (no divergence) is a stub, not a translation.
  const localized =
    norm(row.name) !== norm(src.name) ||
    (row.description_words > 0 && row.description_words !== src.description_words) ||
    (row.short_description_words > 0 && row.short_description_words !== src.short_description_words) ||
    (!!row.seo_title && norm(row.seo_title) !== norm(src.seo_title)) ||
    (!!row.seo_desc && norm(row.seo_desc) !== norm(src.seo_desc)) ||
    (!!row.slug && !!src.slug && row.slug !== src.slug)
  return localized ? 'ok' : 'stub'
}
const LANG_GLYPH = {
  source:  { t: '·', cls: 'text-platinum', title: 'Default language' },
  ok:      { t: '✓', cls: 'text-green-600', title: 'Translated (published, has content, name differs)' },
  stub:    { t: 'S', cls: 'text-amber-600 font-semibold', title: 'Stub — published but no body text, or name identical to English' },
  draft:   { t: 'D', cls: 'text-amber-600 font-semibold', title: 'Draft — translation exists but is not published' },
  missing: { t: '·', cls: 'text-platinum', title: 'No page in this language' },
}

// SEO heuristic — flags computed from what the WC REST product carries,
// including the real Yoast title / meta description (Yoast v28.4).
function seoFlags(p) {
  const f = []
  if (p.image_count === 0) f.push('No image')
  else if (p.images_missing_alt > 0) f.push(`${p.images_missing_alt}/${p.image_count} images no alt`)
  if (p.description_words === 0) f.push('No description')
  else if (p.description_words < 50) f.push(`Thin description (${p.description_words}w)`)
  if (p.short_description_words === 0) f.push('No short description')
  if (!p.categories?.length) f.push('No category')
  // Yoast meta
  if (!p.seo_desc_set) f.push('Meta description not written')
  else {
    const n = (p.seo_desc || '').length
    if (n > 158) f.push(`Meta description ${n} chars`)
    else if (n < 70) f.push(`Meta description short (${n})`)
  }
  { const n = (p.seo_title || '').length; if (n > 60) f.push(`SEO title ${n} chars`) }
  if (p.name_len > 60) f.push(`Name ${p.name_len} chars`)
  else if (p.name_len < 15) f.push('Name very short')
  if (!p.slug || /^product-?\d+$/i.test(p.slug) || /%|__/.test(p.slug)) f.push('Weak slug')
  if (!p.tag_count) f.push('No tags')
  return f
}

const STATUS_BADGE = {
  publish: 'bg-green-50 text-green-700',
  draft: 'bg-ivory text-ink-70',
  pending: 'bg-amber-50 text-amber-700',
  private: 'bg-purple-50 text-purple-700',
}

// Index by EVERY stem candidate of each code field, so a Woo SKU can hit
// whichever form the internal catalogue stored (UA062 / U062 / A062).
const indexByStem = (arr, codesOf, nameOf) => {
  const m = new Map()
  for (const x of arr) {
    const name = nameOf(x)
    for (const raw of [].concat(codesOf(x)).filter(Boolean)) {
      for (const s of stems(raw)) if (s && !m.has(s)) m.set(s, { name: name || s, code: raw })
    }
  }
  return m
}

const matchSources = [
  {
    key: 'figurine', label: 'Crystocraft Range',
    load: async () => indexByStem((await getDocs(collection(db, 'range_products'))).docs.map(d => d.data()),
      x => [x.design_code, x.design_no, x.sku], x => x.design_name || x.description),
  },
  {
    key: 'corp', label: 'Corporate Gifts',
    load: async () => indexByStem((await getDocs(collection(db, 'products'))).docs.map(d => d.data()),
      x => [x.product_code, x.sku, x.code], x => x.name),
  },
  {
    key: 'b2c', label: 'Finished Goods',
    load: async () => indexByStem(await loadB2cStock({ throwOnError: true }), x => x.code, x => x.name),
  },
]

export default function WooCatalogue() {
  const [rows, setRows] = useState(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [fetchedAt, setFetchedAt] = useState(null)
  const [fromCache, setFromCache] = useState(false)
  const [tab, setTab] = useState('catalogue') // catalogue | seo | diagnostics
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [issuesOnly, setIssuesOnly] = useState(true)
  const [hideSwarovski, setHideSwarovski] = useState(true)
  const [sort, setSort] = useState({ key: null, dir: 'asc' })
  const [expanded, setExpanded] = useState(null)
  const [probe, setProbe] = useState(null)
  const [probing, setProbing] = useState(false)
  const [internal, setInternal] = useState(null) // { figurine, corp, b2c } stem→{name} maps
  const [loadingInternal, setLoadingInternal] = useState(false)

  useEffect(() => {
    let live = true
    loadWooCatalogueOverviewCache().then((c) => {
      if (live && c?.rows?.length) { setRows(c.rows); setFetchedAt(c.fetchedAt); setFromCache(true) }
    })
    return () => { live = false }
  }, [])

  // A failed read must not be interpreted as an empty catalogue. Keep the
  // successful indexes for this visit and wait for an explicit retry.
  const [matchFailure, setMatchFailure] = useState(null)
  async function loadInternal() {
    if (loadingInternal || internal) return
    setLoadingInternal(true)
    setMatchFailure(null)
    const indexes = { ...matchFailure?.indexes }
    const pending = matchSources.filter(source => !indexes[source.key])
    const results = await Promise.allSettled(pending.map(async source => source.load()))
    const failed = []
    results.forEach((result, i) => {
      const { key, label } = pending[i]
      if (result.status === 'fulfilled') indexes[key] = result.value
      else failed.push(label)
    })
    if (failed.length) setMatchFailure({ indexes, failed })
    else setInternal(indexes)
    setLoadingInternal(false)
  }

  const load = useCallback(async () => {
    setLoading(true); setError(''); setProgress('Reading languages…')
    const acc = []
    try {
      // wc/v3 returns one language per call, so loop the active WPML languages
      // (the default language first, so its row wins as each group's canonical).
      let langs = []
      try { langs = (await seoLanguages()).map(l => l.code).filter(Boolean) } catch { /* fall through */ }
      if (!langs.length) langs = [...SITE_LANGS]
      langs = ['en', ...langs.filter(c => c !== 'en' && !SKIP_LANGS.has(c))]
      for (const lang of langs) {
        for (let page = 1; page <= 100; page++) {
          const { rows: r, has_more } = await wooCataloguePage(page, lang === 'en' ? undefined : lang)
          acc.push(...(r || []))
          setProgress(`${lang} · ${acc.length} products (page ${page})…`)
          if (!has_more) break
        }
      }
      setRows(acc); setFetchedAt(new Date()); setFromCache(false)
      const res = await saveWooCatalogueOverviewCache(acc)
      if (res.skipped === 'too_large') setError(`${acc.length} products — too large to cache, will refetch next visit`)
    } catch (e) {
      setError(e.message || 'Could not load the WooCommerce catalogue.')
    } finally {
      setLoading(false); setProgress('')
    }
  }, [])

  async function runProbe() {
    setProbing(true); setProbe(null)
    try { setProbe(await wooProbeI18nSeo()) }
    catch (e) { setProbe([{ label: 'error', status: null, ok: false, sample: e.message || String(e) }]) }
    finally { setProbing(false) }
  }

  const model = useMemo(() => {
    if (!rows) return null
    // Swarovski listings are SEO-only — resale brand, retired, never entering
    // the internal range. Filtered out of every tab + count unless the owner
    // unticks "Hide Swarovski".
    // Category is the authoritative signal (there's a "Swarovski" WooCommerce
    // category); the name-PREFIX catches any uncategorised resale item without
    // hitting a Crystocraft product that merely mentions Swarovski crystals
    // ("T-shirt with Swarovski Crystal Fabric" stays).
    const isSwar = (p) => (p.categories || []).some(c => /swarovski/i.test(c)) || /^swarovski\b/i.test((p.name || '').trim())
    // Count swarovski as PRODUCTS (default-language rows), not language variants.
    const swarCount = rows.filter(p => isSwar(p) && (p.lang || 'en') === 'en').length
    const base = hideSwarovski ? rows.filter(p => !isSwar(p)) : rows

    // ── group every language's own product row into one translation group ──
    // `catalogue_page` now returns lang:'all', so a translated product comes
    // back as its own row; `translations_map` = { code: postId } lets us join
    // them. WPML puts the full map on every member, so all members hash to the
    // same key.
    const groupsByKey = new Map()
    for (const p of base) {
      const ids = new Set([p.product_id])
      for (const v of Object.values(p.translations_map || {})) if (Number.isFinite(v)) ids.add(v)
      const key = [...ids].sort((a, b) => a - b).join(',')
      let g = groupsByKey.get(key)
      if (!g) { g = { key, byLang: new Map(), rows: [] }; groupsByKey.set(key, g) }
      g.rows.push(p)
      const code = p.lang || 'en'
      if (!g.byLang.has(code)) g.byLang.set(code, p)
    }
    const groupList = [...groupsByKey.values()]
    for (const g of groupList) {
      g.canonical = g.byLang.get('en') || [...g.rows].sort((a, b) => a.product_id - b.product_id)[0]
    }

    // One row per product (its default-language row) for every non-translation tab.
    const withSeo = groupList.map(g => ({
      ...g.canonical,
      _flags: seoFlags(g.canonical),
      _price: priceRange(g.canonical),
      _swar: isSwar(g.canonical),
      _group: g,
    }))

    const seen = new Set()
    for (const g of groupList) for (const c of g.byLang.keys()) seen.add(c)
    for (const p of base) for (const c of Object.keys(p.translations_map || {})) seen.add(c)
    for (const c of SKIP_LANGS) seen.delete(c)
    const langs = [...LANG_ORDER.filter(c => seen.has(c)), ...[...seen].filter(c => !LANG_ORDER.includes(c))]

    const pubGroups = groupList.filter(g => g.canonical.status === 'publish')
    const langCoverage = langs
      .filter(c => c !== 'en')
      .map(c => ({
        code: c,
        translated: pubGroups.filter(g => classifyLang(g, c, g.canonical) === 'ok').length,
        total: pubGroups.length,
      }))
    const counts = {
      total: groupList.length,
      publish: pubGroups.length,
      draft: groupList.filter(g => g.canonical.status === 'draft').length,
      other: groupList.filter(g => !['publish', 'draft'].includes(g.canonical.status)).length,
      variations: groupList.reduce((n, g) => n + (g.canonical.variations?.length || 0), 0),
      seoIssues: withSeo.filter(p => p.status === 'publish' && p._flags.length).length,
      swarHidden: hideSwarovski ? swarCount : 0,
    }
    return { withSeo, counts, langs, langCoverage }
  }, [rows, hideSwarovski])

  const SORT_VAL = {
    product: p => (p.name || '').toLowerCase(),
    sku: p => (p.sku || '').toLowerCase(),
    categories: p => (p.categories || []).join(', ').toLowerCase(),
    price: p => { const v = parseFloat(String(p._price).split('–')[0]); return Number.isFinite(v) ? v : -1 },
    sales: p => p.total_sales || 0,
    stock: p => p.stock_status || 'zzz',
    modified: p => p.date_modified || '',
  }

  const catalogueRows = useMemo(() => {
    if (!model) return []
    const q = search.trim().toUpperCase()
    const list = model.withSeo.filter(p => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      if (q && !`${p.name} ${p.sku}`.toUpperCase().includes(q)) return false
      return true
    })
    if (sort.key && SORT_VAL[sort.key]) {
      const f = SORT_VAL[sort.key], s = sort.dir === 'asc' ? 1 : -1
      list.sort((a, b) => {
        const av = f(a), bv = f(b)
        const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv))
        return (cmp || (a.product_id - b.product_id)) * s
      })
    }
    return list
  }, [model, search, statusFilter, sort])

  const toggleSort = (key) => setSort(s =>
    s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' }
      : { key, dir: (key === 'sales' || key === 'modified' || key === 'price') ? 'desc' : 'asc' })

  const seoRows = useMemo(() => {
    if (!model) return []
    const q = search.trim().toUpperCase()
    return model.withSeo
      .filter(p => (statusFilter !== 'all' ? p.status === statusFilter : true))
      .filter(p => (issuesOnly ? p._flags.length > 0 : true))
      .filter(p => (q ? `${p.name} ${p.sku}`.toUpperCase().includes(q) : true))
      .sort((a, b) => b._flags.length - a._flags.length)
  }, [model, search, statusFilter, issuesOnly])

  function exportSeo() {
    const cols = [
      { label: 'Product', value: r => r.name },
      { label: 'SKU', value: r => r.sku, text: true },
      { label: 'Status', value: r => r.status },
      { label: 'SEO title', value: r => r.seo_title },
      { label: 'Meta description', value: r => r.seo_desc },
      { label: 'Issues', value: r => r._flags.length },
      { label: 'Detail', value: r => r._flags.join('; ') },
      { label: 'URL', value: r => r.permalink || '' },
    ]
    downloadCsv('woo-catalogue-seo', cols, seoRows)
  }

  const translationLangs = useMemo(() => (model ? model.langs.filter(c => c !== 'en') : []), [model])

  const translationRows = useMemo(() => {
    if (!model) return []
    const q = search.trim().toUpperCase()
    return model.withSeo
      .filter(p => (statusFilter !== 'all' ? p.status === statusFilter : p.status === 'publish'))
      .filter(p => (q ? `${p.name} ${p.sku}`.toUpperCase().includes(q) : true))
      .map(p => {
        const state = {}
        const incomplete = []
        for (const c of translationLangs) {
          const s = classifyLang(p._group, c, p)
          state[c] = s
          if (s === 'missing' || s === 'draft' || s === 'stub') incomplete.push(c)
        }
        return { ...p, _langState: state, _incomplete: incomplete }
      })
      .filter(p => (issuesOnly ? p._incomplete.length > 0 : true))
      .sort((a, b) => b._incomplete.length - a._incomplete.length)
  }, [model, translationLangs, search, statusFilter, issuesOnly])

  function exportTranslations() {
    if (!model) return
    const cols = [
      { label: 'Product', value: r => r.name },
      { label: 'SKU', value: r => r.sku, text: true },
      { label: 'Status', value: r => r.status },
      ...translationLangs.map(c => ({ label: langLabel(c), value: r => r._langState[c] })),
      { label: 'Incomplete', value: r => r._incomplete.map(langLabel).join(' ') },
      { label: 'URL', value: r => r.permalink || '' },
    ]
    downloadCsv('woo-catalogue-translations', cols, translationRows)
  }

  // ── catalogue match: which Woo products are in our internal catalogues ────
  const matchModel = useMemo(() => {
    if (!model || !internal) return null
    const rows = model.withSeo.map(p => {
      const cands = stems(p.sku)
      const hit = (m) => { for (const s of cands) if (m.has(s)) return { key: s, ...m.get(s) }; return null }
      const hits = []
      const fh = hit(internal.figurine); if (fh) hits.push({ src: 'figurine', ...fh })
      const ch = hit(internal.corp); if (ch) hits.push({ src: 'corp', ...ch })
      const bh = hit(internal.b2c); if (bh) hits.push({ src: 'b2c', ...bh })
      return { ...p, _stem: cands[0] || '', _hits: hits }
    })
    const used = new Set(rows.flatMap(r => r._hits.map(h => h.key)))
    const counts = {
      figurine: rows.filter(r => r._hits.some(h => h.src === 'figurine')).length,
      corp: rows.filter(r => r._hits.some(h => h.src === 'corp')).length,
      b2c: rows.filter(r => r._hits.some(h => h.src === 'b2c')).length,
      unmatched: rows.filter(r => r._hits.length === 0).length,
      internalOnly: [...internal.figurine.keys(), ...internal.corp.keys(), ...internal.b2c.keys()]
        .filter((s, i, a) => a.indexOf(s) === i && !used.has(s)).length,
    }
    return { rows, counts }
  }, [model, internal])

  const matchRows = useMemo(() => {
    if (!matchModel) return []
    const q = search.trim().toUpperCase()
    return matchModel.rows
      .filter(p => (statusFilter !== 'all' ? p.status === statusFilter : true))
      .filter(p => (issuesOnly ? p._hits.length === 0 : true))
      .filter(p => (q ? `${p.name} ${p.sku}`.toUpperCase().includes(q) : true))
      .sort((a, b) => a._hits.length - b._hits.length || (a.sku || '').localeCompare(b.sku || ''))
  }, [matchModel, search, statusFilter, issuesOnly])

  function exportMatch() {
    downloadCsv('woo-catalogue-match', [
      { label: 'Product', value: r => r.name },
      { label: 'Woo SKU', value: r => r.sku, text: true },
      { label: 'Stem', value: r => r._stem, text: true },
      { label: 'In catalogue', value: r => r._hits.map(h => h.src).join(', ') || 'NOT FOUND' },
      { label: 'Internal name', value: r => r._hits.map(h => h.name).join(' / ') },
      { label: 'Status', value: r => r.status },
      { label: 'URL', value: r => r.permalink || '' },
    ], matchRows)
  }

  const Tab = ({ id, label }) => (
    <button onClick={() => {
      setTab(id)
      if (id === 'match' && !matchFailure) loadInternal()
    }}
      className={`text-sm px-3 py-1.5 rounded-none border-b-2 ${tab === id ? 'border-brand-600 text-ink' : 'border-transparent text-ink-60 hover:text-ink-80'}`}>
      {label}
    </button>
  )

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6">
      <h1 className="text-xl mb-1 inline-flex items-center gap-2">
        <ShoppingCart size={20} className="text-brand-500" /> WooCommerce Catalogue
      </h1>
      <p className="text-sm text-ink-60 mb-4">
        Everything you're selling online — active, draft and private — matched against your internal
        catalogue, with a Yoast SEO checklist and WPML translation coverage. Read-only, cached so it
        loads without waiting on WordPress admin.
      </p>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        <button onClick={load} disabled={loading}
          className="btn-primary text-sm inline-flex items-center gap-1.5 disabled:opacity-50">
          <RefreshCcw size={14} className={loading ? 'animate-spin' : ''} />
          {rows ? 'Refresh from WooCommerce' : 'Load catalogue'}
        </button>
        {fetchedAt && !loading && (
          <span className="text-xs text-ink-60">{fromCache ? 'Saved snapshot' : 'Fetched'} · {fmtWhen(fetchedAt)}</span>
        )}
        {progress && <span className="text-xs text-ink-60">{progress}</span>}
      </div>

      {loading && <LoadingBar />}
      {error && (
        <div className="card p-3 mb-4 text-sm text-amber-700 bg-amber-50 inline-flex items-center gap-2">
          <AlertTriangle size={15} /> {error}
        </div>
      )}

      {!rows && !loading && (
        <div className="card p-6 text-sm text-ink-60">Load the catalogue to begin.</div>
      )}

      {model && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
            <Stat label="Products" value={model.counts.total} />
            <Stat label="Published" value={model.counts.publish} tone="green" />
            <Stat label="Draft" value={model.counts.draft} />
            <Stat label="Other" value={model.counts.other} />
            <Stat label="SEO issues" value={model.counts.seoIssues} tone={model.counts.seoIssues ? 'amber' : undefined} />
          </div>

          <div className="flex items-center gap-1 border-b border-warm-grey mb-3">
            <Tab id="catalogue" label="Catalogue" />
            <Tab id="match" label={`In catalogue${matchModel?.counts.unmatched ? ` (${matchModel.counts.unmatched} not)` : ''}`} />
            <Tab id="seo" label={`SEO checklist${model.counts.seoIssues ? ` (${model.counts.seoIssues})` : ''}`} />
            <Tab id="translations" label="Translations" />
            <Tab id="diagnostics" label="Diagnostics" />
          </div>

          {tab !== 'diagnostics' && (
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <input className="input text-sm w-full max-w-xs" placeholder="Search name or SKU…"
                value={search} onChange={e => setSearch(e.target.value)} />
              <select className="input text-sm w-auto" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="all">All statuses</option>
                <option value="publish">Published</option>
                <option value="draft">Draft</option>
                <option value="pending">Pending</option>
                <option value="private">Private</option>
              </select>
              <label className="text-xs text-ink-60 inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={hideSwarovski} onChange={e => setHideSwarovski(e.target.checked)}
                  className="w-3.5 h-3.5 rounded-sm border-warm-grey text-brand-600" />
                Hide Swarovski{model.counts.swarHidden ? ` (${model.counts.swarHidden})` : ''}
              </label>
              {(tab === 'seo' || tab === 'translations' || tab === 'match') && (
                <>
                  <label className="text-xs text-ink-60 inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={issuesOnly} onChange={e => setIssuesOnly(e.target.checked)}
                      className="w-3.5 h-3.5 rounded-sm border-warm-grey text-brand-600" />
                    {tab === 'seo' ? 'Issues only' : tab === 'translations' ? 'Missing only' : 'Not in catalogue only'}
                  </label>
                  <button disabled={tab === 'match' && !matchModel}
                    onClick={tab === 'seo' ? exportSeo : tab === 'translations' ? exportTranslations : exportMatch}
                    className="text-xs text-brand-600 hover:text-brand-800 inline-flex items-center gap-1 disabled:opacity-50">
                    <Download size={13} /> CSV
                  </button>
                </>
              )}
            </div>
          )}

          {tab === 'catalogue' && (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-2xs uppercase tracking-wide text-ink-60 border-b border-ivory-dark">
                      <Sh k="product" label="Product" sort={sort} onSort={toggleSort} />
                      <Sh k="sku" label="SKU" sort={sort} onSort={toggleSort} />
                      <th className="px-3 py-2 text-left">Status</th>
                      <Sh k="categories" label="Categories" sort={sort} onSort={toggleSort} />
                      <Sh k="price" label="Price" align="right" sort={sort} onSort={toggleSort} />
                      <Sh k="sales" label="Sales" align="right" sort={sort} onSort={toggleSort} />
                      <Sh k="stock" label="Stock" sort={sort} onSort={toggleSort} />
                      <Sh k="modified" label="Modified" align="right" sort={sort} onSort={toggleSort} />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-warm-grey">
                    {catalogueRows.map(p => (
                      <Fragment key={p.product_id}>
                        <tr className="hover:bg-ivory/40">
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-1.5 w-[300px] max-w-[300px]">
                              <button onClick={() => setExpanded(expanded === p.product_id ? null : p.product_id)}
                                className="min-w-0 flex items-center gap-1 text-left text-ink hover:text-brand-600">
                                {p.variations?.length > 0
                                  ? <ChevronRight size={13} className={`shrink-0 transition-transform ${expanded === p.product_id ? 'rotate-90' : ''}`} />
                                  : <span className="w-[13px] shrink-0" />}
                                <span className="truncate">{p.name}</span>
                              </button>
                              {p.permalink && (
                                <a href={p.permalink} target="_blank" rel="noreferrer" className="shrink-0 text-ink-60 hover:text-brand-600">
                                  <ExternalLink size={11} />
                                </a>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2 font-mono text-2xs text-ink-60 truncate max-w-[110px]" title={p.sku || ''}>{p.sku || '—'}</td>
                          <td className="px-3 py-2">
                            <span className={`text-2xs px-1.5 py-0.5 rounded-full ${STATUS_BADGE[p.status] || 'bg-ivory text-ink-70'}`}>{p.status}</span>
                            {p.catalog_visibility && p.catalog_visibility !== 'visible' && (
                              <span className="text-2xs text-ink-60 ml-1">{p.catalog_visibility}</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-xs text-ink-60 truncate max-w-[160px]">{p.categories?.join(', ') || <span className="text-amber-600">none</span>}</td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-ink-80">{p._price || '—'}</td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-ink-60">{p.total_sales || '—'}</td>
                          <td className="px-3 py-2 text-xs text-ink-60">{p.stock_status || '—'}{p.stock_quantity != null ? ` (${p.stock_quantity})` : ''}</td>
                          <td className="px-3 py-2 text-right text-xs text-ink-60">{fmtDate(p.date_modified)}</td>
                        </tr>
                        {expanded === p.product_id && (p.variations || []).map(v => (
                          <tr key={`${p.product_id}:${v.variation_id}`} className="bg-ivory/40 text-xs">
                            <td className="px-3 py-1.5 pl-8 text-ink-60">{v.attributes?.map(a => a.option).filter(Boolean).join(' / ') || '(variation)'}</td>
                            <td className="px-3 py-1.5 font-mono text-ink-60">{v.sku || '—'}</td>
                            <td className="px-3 py-1.5" />
                            <td className="px-3 py-1.5" />
                            <td className="px-3 py-1.5 text-right font-mono tabular-nums text-ink-60">{v.price ?? '—'}</td>
                            <td className="px-3 py-1.5" />
                            <td className="px-3 py-1.5 text-ink-60">{v.stock_status || '—'}{v.stock_quantity != null ? ` (${v.stock_quantity})` : ''}</td>
                            <td className="px-3 py-1.5" />
                          </tr>
                        ))}
                      </Fragment>
                    ))}
                    {catalogueRows.length === 0 && (
                      <tr><td colSpan={8} className="px-3 py-4 text-center text-xs text-ink-60">No products match.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'match' && (
            matchFailure ? (
              <div role="alert" className="card p-4 text-sm text-amber-700 bg-amber-50 flex items-center gap-3 flex-wrap">
                <span>Could not load {matchFailure.failed.join(', ')}. Matching and CSV export need all three catalogues.</span>
                <button type="button" className="btn-secondary text-xs" onClick={loadInternal}>Retry</button>
              </div>
            ) : loadingInternal || !matchModel ? (
              <div className="card p-6 text-sm text-ink-60">{loadingInternal ? 'Loading the internal catalogues…' : 'Preparing…'}</div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
                  <Stat label="In Crystocraft Range" value={matchModel.counts.figurine} tone="green" />
                  <Stat label="In corp gifts" value={matchModel.counts.corp} tone="green" />
                  <Stat label="In finished goods" value={matchModel.counts.b2c} />
                  <Stat label="Not in any catalogue" value={matchModel.counts.unmatched} tone={matchModel.counts.unmatched ? 'amber' : undefined} />
                  <Stat label="Catalogue, not on Woo" value={matchModel.counts.internalOnly} />
                </div>
                <p className="text-2xs text-ink-60 mb-2">Matched on the design stem (leading letters + digits of the SKU, suffix ignored) against figurine <code className="font-mono">range_products</code>, corp <code className="font-mono">products</code>, and <code className="font-mono">b2c_stock</code>.</p>
                <div className="card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-2xs uppercase tracking-wide text-ink-60 border-b border-ivory-dark">
                          <th className="px-3 py-2 text-left">Woo product</th>
                          <th className="px-3 py-2 text-left">SKU</th>
                          <th className="px-3 py-2 text-left">Stem</th>
                          <th className="px-3 py-2 text-left">In catalogue</th>
                          <th className="px-3 py-2 text-left">Matched to</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-warm-grey">
                        {matchRows.map(p => (
                          <tr key={p.product_id} className={p._hits.length ? 'hover:bg-ivory/40' : 'bg-amber-50/40'}>
                            <td className="px-3 py-2 max-w-[260px]">
                              <span className="text-ink truncate inline-block max-w-full align-middle">{p.name}</span>
                              {p.permalink && <a href={p.permalink} target="_blank" rel="noreferrer" className="ml-1 text-platinum hover:text-brand-600 inline-block align-middle"><ExternalLink size={11} /></a>}
                            </td>
                            <td className="px-3 py-2 font-mono text-2xs text-ink-60 truncate max-w-[110px]" title={p.sku}>{p.sku || '—'}</td>
                            <td className="px-3 py-2 font-mono text-2xs text-ink-60">{p._stem || '—'}</td>
                            <td className="px-3 py-2">
                              {p._hits.length
                                ? p._hits.map(h => <span key={h.src} className="text-2xs px-1.5 py-0.5 rounded-full bg-green-50 text-green-700 mr-1">{h.src}</span>)
                                : <span className="text-2xs px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700">not found</span>}
                            </td>
                            <td className="px-3 py-2 text-xs text-ink-60 truncate max-w-[240px]">{p._hits.map(h => h.name).join(' / ') || '—'}</td>
                          </tr>
                        ))}
                        {matchRows.length === 0 && (
                          <tr><td colSpan={5} className="px-3 py-4 text-center text-xs text-ink-60">Nothing matches.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )
          )}

          {tab === 'seo' && (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-2xs uppercase tracking-wide text-ink-60 border-b border-ivory-dark">
                      <th className="px-3 py-2 text-left">Product</th>
                      <th className="px-3 py-2 text-left">Yoast title / meta description</th>
                      <th className="px-3 py-2 text-right">Issues</th>
                      <th className="px-3 py-2 text-left">What to fix</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-warm-grey">
                    {seoRows.map(p => (
                      <tr key={p.product_id} className={p._flags.length >= 3 ? 'bg-amber-50/40' : 'hover:bg-ivory/40'}>
                        <td className="px-3 py-2 max-w-[220px]">
                          <span className="text-ink truncate inline-block max-w-full align-middle">{p.name}</span>
                          {p.permalink && (
                            <a href={p.permalink} target="_blank" rel="noreferrer" className="ml-1 text-ink-60 hover:text-brand-600 inline-block align-middle">
                              <ExternalLink size={11} />
                            </a>
                          )}
                          <span className={`ml-1 text-2xs px-1.5 py-0.5 rounded-full ${STATUS_BADGE[p.status] || 'bg-ivory text-ink-70'}`}>{p.status}</span>
                        </td>
                        <td className="px-3 py-2 max-w-[360px]">
                          <p className="text-xs text-ink-70 truncate">{p.seo_title || <span className="text-ink-60">— no title —</span>} <span className="text-ink-60">{p.seo_title ? `(${p.seo_title.length})` : ''}</span></p>
                          <p className="text-2xs text-ink-60 truncate">
                            {p.seo_desc_set
                              ? <>{p.seo_desc} <span className="text-ink-60">({(p.seo_desc || '').length})</span></>
                              : <span className="text-amber-600">meta description not written{p.seo_desc ? ' (Yoast auto)' : ''}</span>}
                          </p>
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold text-amber-700">{p._flags.length || '—'}</td>
                        <td className="px-3 py-2">
                          <div className="flex flex-wrap gap-1">
                            {p._flags.map((fl, i) => (
                              <span key={i} className="text-2xs px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700">{fl}</span>
                            ))}
                            {!p._flags.length && <span className="text-2xs text-green-700">Looks good</span>}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {seoRows.length === 0 && (
                      <tr><td colSpan={4} className="px-3 py-4 text-center text-xs text-ink-60">Nothing flagged.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'translations' && (
            <>
              <div className="flex flex-wrap gap-2 mb-3">
                {model.langCoverage.map(l => (
                  <div key={l.code} className="card px-3 py-2">
                    <div className="text-sm font-semibold tabular-nums">
                      {l.translated}<span className="text-ink-60 font-normal">/{l.total}</span>
                    </div>
                    <div className="text-2xs uppercase tracking-wide text-ink-60">{langLabel(l.code)} done</div>
                  </div>
                ))}
              </div>
              <p className="text-2xs text-ink-60 mb-2">
                Against published English products. <span className="text-green-600">✓</span> translated ·
                <span className="text-amber-600 font-semibold"> D</span> draft ·
                <span className="text-amber-600 font-semibold"> S</span> stub (published but a byte-for-byte copy of English) ·
                <span className="text-platinum"> ·</span> no page
              </p>
              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-2xs uppercase tracking-wide text-ink-60 border-b border-ivory-dark">
                        <th className="px-3 py-2 text-left">Product</th>
                        <th className="px-3 py-2 text-left">Status</th>
                        {translationLangs.map(c => <th key={c} className="px-2 py-2 text-center">{langLabel(c)}</th>)}
                        <th className="px-3 py-2 text-right">Incomplete</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-warm-grey">
                      {translationRows.map(p => (
                        <tr key={p.product_id} className={p._incomplete.length >= 3 ? 'bg-amber-50/40' : 'hover:bg-ivory/40'}>
                          <td className="px-3 py-2 max-w-[280px]">
                            <span className="text-ink truncate inline-block max-w-full align-middle">{p.name}</span>
                            {p.permalink && (
                              <a href={p.permalink} target="_blank" rel="noreferrer" className="ml-1 text-ink-60 hover:text-brand-600 inline-block align-middle">
                                <ExternalLink size={11} />
                              </a>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <span className={`text-2xs px-1.5 py-0.5 rounded-full ${STATUS_BADGE[p.status] || 'bg-ivory text-ink-70'}`}>{p.status}</span>
                          </td>
                          {translationLangs.map(c => {
                            const g = LANG_GLYPH[p._langState[c]] || LANG_GLYPH.missing
                            return (
                              <td key={c} className="px-2 py-2 text-center">
                                <span className={g.cls} title={g.title}>{g.t}</span>
                              </td>
                            )
                          })}
                          <td className="px-3 py-2 text-right text-xs">
                            {p._incomplete.length
                              ? <span className="text-amber-700">{p._incomplete.map(langLabel).join(' ')}</span>
                              : <span className="text-green-700">complete</span>}
                          </td>
                        </tr>
                      ))}
                      {translationRows.length === 0 && (
                        <tr><td colSpan={translationLangs.length + 3} className="px-3 py-4 text-center text-xs text-ink-60">Nothing to show.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {tab === 'diagnostics' && (
            <div className="card p-4">
              <p className="text-sm text-ink-70 mb-1">Translation & SEO capability probe</p>
              <p className="text-xs text-ink-60 mb-3">
                Checks whether the WordPress site exposes translation status (WPML / Polylang) and SEO meta
                (Yoast / RankMath) over REST. Nothing is changed — this only reports what each endpoint returns.
              </p>
              <button onClick={runProbe} disabled={probing}
                className="btn-secondary text-sm inline-flex items-center gap-1.5 disabled:opacity-50">
                <RefreshCcw size={13} className={probing ? 'animate-spin' : ''} /> Run probe
              </button>
              {probe && (
                <div className="mt-4 space-y-3">
                  {probe.map((r, i) => (
                    <div key={i} className="border border-warm-grey">
                      <div className="px-3 py-1.5 bg-ivory text-xs flex items-center justify-between">
                        <span className="text-ink-80">{r.label}</span>
                        <span className={r.ok ? 'text-green-700' : 'text-red-600'}>{r.status ?? 'error'}</span>
                      </div>
                      <pre className="px-3 py-2 text-2xs text-ink-60 overflow-x-auto whitespace-pre-wrap break-all">{r.sample}</pre>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Sh({ k, label, align = 'left', sort, onSort }) {
  const active = sort.key === k
  return (
    <th className={`px-3 py-2 cursor-pointer select-none ${align === 'right' ? 'text-right' : 'text-left'}`} onClick={() => onSort(k)}>
      <span className={`inline-flex items-center gap-1 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        {label}
        {active && (sort.dir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />)}
      </span>
    </th>
  )
}

function Stat({ label, value, tone }) {
  const toneCls = tone === 'green' ? 'text-green-700' : tone === 'amber' ? 'text-amber-600' : 'text-ink'
  return (
    <div className="card p-3">
      <div className={`text-lg font-semibold tabular-nums ${toneCls}`}>{Number(value).toLocaleString()}</div>
      <div className="text-2xs uppercase tracking-wide text-ink-60">{label}</div>
    </div>
  )
}
