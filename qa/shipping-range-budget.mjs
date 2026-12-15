// Optional real SDK measurement is hard-wired to a local demo emulator.
export async function rangeBudget() {
  const rows = Array.from({ length: 300 }, (_, i) => ({
    id: 'demo-' + i, design_code: 'D' + String(i).padStart(4, '0'), format_code: '001', description: 'Demo ' + i,
  }))
  let fetch = async () => rows
  let close = async () => {}
  if (process.env.SHIP_RANGE_EMULATOR === '1') {
    const { initializeApp, deleteApp } = await import('firebase/app')
    const fs = await import('firebase/firestore')
    const app = initializeApp({ projectId: 'demo-ship-range' }, 'budget')
    close = () => deleteApp(app)
    const db = fs.getFirestore(app)
    fs.connectFirestoreEmulator(db, '127.0.0.1', 18769)
    const collection = fs.collection(db, 'range_products')
    const batch = fs.writeBatch(db)
    for (const row of rows) batch.set(fs.doc(collection, row.id), row)
    await batch.commit()
    fetch = async () => (await fs.getDocs(collection)).docs.map(d => d.data())
  }
  const counts = []
  let pending
  return { close, counts, settle: () => pending, read: () => pending = fetch().then(products => {
    counts.push(products.length)
    return products
  }) }
}
