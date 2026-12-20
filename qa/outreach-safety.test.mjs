import {test} from 'node:test'
import assert from 'node:assert/strict'
import {classifyOutreach} from '../src/outreachSafety.js'
import {erpActivity} from '../netlify/functions/lib/outreachActivity.js'

const now=Date.parse('2026-12-12T12:01Z')
const ago=n=>new Date(now-n*86400000)
const check=(records=[],person={},extra={})=>classifyOutreach({now,records,people:[{last_contacted:ago(70),...person}],...extra})
test('any recent correspondence, order, quotation or outstanding work takes precedence over manual review',()=>{
  for(const row of [
    ...['inbound','outbound'].flatMap(direction=>['email_threads','whatsapp_threads','alibaba_threads'].map(type=>({type,messages:[{direction,date:ago(30)}]}))),
    {type:'orders',createdAt:ago(2)}, {type:'orders',updatedAt:ago(1)}, {type:'orders',shipped_date:ago(3)},
    {type:'client_quotes',updated_at:ago(1)}, {type:'erp_sales_invoice',date:ago(3)}, {type:'erp_sales_order',date:ago(2)},
    {type:'enquiries',status:'Open',channel:'Phone',date:ago(62)},
    {type:'enquiries',status:'Closed',channel:'Internal',todo_text:'Call back'},
  ]){
    const g=check([row],{outreach_manual_only:true})
    assert.equal(g.gate,'red')
    assert.equal(g.gateReasons.length,2)
    assert.equal(g.historyState,'known')
  }
})
test('VIPs and current design work are Yellow, unrelated sensitive flags do not change eligibility',()=>{
  assert.equal(check([],{outreach_manual_only:true}).gate,'yellow')
  assert.equal(check([{type:'pd_prompt_templates',status:'approved'}]).gate,'yellow')
  assert.equal(check([{type:'pd_prompt_templates',status:'archived'},{type:'pd_prompt_templates',status:'On hold'},{type:'orders',status:'cancelled',createdAt:ago(1)},
    {type:'email_threads',date_range:[null,ago(31)]}],{sensitive:true}).gate,'green')
})
test('bad history never passes. Consent-only newsletters may lack history',()=>{
  for(const p of [{bounced:true},{email_complained:true},{unsubscribed:true},{status:'suppressed'},{lastOutreachAt:ago(3)},
    {tags:['Outreach Hold']},{blockOutreachUntil:ago(-1)},{last_contacted:'malformed'}]) assert.equal(check([],p).gate,'red')
  assert.equal(classifyOutreach({now}).gate,'red')
  assert.equal(classifyOutreach({now,strict:false}).gate,'green')
  assert.equal(classifyOutreach({now,strict:false,partial:true}).gate,'red')
  assert.equal(check([{type:'email_threads',date_range:[null,'invalid']}]).gate,'red')
  assert.equal(check([],{}, {historyState:'unknown'}).gate,'red')
})
test('ERP errors and unrelated company codes cannot be interpreted as no activity',async()=>{
  for (const response of [()=>Response.json([{customer_code:'B'}]),()=>new Response(null,{status:503})]) {
    await assert.rejects(erpActivity('A',response,{SUPABASE_URL:'https://erp.invalid',SUPABASE_SECRET_KEY:'fiction'}))
  }
})
