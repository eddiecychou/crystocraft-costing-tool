import test from 'node:test'
import assert from 'node:assert/strict'
import { ocDateOnly } from '../src/ocTime.js'
import {visibleUpdates,announcementState,displayStatus} from '../src/customer/portalUpdateState.js'
const row = (id,seconds,audience='all',status='published')=>({id,published_at:{seconds,nanoseconds:0},audience,status,pinned:true})
test('only published notices for available lanes, newest first',()=>{
 const rows=[row('one',1),row('two',2,'figurine'),row('three',3,'corporate'),row('four',4,'all','draft'),row('five',5,'all','archived')]
 assert.deepEqual(visibleUpdates(rows,['figurine']).map(r=>r.id),['two','one'])
 assert.deepEqual(visibleUpdates(rows,['corporate']).map(r=>r.id),['three','one'])
 assert.deepEqual(visibleUpdates(rows,[]).map(r=>r.id),['one'])
})
test('read and dismissal independent, newer publication restores pin',()=>{
 const rows=[row('a',2),row('b',1)]
 const state=announcementState(rows)
 assert.equal(state.unreadCount,2)
 assert.equal(state.pins[0].id,'a')
 assert.equal(announcementState(rows,rows[0].published_at).unreadCount,0)
 assert.equal(announcementState(rows,null,state.key).pins.length,0)
 assert.equal(announcementState([row('a',3)],null,state.key).pins[0].id,'a')
 assert.equal(announcementState([]).unreadCount,0)
})

test('last visible day runs through Hong Kong midnight, including unread and pin fallback',()=>{
 const cny = {...row('cny',2),expiry_date:'2027-02-20'}
 const old = row('old',1)
 const at = instant => announcementState(visibleUpdates([old,cny],[],ocDateOnly(instant)),old.published_at)
 const before = at('2027-02-20T15:59:59.999Z')
 assert.equal(before.pins[0].id,'cny')
 assert.equal(before.unreadCount,1)
 const after = at('2027-02-20T16:00:00Z')
 assert.equal(after.pins[0].id,'old')
 assert.equal(after.unreadCount,0)
 assert.equal(displayStatus(cny,'2027-02-21'),'expired')
 assert.equal(displayStatus({...cny,status:'archived'},'2027-02-21'),'archived')
 assert.equal(displayStatus({...cny,status:'draft'},'2027-02-21'),'draft')
 assert.equal(visibleUpdates([cny],[],'2027-02-21').length,0)
 assert.equal(visibleUpdates([{...cny,expiry_date:''}],[],'2027-02-21').length,1)
})

test('pins and unread totals are independent, including same-second publications',()=>{
 const seen={seconds:30,nanoseconds:5}
 const newer={...row('edited',30),published_at:{seconds:30,nanoseconds:6}}
 const rows=visibleUpdates([
  {...row('unpin',32),pinned:false},newer,row('read',15),row('other',35,'figurine'),
  {...row('due',36),expiry_date:'2027-02-20'},row('draft',37,'all','draft'),
  row('archived',38,'all','archived'),{...row('same',30),published_at:seen}
 ],['corporate'],'2027-02-21')
 const state=announcementState(rows,seen)
 assert.equal(state.unreadCount,2)
 assert.deepEqual(state.pins.map(p=>p.id),['edited','same','read'])
 const dismissed=announcementState(rows,seen,state.key)
 assert.equal(dismissed.unreadCount,2)
 assert.deepEqual(dismissed.pins,[])
 assert.equal(announcementState([rows[0]],seen).unreadCount,1)
 assert.equal(announcementState([rows[0]],seen).pins.length,0)
})
