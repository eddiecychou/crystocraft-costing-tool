import test from 'node:test'
import assert from 'node:assert/strict'
import {visibleUpdates,announcementState} from '../src/customer/portalUpdateState.js'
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
 assert.ok(state.unread)
 assert.equal(state.banner.id,'a')
 assert.equal(announcementState(rows,rows[0].published_at).unread,false)
 assert.equal(announcementState(rows,null,state.key).banner,null)
 assert.equal(announcementState([row('a',3)],null,state.key).banner.id,'a')
 assert.equal(announcementState([]).unread,false)
})
