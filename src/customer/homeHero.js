import desktop from '../assets/customer/hero-corporate.webp'
import mobile from '../assets/customer/hero-corporate-mobile.webp'

export const homeHero = { desktop, mobile, mobileQuery: '(max-width: 639px)' }

// Only the public, bundled artwork is safe to request before profile approval.
// Use the same source as <picture> so the browser can reuse the response.
export function preloadHomeHero() {
  if (!window.matchMedia || document.getElementById('shop-hero-preload')) return
  const link = document.createElement('link')
  link.id = 'shop-hero-preload'
  link.rel = 'preload'
  link.as = 'image'
  link.fetchPriority = 'high'
  link.href = window.matchMedia(homeHero.mobileQuery).matches ? mobile : desktop
  document.head.appendChild(link)
}
