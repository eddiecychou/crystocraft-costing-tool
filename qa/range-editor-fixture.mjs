import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { build } from 'esbuild'

// Bundle the real Range form with loopback Firestore and isolated unrelated panels.
export async function rangeEditor(scratch, { baseline, withRecipes = false } = {}) {
  const entry = join(scratch, 'editor.mjs')
  const mocks = {
    '../firebase': 'export const {db} = globalThis.__rangeQA, auth = {}, storage = {}',
    'firebase/firestore': 'export * from "real-firestore"; export const {getDoc,getDocs} = globalThis.__rangeQA',
    'react-router-dom': 'export const useParams=()=>globalThis.__rangeQA.params,useSearchParams=()=>[globalThis.__rangeQA.search],useNavigate=()=>path=>globalThis.__rangeQA.navigate(path),Link=()=>null',
    '../access': 'export const useCan=()=>()=>true',
    '../criticalComponents': 'export const useComponents=()=>({components:[]}),resolveRef=()=>null,productAvailability=()=>({})',
    './firebase': 'export const {db} = globalThis.__rangeQA',
    '../useRecipeCrystals': 'export const useRecipeCrystals=()=>({items:[],loading:false})',
    '../crystals': 'export const useCrystals=()=>({items:[],loading:false})',
    '../crystalColors': 'export const useCrystalColors=()=>({colors:[]}),colorMap=()=>({}),ensureColors=()=>{}',
    '../useProductDefaults': 'export const useProductDefaults=()=>({})',
    '../colourPreviewApi': 'export const useColourPreviews=()=>[],generateColourPreview=0,setReviewStatus=0,deletePreview=0,uploadColourPreview=0,pickGalleryColourPreview=0,markUsable=0,promoteColourImage=0',
  }
  if (withRecipes) {
    delete mocks['../useRecipeCrystals']
    delete mocks['../crystals']
    mocks['firebase/firestore'] += '; export const {onSnapshot} = globalThis.__rangeQA'
  }
  await build({
    stdin: { contents: await readFile(baseline || 'src/pages/RangeForm.jsx', 'utf8'), resolveDir: resolve('src/pages'), loader: 'jsx' },
    outfile: entry, format: 'esm', bundle: true, platform: 'node', packages: 'external', jsx: 'automatic',
    plugins: [{ name: 'range-editor-fixture', setup(b) {
      b.onResolve({ filter: /^real-firestore$/ }, () => ({ path: 'firebase/firestore', external: true }))
      b.onResolve({ filter: /.*/ }, a => {
        if (withRecipes && a.path === '../components/CrystalBomEditor') return
        if (a.path in mocks || a.path.startsWith('../components/')) return { path: a.path, namespace: 'stub' }
      })
      b.onLoad({ filter: /.*/, namespace: 'stub' }, a => ({ contents: mocks[a.path] || 'export default ()=>null' }))
    } }],
  })
  return (await import(entry)).default
}
