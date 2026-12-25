import LoadingBar from '../components/LoadingBar'

export function CatalogueStatus({ title, error, retry }) {
  return (
    <div>
      <p className="eyebrow mb-1.5">Catalogue</p>
      <h1 className="mb-5">{title}</h1>
      {error ? (
        <div role="alert" className="card p-5 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm">We couldn’t load the catalogue. Please try again.</p>
          <button type="button" className="btn-secondary min-h-11" onClick={retry}>Retry</button>
        </div>
      ) : (
        <div role="status" className="text-sm text-ink-60">
          <LoadingBar />
          Loading catalogue…
        </div>
      )}
    </div>
  )
}

export function CatalogueCategories({ categories, category, collection, onSelect }) {
  if (!categories.length && !collection) return null
  return (
    <div>
      <label className="block md:hidden">
        <span className="sr-only">Category</span>
        <select className="input w-full min-h-11" value={collection ? 'collection' : 'cat:' + category}
          onChange={e => onSelect(e.target.value.slice(4))}>
          {collection && <option value="collection" disabled>{collection.title}</option>}
          <option value="cat:">All categories</option>
          {categories.map(c => <option key={c} value={'cat:' + c}>{c}</option>)}
        </select>
      </label>
      <div className="hidden md:block">
        <p className="label mb-1.5">Category</p>
        <div className="flex flex-wrap gap-1.5">
          {['', ...categories].map(c => {
            const active = !collection && category === c
            return <button key={c} type="button" onClick={() => onSelect(c)} aria-pressed={active}
              className={active ? 'tag-active' : 'tag-clickable'}>{c || 'All categories'}</button>
          })}
        </div>
      </div>
    </div>
  )
}

export function CatalogueEmpty({ filtered, onClear }) {
  return (
    <div className="text-center py-12">
      <p role="status" className="text-sm text-ink-60">
        {filtered ? 'No matches for your search or filters.' : 'No items are available in this catalogue yet.'}
      </p>
      {filtered && <button type="button" className="btn-secondary min-h-11 mt-4" onClick={onClear}>
        Clear search and filters
      </button>}
    </div>
  )
}
