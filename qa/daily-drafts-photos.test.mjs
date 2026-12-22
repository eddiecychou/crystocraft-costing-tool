import {test} from 'node:test'
import assert from 'node:assert/strict'
import {draftPhotoLinks} from '../src/dailyDraftPhotos.js'

const bucket='fictional.appspot.com'
const product={id:'fake',name:'Fictional glass',source:'corporate'}
const url=path=>'https://firebasestorage.googleapis.com/v0/b/'+bucket+'/o/'+encodeURIComponent(path)+'?alt=media&token=fake'
const image=name=>({file_url:url('products/fake/images/'+name+'.jpg'),visibility:'public'})
const hero={...image('hero'),is_hero:true}

test('only public, unbranded, in-scope photos and no private or ambiguous corporate images',()=>{
  const images=[{...image('a'),visibility:'internal'},{...image('b'),visibility:'private'},
    {...image('c'),visibility:undefined},{...image('d'),branded_for_customer_id:'buyer'},
    {...image('e'),type:'client_ref'},{...image('f'),file_url:url('products/other/images/file.jpg')},
    {...image('g'),file_url:url('customers/private/file.jpg')},{...image('h'),file_url:'javascript:bad'},
    {...image('i'),file_url:'https://example.invalid/file.jpg'}]
  assert.deepEqual(draftPhotoLinks({product,bucket,images,subject:'Crystal Fabric Rose'}),[])
  assert.deepEqual(draftPhotoLinks({product:{...product,active:false},bucket,images:[hero]}),[])
  const links=draftPhotoLinks({product,bucket,images:[...images,image('detail'),hero,hero,image('last')]})
  assert.deepEqual(links.map(l=>l.url),[hero.file_url,image('detail').file_url])
  assert.deepEqual(draftPhotoLinks({product,bucket,images:[hero],links}),[])
})

test('Range and Corporate photo paths are separate and token changes do not duplicate photos',()=>{
  const range={...product,source:'range'}
  const main={file_url:url('range_products/fake/photo.jpg')}
  const blocked={file_url:url('range_products/fake/private.jpg'),autoPhotoBlocked:true}
  const images=[hero,blocked,main,{file_url:main.file_url+'2'}]
  assert.deepEqual(draftPhotoLinks({bucket,product:range,images}).map(l=>l.url),[main.file_url])
  assert.deepEqual(draftPhotoLinks({bucket,product:range,images,imageUrls:[main.file_url]}),[])
})

test('recognises specific glassware and rose designs, leaves generic messages alone',()=>{
  const choices=body=>draftPhotoLinks({body}).map(l=>l.title)
  assert.deepEqual(choices('A general update about corporate gifts, glasses and roses'),[])
  assert.equal(choices('Crystal Fabric Rose wedding favours').length,1)
  assert.equal(choices('Champagne flutes').length,1)
  assert.match(choices('Cool Mountain whiskey glass')[1],/mountain base/)
  assert.match(choices('Spinning glasses, aluminium and rose gold')[1],/rose gold/)
  assert.match(choices('Spinning whisky glass packaging')[1],/branded gift box/)
  assert.match(choices('Spinning glasses. Whisky or wine?')[1],/wine/)
  assert.match(choices('Bordeaux edition')[0],/Bordeaux/)
})

test('manual content takes priority and links stay within existing limits',()=>{
  const body='Cool Mountain', [first,second]=draftPhotoLinks({body})
  assert.deepEqual(draftPhotoLinks({body,links:[first]}),[second])
  assert.deepEqual(draftPhotoLinks({body,imageUrls:[second.url]}),[first])
  assert.deepEqual(draftPhotoLinks({body:body+' '+first.url}),[second])
  assert.deepEqual(draftPhotoLinks({body,links:Array(30).fill({url:'https://example.test'})}),[])
})

import {personalMessage} from '../netlify/edge-functions/lib/personalMessage.js'

test('photo links render in both email formats without sending',()=>{
  const links=draftPhotoLinks({body:'Spinning whisky and wine glasses'})
  assert.equal(links.length,2)
  const message=personalMessage({FROM:'sender@example.invalid'}, {
    customerEmail:'buyer@example.invalid', subject:'Example', text:'Fictional only',
    links, draftId:'fake', recipientKind:'contact', recipientId:'buyer@example.invalid',
  })
  for (const {title,url} of links) {
    assert.ok(message.html.includes('href="'+url+'">'+title+'</a>'))
    assert.ok(message.text.includes(title+'\n'+url))
  }
})
