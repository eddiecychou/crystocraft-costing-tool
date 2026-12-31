import { PRODUCT_FORM_DEFAULTS, productFormFields, productFormPatch } from '../productFormFields'
import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { useRole } from '../access'
import { availableGiftGroups } from '../domain/giftCategories'
import { displayCategory } from '../domain/corporateDisplay'
import { loadCategoryCard, loadGiftChoices, newGiftChoice, saveGiftProduct } from '../corporateCategorySave'
import { db } from '../firebase'
import { PRODUCT_STATUSES, normVideos, normBlogLinks } from '../constants'
import { CUSTOMIZER_OPTIONS } from '../customizerEngines'
import MarketingCopyEditor from '../components/MarketingCopyEditor'
import VideoUrlsEditor from '../components/VideoUrlsEditor'
import BlogLinksEditor from '../components/BlogLinksEditor'

export default function ProductForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [form, setForm] = useState(PRODUCT_FORM_DEFAULTS)
  const [baseline, setBaseline] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading]   = useState(false)
  const [saveError, setSaveError] = useState('')
  const [fetching, setFetching] = useState(true)
  const [card,setCard] = useState(null)
  const [custom,setCustom] = useState([])
  const [selection,select] = useState('')
  const [newName,setNewName] = useState('')
  const admin = useRole()==='admin'
  const original = card && displayCategory(card)
  const choices = availableGiftGroups(custom).filter(g=>g.id!=='other' || original?.id==='other')
  const adding = admin && selection==='new'

  useEffect(() => {
    let alive = true
    setBaseline(null); setLoadError(''); setSaveError(''); setFetching(true)
    setForm(PRODUCT_FORM_DEFAULTS); setCard(null); select(''); setNewName('')
    async function load() {
      const [custom, snap] = await Promise.all([
        loadGiftChoices(db), isEdit ? getDoc(doc(db,'products',id)) : null,
      ])
      if (!alive) return
      if (isEdit && !snap.exists()) { setLoadError('Product not found.'); return }
      const card = isEdit ? await loadCategoryCard(db,id,snap.data()) : null
      if (!alive) return
      if (card) {
        const fields = productFormFields(snap.data())
        setForm(fields); setBaseline(fields); setCard(card)
        select(displayCategory(card).id)
      }
      setCustom(custom)
    }
    load().catch(()=>{ if (alive) setLoadError('Product or categories could not load. Refresh to try again.') })
      .finally(()=>{ if (alive) setFetching(false) })
    return () => { alive = false }
  }, [id, isEdit])

  function set(field) {
    return e => setForm(f => ({ ...f, [field]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (loading || fetching || loadError || (isEdit && !baseline)) return   // guard a double-click/double-Enter from firing two writes
    setLoading(true)
    setSaveError('')
    try {
      const videos = normVideos(form.videos)
      const blog_links = normBlogLinks(form.blog_links)
      const payload = { ...productFormFields(form), videos, video_url: videos[0] || '', blog_links }
      const choice = adding ? newGiftChoice(newName,choices) : choices.find(g=>g.id===selection)
      if (!choice) throw Error('Select a category before saving.')
      const saved = await saveGiftProduct(db,{id,card,baseline,payload,choice,register:adding})
      navigate('/products/'+saved)
    } catch (err) {
      // Previously uncaught: a failed write (permission-denied, offline,
      // malformed video URL from normVideos) reset the button to "Save
      // Changes" with nothing on screen to explain why — reported as
      // "the save button doesn't work, no response" (2026-09-11).
      console.error('ProductForm save failed:', err)
      setSaveError(err?.message || 'Could not save — please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (loadError) return <p role="alert" className="p-6 text-red-600">{loadError}</p>
  if (fetching) return <div className="p-6 text-ink-60">Loading…</div>

  return (
    <div className="p-4 md:p-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl text-ink">{isEdit ? 'Edit Product' : 'New Product'}</h1>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        <div className="grid sm:grid-cols-[1fr_auto] gap-4">
          <div>
            <label className="label">Product Name *</label>
            <input className="input" value={form.name} onChange={set('name')} required placeholder="e.g. Crystal Tumbler Set" />
          </div>
          <div>
            <label className="label">Item code</label>
            <input className="input font-mono w-40" value={form.product_code || ''} onChange={set('product_code')}
                   placeholder="e.g. A0231" />
          </div>
        </div>
        <p className="text-2xs text-ink-60 -mt-3">Used to match this product to its WooCommerce listing and the ERP. Leave blank if there isn't one.</p>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="min-w-0">
            <label className="label" htmlFor="gift-category">Category *</label>
            <select id="gift-category" className="input" value={selection} required
              onChange={e=>{select(e.target.value);setSaveError('')}}>
              <option value="">Select…</option>
              {choices.map(g=><option key={g.id} value={g.id}>{g.label}</option>)}
              {admin && <option value="new">+ Add category…</option>}
            </select>
            {adding && <label className="block mt-2">
              <span className="label">New category name</span>
              <input className="input" value={newName} onChange={e=>setNewName(e.target.value)} maxLength={48} required/>
            </label>}
            <p className="text-xs text-ink-60 mt-1">
              {card?.rows.length>1 && <strong>Applies to all {card.rows.length} versions on this card. </strong>}
              {adding ? 'Saved with the product. Appears in Display order and the portal once a product is visible.' :
                'Shared with Display order and the customer portal.'}
            </p>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={set('status')}>
              {PRODUCT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 cursor-pointer select-none w-fit">
          <input type="checkbox" className="w-4 h-4 accent-emerald-600" checked={!!form.is_new}
                 onChange={e => setForm(f => ({ ...f, is_new: e.target.checked }))} />
          <span className="text-sm text-ink-80">New arrival <span className="text-ink-60 font-normal">— shows a green “New” badge in the shop and floats this product to the top. Untick when it's no longer new.</span></span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer select-none w-fit">
          <input type="checkbox" className="w-4 h-4 accent-emerald-600" checked={form.active !== false}
                 onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} />
          <span className="text-sm text-ink-80">Visible in catalogue <span className="text-ink-60 font-normal">— untick to hide this product from catalogues and the shop without deleting it.</span></span>
        </label>

        <div>
          <label className="label">Customiser</label>
          <select className="input max-w-sm" value={form.customizer_type || ''} onChange={set('customizer_type')}>
            {CUSTOMIZER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <p className="text-2xs text-ink-60 mt-1">
            Lets customers preview this product with their own logo. Pick the customization engine that fits this product.
          </p>
        </div>

        <div>
          <label className="label">Spec Description</label>
          <textarea className="input" rows={3} value={form.description} onChange={set('description')} placeholder="Materials, dimensions, technical specs — used in quotes…" />
        </div>

        <MarketingCopyEditor product={{...form,category:adding ? newName : choices.find(g=>g.id===selection)?.label}} value={form.marketing_description || ''}
          onChange={text => setForm(f => ({ ...f, marketing_description: text }))} />

        <div>
          <label className="label">Internal Remarks</label>
          <textarea className="input" rows={2} value={form.assembly_notes} onChange={set('assembly_notes')} placeholder="Supplier details, production notes, and points to confirm…" />
        </div>

        <VideoUrlsEditor videos={form.videos} onChange={v => setForm(f => ({ ...f, videos: v }))} />

        <BlogLinksEditor links={form.blog_links} onChange={v => setForm(f => ({ ...f, blog_links: v }))} />

        {saveError && <p role="alert" className="text-sm text-red-600">{saveError}</p>}
        <div className="flex gap-3 pt-2">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Product'}
          </button>
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </div>
  )
}
