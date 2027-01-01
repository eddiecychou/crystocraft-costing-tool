import { useEffect, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { clearHomepagePreviews } from './homepagePreviewCache.js'
import { useAuthState } from './hooks/useAuthState'
import { useProfile, isAdmin, isStaffRole, isApproved } from './hooks/useProfile'
import { AccessContext, useCan, resolveModules } from './access'
import { UiLangContext, isUiLang } from './i18n'
import Layout from './components/Layout'
import LoadingBar from './components/LoadingBar'
import ErrorBoundary from './components/ErrorBoundary'
import ShopLoading from './customer/ShopLoading'
import Login from './pages/Login'
const InvitationClaim = lazy(() => import('./pages/InvitationClaim'))
const SetPassword = lazy(() => import('./pages/SetPassword'))
const Storefront = lazy(() => import('./customer/Storefront'))
const PendingScreen = lazy(() => import('./customer/PendingScreen'))
const Products = lazy(() => import('./pages/Products'))
const MarketingCopyBulk = lazy(() => import('./pages/MarketingCopyBulk'))
const CrystalComponents = lazy(() => import('./pages/CrystalComponents'))
const CrystalComponentForm = lazy(() => import('./pages/CrystalComponentForm'))
const Range = lazy(() => import('./pages/Range'))
const RangeForm = lazy(() => import('./pages/RangeForm'))
const RangeCosting = lazy(() => import('./pages/RangeCosting'))
const RangeQuoteForm = lazy(() => import('./pages/RangeQuoteForm'))
const ProductForm = lazy(() => import('./pages/ProductForm'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const ComponentForm = lazy(() => import('./pages/ComponentForm'))
const ComponentDetail = lazy(() => import('./pages/ComponentDetail'))
const SupplierQuoteForm = lazy(() => import('./pages/SupplierQuoteForm'))
const PricingTiers = lazy(() => import('./pages/PricingTiers'))
const Suppliers = lazy(() => import('./pages/Suppliers'))
const SourcingCaptures = lazy(() => import('./pages/SourcingCaptures'))
const SourcingCaptureImport = lazy(() => import('./pages/SourcingCaptureImport'))
const SupplierForm = lazy(() => import('./pages/SupplierForm'))
const SupplierDetail = lazy(() => import('./pages/SupplierDetail'))
const PurchaseOrders = lazy(() => import('./pages/PurchaseOrders'))
const PurchaseOrderForm = lazy(() => import('./pages/PurchaseOrderForm'))
const PurchaseOrderDetail = lazy(() => import('./pages/PurchaseOrderDetail'))
const PurchaseOrderPrint = lazy(() => import('./pages/PurchaseOrderPrint'))
const Quotes = lazy(() => import('./pages/Quotes'))
const QuoteForm = lazy(() => import('./pages/QuoteForm'))
const QuoteDetail = lazy(() => import('./pages/QuoteDetail'))
const Customers = lazy(() => import('./pages/Customers'))
const CustomerForm = lazy(() => import('./pages/CustomerForm'))
const TagManager = lazy(() => import('./pages/TagManager'))
const WhatsAppImport = lazy(() => import('./pages/WhatsAppImport'))
const CustomerDetail = lazy(() => import('./pages/CustomerDetail'))
const CustomerBrand = lazy(() => import('./pages/CustomerBrand'))
const MarketingContactDetail = lazy(() => import('./pages/MarketingContactDetail'))
const Settings = lazy(() => import('./pages/Settings'))
const SchemaAudit = lazy(() => import('./pages/SchemaAudit'))
const BankDetailsAudit = lazy(() => import('./pages/BankDetailsAudit'))
const BankAccounts = lazy(() => import('./pages/BankAccounts'))
const ComponentsLib = lazy(() => import('./pages/Components'))
const InventoryStatus = lazy(() => import('./pages/InventoryStatus'))
const ErpLookup = lazy(() => import('./pages/ErpLookup'))
const UcRegistry = lazy(() => import('./pages/UcRegistry'))
const SwatchLibrary = lazy(() => import('./pages/SwatchLibrary'))
const RangeComponentForm = lazy(() => import('./pages/RangeComponentForm'))
const Catalogues = lazy(() => import('./pages/Catalogues'))
const CatalogueForm = lazy(() => import('./pages/CatalogueForm'))
const CatalogueDetail = lazy(() => import('./pages/CatalogueDetail'))
const CataloguePreview = lazy(() => import('./pages/CataloguePreview'))
const BlogGenerator = lazy(() => import('./pages/BlogGenerator'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const ImportData = lazy(() => import('./pages/ImportData'))
const CatalogueBand = lazy(() => import('./pages/CatalogueBand'))
const ImportImages = lazy(() => import('./pages/ImportImages'))
const CustomerAccounts = lazy(() => import('./pages/CustomerAccounts'))
const AccountEdit = lazy(() => import('./pages/AccountEdit'))
const Enquiries = lazy(() => import('./pages/Enquiries'))
const CreditNotes = lazy(() => import('./pages/CreditNotes'))
const CreditNoteForm = lazy(() => import('./pages/CreditNoteForm'))
const CreditNotePrint = lazy(() => import('./pages/CreditNotePrint'))
const LogisticsVendorForm = lazy(() => import('./pages/LogisticsVendorForm'))
const NewShipmentEntry = lazy(() => import('./pages/NewShipmentEntry'))
const ShipmentForm = lazy(() => import('./pages/ShipmentForm'))
const Shipping = lazy(() => import('./pages/Shipping'))
const Portal = lazy(() => import('./pages/Portal'))
const Marketing = lazy(() => import('./pages/Marketing'))
const PackingListPrint = lazy(() => import('./pages/PackingListPrint'))
const ProformaInvoicePrint = lazy(() => import('./pages/ProformaInvoicePrint'))
const SalesInvoicePrint = lazy(() => import('./pages/SalesInvoicePrint'))
const SalesInvoices = lazy(() => import('./pages/SalesInvoices'))
const WooCommerceSync = lazy(() => import('./pages/WooCommerceSync'))
const WooStockReconcile = lazy(() => import('./pages/WooStockReconcile'))
const WooCatalogue = lazy(() => import('./pages/WooCatalogue'))
const SeoState = lazy(() => import('./pages/SeoState'))
const SeoReview = lazy(() => import('./pages/SeoReview'))
const SeoReconcile = lazy(() => import('./pages/SeoReconcile'))
const ProductionDashboard = lazy(() => import('./pages/ProductionDashboard'))
// Product Design (V8.16) — ported from the standalone Next.js app, mounted
// under /design/* to avoid colliding with this app's own /products,
// /customers, /suppliers, /templates routes. All gated on product_design.
const DesignHome = lazy(() => import('./pages/pd/DesignHome'))
const PdProjects = lazy(() => import('./pages/pd/Projects'))
const PdProjectDetail = lazy(() => import('./pages/pd/Projects').then(m=>({default:m.DesignProjectDetail})))
const PdProducts = lazy(() => import('./pages/pd/Products'))
const PdProductNew = lazy(() => import('./pages/pd/ProductNew'))
const PdProductDetail = lazy(() => import('./pages/pd/ProductDetail'))
const PdProductEdit = lazy(() => import('./pages/pd/ProductEdit'))
const PdTemplateNew = lazy(() => import('./pages/pd/TemplateNew'))
const PdSpecSheetNew = lazy(() => import('./pages/pd/SpecSheetNew'))
const PdTemplates = lazy(() => import('./pages/pd/Templates'))
const PdTemplateDetail = lazy(() => import('./pages/pd/TemplateDetail'))
const PdTemplateEdit = lazy(() => import('./pages/pd/TemplateEdit'))
const PdSpecSheetDetail = lazy(() => import('./pages/pd/SpecSheetDetail'))
const PdGenerations = lazy(() => import('./pages/pd/Generations'))
const PdCustomerBrand = lazy(() => import('./pages/pd/CustomerBrand'))

export default function App() {
  const { user, recordLogin } = useAuthState()
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingBar />}>
        <Routes>
          {/* A Google popup changes the UID mid-claim. Keep the invitation and its result mounted. */}
          <Route path="/invite/:id" element={<InvitationClaim recordLogin={recordLogin} />} />
          <Route path="*" element={<AppRoutes key={user?.uid} user={user} recordLogin={recordLogin} />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

function AppRoutes({ user, recordLogin }) {
  const { profile, retry } = useProfile(user)
  useEffect(() => {
    // Also record pending and suspended accounts without granting access.
    if (user && profile?.id === user.uid) recordLogin?.(profile.login_count ?? 0)
  }, [user, profile?.id, profile?.login_count, recordLogin])
  useEffect(() => {
    if (user === null || (profile && !isApproved(profile))) clearHomepagePreviews()
  }, [user, profile])
  const location = useLocation()

  // Mobile SPA zoom-stuck fix (reported live, recurring — 2026-08-21) — a
  // mobile browser (Chrome and Safari both do this) auto-zooms the WHOLE
  // page out once, the first time any page briefly renders wider than the
  // viewport. React Router's client-side navigation (pushState) never
  // triggers the browser's own "fit to viewport" recompute the way a full
  // page load does, so that zoom level then sticks across every later
  // route — including ones that never overflowed themselves. Toggling the
  // viewport meta's max-scale forces a recompute back to 1x on every route
  // change, then restores it immediately after so pinch-zoom still works
  // normally in between navigations.
  useEffect(() => {
    const viewport = document.querySelector('meta[name="viewport"]')
    if (!viewport) return
    const original = viewport.getAttribute('content') || ''
    viewport.setAttribute('content', `${original}, maximum-scale=1.0`)
    const id = requestAnimationFrame(() => viewport.setAttribute('content', original))
    return () => cancelAnimationFrame(id)
  }, [location.pathname])

  // REMOVED (2026-08-19, owner's explicit instruction after this fired a
  // SECOND time against the real admin account eddie@uart.com.hk, silently
  // flipping it to role:'customer', status:'pending'): this used to
  // "self-heal" a signed-in Auth user with no users/{uid} doc by writing a
  // fresh pending-customer doc for them, guarded by a re-confirm-against-
  // the-server delay added after the FIRST incident (2026-08-12) — that
  // guard was not sufficient; whatever transient condition made
  // useProfile's live onSnapshot briefly report "missing" for a real,
  // long-lived admin account also survived a fresh server re-read closely
  // enough to trigger a second incident. No automatic write is safe enough
  // here — a genuinely orphaned Auth account (created directly in the
  // Firebase console, or a signup that failed after the auth step but
  // before the Firestore write) gets a recovery screen. Never recreate
  // or change its access from here. See
  // PROJECT-PLAN.md for the incident record.

  const shopHome = location.pathname === '/shop' || location.pathname === '/shop/'
  if (user === undefined || (user && profile === undefined)) {
    return shopHome ? <ShopLoading /> : <LoadingBar />
  }

  const role = !user ? null
    : isAdmin(profile) ? 'admin'
    : isStaffRole(profile) ? 'staff'
    : isApproved(profile) ? 'customer'
    : 'restricted'

  const restricted = <PendingScreen profile={profile} onRetry={retry} />
  return (
    <Suspense fallback={shopHome && role === 'customer' ? <ShopLoading /> : <LoadingBar />}>
    <Routes>
      {/* SU-07A — public, unauthenticated pages, reachable regardless of
          sign-in state. Deliberately OUTSIDE the role-gated "/*" catch-all
          below, same reasoning as /login itself. */}
      <Route path="/portal/set-password" element={<SetPassword />} />
      <Route path="/login" element={
        !user ? <Login />
        : role && role !== 'customer' && role !== 'restricted' ? <Navigate to="/dashboard" replace />
        : role === 'customer' ? <Navigate to="/shop" replace />
        : restricted
      } />
      <Route path="/*" element={
        !user ? <Navigate to="/login" replace />
        : role === 'restricted' ? restricted
        : role === 'customer' ? <Storefront uid={user.uid} profile={profile} />
        : <AdminApp user={user} profile={profile} role={role} />
      } />
    </Routes>
    </Suspense>
  )
}

// Route-level access guard (V8.12 RBAC). Renders its children only if the
// signed-in role may access `module`; otherwise redirects to /dashboard —
// which resolves to a page every staff role can see (ProductionDashboard for
// production, the full Dashboard for admin). This is what stops a production
// login reaching, say, /customers by typing the URL, even though the menu
// item is hidden. It is a UI convenience, NOT a security boundary — the
// Firestore rules (Phase 2) are what actually protect the data.
function Gate({ module, children }) {
  const can = useCan()
  return can(module) ? children : <Navigate to="/dashboard" replace />
}

// /dashboard resolves per capability — a staff account with no front-office
// modules gets the supply-side ProductionDashboard (reads no sales data);
// anyone with customers/quotes/invoices gets the full Dashboard.
function DashboardRoute() {
  const can = useCan()
  return (can('customers') || can('quotes') || can('invoices'))
    ? <Dashboard /> : <ProductionDashboard />
}

function AdminApp({ user, profile, role }) {
  const uiLang = isUiLang(profile?.ui_lang) ? profile.ui_lang : 'en'
  if (typeof document !== 'undefined') document.documentElement.lang = uiLang === 'zh-Hans' ? 'zh-Hans' : 'en'
  return (
    <AccessContext.Provider value={{ role, modules: resolveModules(profile) }}>
    <UiLangContext.Provider value={uiLang}>
    <Routes>
      {/* Print routes — no Layout wrapper */}
      <Route path="/packing/:plId/print" element={<Gate module="shipping"><PackingListPrint /></Gate>} />
      <Route path="/purchase-orders/:id/print" element={<Gate module="supply"><PurchaseOrderPrint /></Gate>} />
      <Route path="/shipments/:id/pi" element={<Gate module="shipping"><ProformaInvoicePrint /></Gate>} />
      <Route path="/shipments/:id/invoice" element={<Gate module="invoices"><SalesInvoicePrint /></Gate>} />
      <Route path="/credit-notes/:id/print" element={<Gate module="credit_notes"><CreditNotePrint /></Gate>} />
      {/* All other admin routes wrapped in Layout */}
      <Route path="/*" element={
            <Layout user={user}>
              <ErrorBoundary home="/dashboard">
              {/* Inner Suspense so a lazy page chunk loads WITHOUT tearing
                  down the sidebar/header — only the content area shows the
                  bar. The outer App-level Suspense still covers Storefront
                  and the public pages. */}
              <Suspense fallback={<LoadingBar />}>
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardRoute />} />
                <Route path="/products" element={<Gate module="products"><Products /></Gate>} />
                <Route path="/products/marketing-copy-bulk" element={<Gate module="products"><MarketingCopyBulk /></Gate>} />
                <Route path="/range" element={<Gate module="figurine"><Range /></Gate>} />
                <Route path="/range/import-images" element={<Gate module="figurine"><ImportImages /></Gate>} />
                {/* Figurine costing shows component costs + BOM + markup — cost
                    data, gated on `pricing` (V8.14), not just `figurine`. */}
                <Route path="/range/:id/costing" element={<Gate module="pricing"><RangeCosting /></Gate>} />
                <Route path="/range/:id" element={<Gate module="figurine"><RangeForm /></Gate>} />
                {/* Supply side — Components, Suppliers, Inventory, POs, BOM
                    editing — all one `supply` module (V8.14). */}
                <Route path="/components" element={<Gate module="supply"><ComponentsLib /></Gate>} />
                <Route path="/inventory" element={<Gate module="supply"><InventoryStatus /></Gate>} />
                <Route path="/erp-lookup" element={<Gate module="erp"><ErpLookup /></Gate>} />
                <Route path="/uc-registry" element={<Gate module="uc"><UcRegistry /></Gate>} />
                <Route path="/crystal-components" element={<Gate module="swatch"><CrystalComponents /></Gate>} />
                <Route path="/crystal-components/:id" element={<Gate module="swatch"><CrystalComponentForm /></Gate>} />
                <Route path="/crystal-components/:productId/variants/:variantId/costing/:componentId/quotes/new" element={<Gate module="swatch"><Gate module="supply"><SupplierQuoteForm mode="range" /></Gate></Gate>} />
                <Route path="/crystal-components/:productId/variants/:variantId/costing/:componentId/quotes/:quoteId" element={<Gate module="swatch"><Gate module="supply"><SupplierQuoteForm mode="range" /></Gate></Gate>} />
                <Route path="/swatch-library" element={<Gate module="swatch"><SwatchLibrary /></Gate>} />
                <Route path="/components/critical/new" element={<Gate module="supply"><RangeComponentForm /></Gate>} />
                <Route path="/components/critical/:id/quotes/new" element={<Gate module="supply"><RangeQuoteForm /></Gate>} />
                <Route path="/components/critical/:id/quotes/:quoteId" element={<Gate module="supply"><RangeQuoteForm /></Gate>} />
                <Route path="/components/critical/:id" element={<Gate module="supply"><RangeComponentForm /></Gate>} />
                <Route path="/products/new" element={<Gate module="products"><ProductForm /></Gate>} />
                <Route path="/products/:id" element={<Gate module="products"><ProductDetail /></Gate>} />
                <Route path="/products/:id/edit" element={<Gate module="products"><ProductForm /></Gate>} />
                <Route path="/products/:id/pricing" element={<Gate module="pricing"><PricingTiers /></Gate>} />
                <Route path="/products/:productId/components/new" element={<Gate module="supply"><ComponentForm /></Gate>} />
                <Route path="/products/:productId/components/:componentId" element={<Gate module="supply"><ComponentDetail /></Gate>} />
                <Route path="/products/:productId/components/:componentId/edit" element={<Gate module="supply"><ComponentForm /></Gate>} />
                <Route path="/products/:productId/components/:componentId/quotes/new" element={<Gate module="supply"><SupplierQuoteForm /></Gate>} />
                <Route path="/products/:productId/components/:componentId/quotes/:quoteId" element={<Gate module="supply"><SupplierQuoteForm /></Gate>} />
                <Route path="/suppliers" element={<Gate module="supply"><Suppliers /></Gate>} />
                <Route path="/sourcing-captures" element={<Gate module="supply"><SourcingCaptures /></Gate>} />
                <Route path="/sourcing-captures/import" element={<Gate module="supply"><SourcingCaptureImport /></Gate>} />
                <Route path="/sourcing-captures/:id" element={<Gate module="supply"><SourcingCaptures /></Gate>} />
                <Route path="/suppliers/new" element={<Gate module="supply"><SupplierForm /></Gate>} />
                <Route path="/suppliers/:id" element={<Gate module="supply"><SupplierDetail /></Gate>} />
                <Route path="/suppliers/:id/edit" element={<Gate module="supply"><SupplierForm /></Gate>} />
                <Route path="/purchase-orders" element={<Gate module="supply"><PurchaseOrders /></Gate>} />
                <Route path="/purchase-orders/new" element={<Gate module="supply"><PurchaseOrderForm /></Gate>} />
                <Route path="/purchase-orders/:id" element={<Gate module="supply"><PurchaseOrderDetail /></Gate>} />
                <Route path="/purchase-orders/:id/edit" element={<Gate module="supply"><PurchaseOrderForm /></Gate>} />
                <Route path="/quotes" element={<Gate module="quotes"><Quotes /></Gate>} />
                <Route path="/quotes/new" element={<Gate module="quotes"><QuoteForm /></Gate>} />
                <Route path="/quotes/:id" element={<Gate module="quotes"><QuoteDetail uid={user.uid} /></Gate>} />
                <Route path="/customers" element={<Gate module="customers"><Customers /></Gate>} />
                <Route path="/customers/new" element={<Gate module="customers"><CustomerForm /></Gate>} />
                <Route path="/customers/tags" element={<Gate module="customers"><TagManager /></Gate>} />
                <Route path="/customers/whatsapp-import" element={<Gate module="customers"><WhatsAppImport /></Gate>} />
                <Route path="/customers/whatsapp-archives" element={<Navigate to="/customers/whatsapp-import" replace />} />
                <Route path="/customers/:id" element={<Gate module="customers"><CustomerDetail /></Gate>} />
                <Route path="/customers/:id/edit" element={<Gate module="customers"><CustomerForm /></Gate>} />
                <Route path="/customers/:id/brand" element={<Gate module="customers"><CustomerBrand /></Gate>} />
                <Route path="/catalogue-band" element={<Gate module="settings"><CatalogueBand /></Gate>} />
                <Route path="/marketing" element={<Gate module="marketing"><Marketing /></Gate>} />
                <Route path="/marketing-contacts/:id" element={<Gate module="marketing"><MarketingContactDetail /></Gate>} />
                <Route path="/catalogues" element={<Gate module="catalogues"><Catalogues /></Gate>} />
                <Route path="/catalogues/new" element={<Gate module="catalogues"><CatalogueForm /></Gate>} />
                <Route path="/catalogues/:id" element={<Gate module="catalogues"><CatalogueDetail /></Gate>} />
                <Route path="/catalogues/:id/edit" element={<Gate module="catalogues"><CatalogueForm /></Gate>} />
                <Route path="/catalogues/:id/preview" element={<Gate module="catalogues"><CataloguePreview /></Gate>} />
                <Route path="/blog-generator" element={<Gate module="marketing"><BlogGenerator /></Gate>} />
                <Route path="/blog-generator/:productId" element={<Gate module="marketing"><BlogGenerator /></Gate>} />
                <Route path="/settings" element={<Gate module="settings"><Settings /></Gate>} />
                <Route path="/schema-audit" element={<Gate module="settings"><SchemaAudit /></Gate>} />
                {/* One-off: find bank details pasted into free-text fields.
                    Remove once bank_accounts is the single source. */}
                <Route path="/bank-audit" element={<Gate module="settings"><BankDetailsAudit /></Gate>} />
                <Route path="/bank-accounts" element={<Gate module="settings"><BankAccounts /></Gate>} />
                <Route path="/shipping" element={<Gate module="shipping"><Shipping uid={user.uid} /></Gate>} />
                <Route path="/sales-invoices" element={<Gate module="invoices"><SalesInvoices uid={user.uid} /></Gate>} />
                <Route path="/credit-notes" element={<Gate module="credit_notes"><CreditNotes /></Gate>} />
                <Route path="/woo-sync" element={<Gate module="woo"><WooCommerceSync /></Gate>} />
                <Route path="/woo-stock" element={<Gate module="woo"><WooStockReconcile /></Gate>} />
                <Route path="/woo-catalogue" element={<Gate module="woo"><WooCatalogue /></Gate>} />
                <Route path="/seo-state" element={<Gate module="woo"><SeoState /></Gate>} />
                <Route path="/seo-review" element={<Gate module="woo"><SeoReview /></Gate>} />
                <Route path="/seo-reconcile" element={<Gate module="woo"><SeoReconcile /></Gate>} />
                <Route path="/credit-notes/new" element={<Gate module="credit_notes"><CreditNoteForm /></Gate>} />
                <Route path="/credit-notes/:id" element={<Gate module="credit_notes"><CreditNoteForm /></Gate>} />
                {/* Legacy redirect — Phase B's Sales Return register was folded
                    into Credit Notes for Phase C (Cindy, 2026-08-17: no return
                    ever existed without a credit note or vice versa). */}
                <Route path="/sales-returns" element={<Navigate to="/credit-notes" replace />} />
                <Route path="/shipments/new" element={<Gate module="shipping"><NewShipmentEntry uid={user.uid} /></Gate>} />
                <Route path="/shipments/:id" element={<Gate module="shipping"><ShipmentForm uid={user?.uid} /></Gate>} />
                <Route path="/logistics/new" element={<Gate module="shipping"><LogisticsVendorForm /></Gate>} />
                <Route path="/logistics/:id" element={<Gate module="shipping"><LogisticsVendorForm /></Gate>} />
                <Route path="/portal" element={<Gate module="portal"><Portal /></Gate>} />
                {/* Account detail edits users/{uid} (role/status/pricing) — an
                    admin-only tool. Sales has the Portal module for the
                    read-only Login-activity view, but must not reach AccountEdit
                    (its writes are all rules-denied). Gate to admin. */}
                <Route path="/portal/accounts/:id" element={role === 'admin' ? <AccountEdit /> : <Navigate to="/dashboard" replace />} />
                {/* Legacy redirects */}
                <Route path="/shipments" element={<Navigate to="/shipping" replace />} />
                <Route path="/logistics" element={<Navigate to="/shipping?tab=logistics" replace />} />
                <Route path="/customer-accounts" element={<Navigate to="/portal" replace />} />
                <Route path="/enquiries" element={<Navigate to="/portal" replace />} />
                <Route path="/catalogue-band" element={<Navigate to="/settings" replace />} />
                <Route path="/import-data" element={<Gate module="settings"><ImportData /></Gate>} />
                {/* Product Design (V8.16) — /design/* namespace. Specific
                    routes before the :id ones so RR matches new/edit first. */}
                <Route path="/design" element={<Gate module="product_design"><Navigate to="/design/projects" replace /></Gate>} />
                <Route path="/design/tools" element={<Gate module="product_design"><DesignHome /></Gate>} />
                <Route path="/design/projects" element={<Gate module="product_design"><PdProjects /></Gate>} />
                <Route path="/design/projects/new" element={<Gate module="product_design"><PdProjectDetail /></Gate>} />
                <Route path="/design/projects/:id" element={<Gate module="product_design"><PdProjectDetail /></Gate>} />
                <Route path="/design/products" element={<Gate module="product_design"><PdProducts /></Gate>} />
                <Route path="/design/products/new" element={<Gate module="product_design"><PdProductNew /></Gate>} />
                <Route path="/design/products/:id" element={<Gate module="product_design"><PdProductDetail /></Gate>} />
                <Route path="/design/products/:id/edit" element={<Gate module="product_design"><PdProductEdit /></Gate>} />
                <Route path="/design/products/:id/templates/new" element={<Gate module="product_design"><PdTemplateNew /></Gate>} />
                <Route path="/design/products/:id/spec-sheet/new" element={<Gate module="product_design"><PdSpecSheetNew /></Gate>} />
                <Route path="/design/templates" element={<Gate module="product_design"><PdTemplates /></Gate>} />
                <Route path="/design/templates/:id" element={<Gate module="product_design"><PdTemplateDetail /></Gate>} />
                <Route path="/design/templates/:id/edit" element={<Gate module="product_design"><PdTemplateEdit /></Gate>} />
                <Route path="/design/spec-sheets/:id" element={<Gate module="product_design"><PdSpecSheetDetail /></Gate>} />
                <Route path="/design/generations" element={<Gate module="product_design"><PdGenerations /></Gate>} />
                <Route path="/design/customers/:id/brand" element={<Gate module="product_design"><PdCustomerBrand /></Gate>} />
              </Routes>
              </Suspense>
              </ErrorBoundary>
            </Layout>
      } />
    </Routes>
    </UiLangContext.Provider>
    </AccessContext.Provider>
  )
}
