import { ocDateOnly } from '../ocTime.js'

export const categories = { new_arrivals: 'New Arrivals', price_update: 'Price Update', notice: 'Notice' }
export const audiences = { all: 'All buyers', figurine: 'Crystocraft Range', corporate: 'Corporate Gifts' }
export const destinations = { '/shop': 'Home', '/shop/figurine': audiences.figurine, '/shop/corporate': audiences.corporate, '/shop/crystal-components': 'Crystal Components', '/shop/enquiry': 'My Enquiry' }

// Expiry is inclusive. Keep the original publication and pin intact for staff.
export function displayStatus(row, today) {
  if (row.status === 'published' && row.expiry_date && row.expiry_date < today) return 'expired'
  return row.status
}

export function visibleUpdates(rows, lanes, today = ocDateOnly(new Date())) {
  return rows.filter(row => displayStatus(row, today) === 'published' && row.published_at &&
    (row.audience === 'all' || lanes.includes(row.audience)))
    .sort((a,b) => b.published_at.seconds - a.published_at.seconds ||
      b.published_at.nanoseconds - a.published_at.nanoseconds || a.id.localeCompare(b.id))
}

export function announcementState(rows, seen, dismissed) {
  const latest = rows[0]?.published_at
  const unread = !!latest && (!seen || latest.seconds > seen.seconds ||
    (latest.seconds === seen.seconds && latest.nanoseconds > seen.nanoseconds))
  const pin = rows.find(row => row.pinned)
  const key = pin && [pin.id, pin.published_at.seconds, pin.published_at.nanoseconds].join(':')
  return { unread, key, banner: key !== dismissed ? pin : null }
}
