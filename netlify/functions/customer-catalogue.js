import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { initAdminApp } from './lib/firebaseAdmin.js'
import { privateJson, customerDependencies } from './lib/customerAccess.js'
import { createCustomerCatalogueHandler, hasCorporateBrandedImages, loadCorporateBrandedImages, loadCorporateCatalogue, loadFeaturedProducts } from './lib/customerCatalogue.js'
import { withCustomLayouts } from '../../src/domain/giftCategories.js'
import { loadCustomerRange } from './lib/customerRange.js'
export default async req => {
  try {
    initAdminApp()
    const db = getFirestore()
    return await createCustomerCatalogueHandler({ ...customerDependencies(db, getAuth()),
      load: (id, uid, priced, options) => loadCorporateCatalogue(db, id, uid, priced, options),
      loadDisplay: async () => {
        const ref = db.doc('catalogue_display/corporate')
        const display = (await ref.get()).data()
        if (!display?.custom_layouts) return display
        return withCustomLayouts(display, (await ref.collection('custom').get()).docs)
      },
      loadBrandedImages: id => loadCorporateBrandedImages(db, id),
      loadFeaturedProducts: (corporate, rangeIds, profile) => loadFeaturedProducts(db, corporate, rangeIds, profile),
      hasBrandedImages: id => hasCorporateBrandedImages(db, id),
      loadRange: (id, profile) => loadCustomerRange(db, id, profile),
      loadFeatured: async () => (await db.doc('settings/front_page').get()).data(),
    })(req)
  } catch { return privateJson({ error: 'Catalogue is temporarily unavailable.' }, 503) }
}
export const config = { path: '/api/customer-catalogue' }
