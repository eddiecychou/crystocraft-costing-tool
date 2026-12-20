// Front-end-only content for the customer portal homepage (/shop) —
// see PROJECT-PLAN.md "Where V7.22 starts". No new Firestore fields/
// collections; this is the whole "backend."
//
// Pillar/hero images are static, curated photos (src/assets/customer/),
// not pulled from the live catalogue — owner vetted each one directly
// (2026-08-10), including the Corporate Gifts photo despite it showing a
// specific client's branded trophies ("BNI Blossom"): approved for
// portal-wide display. See HomePage.jsx for the image imports.

export const heroContent = {
  heading: 'Explore the',
  emphasis: 'Crystocraft Collection',
  supporting: 'Discover collectible figurines, custom corporate gifts and premium crystal embellishment materials for your next project.',
  // The hero button's DEFAULT (customer with no published proposal). HomePage
  // swaps this for "View your proposal" → /shop/brand-portal when there is one.
  // Points at a real destination (the largest catalogue), not a scroll-to-#pillars.
  primaryCta: { label: 'Browse the catalogue', to: '/shop/figurine' },
}

export const pillarsSection = {
  heading: 'Choose your area of interest',
  supporting: 'Browse our ready-to-order collection or explore ideas for your next custom project.',
}

export const pillars = [
  {
    key: 'figurine',
    title: 'Crystocraft Range',
    description: 'Collectible designs and wholesale gifts for every occasion.',
    ctaLabel: 'Browse Crystocraft Range',
    to: '/shop/figurine',
    metadata: 'Collectible & gift designs',
  },
  {
    key: 'corporate',
    title: 'Corporate Gifts',
    description: 'Customizable products for campaigns, events and client programmes.',
    ctaLabel: 'Browse Corporate Gifts',
    to: '/shop/corporate',
    metadata: 'Custom branding · Made to order',
  },
  {
    key: 'crystal',
    title: 'Crystal Components',
    description: 'Cut crystals, Crystal Fabric and selected original Swarovski / Strass clearance stock.',
    ctaLabel: 'Explore Crystal Components',
    to: '/shop/crystal-components',
    metadata: 'Components · Fabric · Enquiry first',
  },
]

export const quickAccessSection = {
  heading: 'Quick access',
}

// iconKey maps to a lucide-react component in HomePage.jsx — kept as a key
// (not the component itself) so this file stays a plain content module.
export const quickActions = [
  { key: 'favourites', label: 'My Favourites', to: '/shop/favourites', iconKey: 'Heart' },
  { key: 'enquiry', label: 'My Enquiry', to: '/shop/enquiry', iconKey: 'ClipboardList' },
  { key: 'orders', label: 'My Orders', to: '/shop/orders', iconKey: 'Receipt', requiresCustomer: true },
  { key: 'brand_portal', label: 'Brand Portal', to: '/shop/brand-portal', iconKey: 'Images', requiresCustomer: true },
]
