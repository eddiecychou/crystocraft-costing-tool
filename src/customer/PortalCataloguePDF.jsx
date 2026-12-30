import { Document, Page, View, Text, Image, StyleSheet, pdf } from '@react-pdf/renderer'
import { contentFont, optionText } from '../components/pdfText.jsx'
import { formatOcDate } from '../ocTime.js'
import logo from '../assets/logo.png'

const brand = '#722638'
const muted = '#585653'
const styles = StyleSheet.create({
  page: { paddingHorizontal:32, paddingTop:85, paddingBottom:66, fontFamily:'Work Sans', fontSize:9, color:'#242323' },
  header: { position:'absolute', top:25, left:32, right:32, flexDirection:'row', justifyContent:'space-between',
    alignItems:'center', borderBottomWidth:1, borderBottomColor:brand, paddingBottom:11 },
  title: { fontFamily:'Questrial', fontSize:18, textAlign:'right' },
  caption: { fontSize:8, color:muted, marginTop:4, textAlign:'right' },
  product: { flexDirection:'row', paddingVertical:11, borderBottomWidth:0.6, borderBottomColor:'#e4ded9' },
  photo: { width:105, height:105, objectFit:'contain', marginRight:17 },
  content: { flex:1 },
  name: { fontFamily:'Questrial', fontSize:14, lineHeight:1.2 },
  meta: { fontSize:9, color:muted, marginTop:3, lineHeight:1.3 },
  line: { flexDirection:'row', alignItems:'flex-start', paddingVertical:4, paddingHorizontal:6 },
  labels: { color:brand, backgroundColor:'#f7f1eb', marginTop:7, fontWeight:600, fontSize:8 },
  option: { flex:1, paddingRight:6 },
  quantity: { width:62, textAlign:'right' },
  lead: { width:74, textAlign:'right' },
  price: { width:95, textAlign:'right', fontWeight:600 },
  footer: { position:'absolute', bottom:23, left:32, right:32, flexDirection:'row', alignItems:'flex-end',
    justifyContent:'space-between', color:muted, fontSize:8, lineHeight:1.4 },
})

const join = parts => parts.filter(Boolean).join('  ·  ')

function Copy({ value, style }) {
  return <Text style={[style, {fontFamily:contentFont(value)}]}>{optionText(value)}</Text>
}

function option(row, corporate, colors) {
  if (corporate) return row.setSize || join([row.pattern,row.packaging]) || 'As shown'
  const finish = join([row.code, row.crystalOption, row.plating || row.platingCode])
  const choices = row.colors.map(code=>{
    const name = colors.get(code)
    if (code==='__AS_SHOWN__') return 'As shown'
    return name && name!=='See product details' && name!==code ? code+' '+name : code
  })
  return [finish,choices.join(', ')].filter(Boolean).join('\n')
}

// Keep ordinary products together. Split long comparisons into small tables
// with the product identity and column labels repeated on each continuation.
function tables(group, corporate, colors) {
  const parts = []
  let lines = 0
  for (const row of group.rows) {
    const label = option(row,corporate,colors)
    const height = label.split('\n').reduce((n,s)=>n+Math.max(1,Math.ceil(s.length/(corporate ? 36 : 40))),1)
    if (!parts.length || lines+height>16) {
      parts.push([])
      lines = 0
    }
    parts.at(-1).push({label, quantity:row.quantity, price:row.price, leadDays:row.leadDays})
    lines += height
  }
  return parts
}

function Product({ first, rows, image, corporate, money, continued }) {
  const sets = corporate && !!first.setSize
  const name = join([first.name, first.version, continued && 'Continued'])
  const info = corporate ? join([first.code, first.category]) :
    join([first.size, first.status, first.piecesPerCarton && first.piecesPerCarton+' pcs per carton'])
  // Let exceptional long specifications flow, even inside a single option.
  const long = name.length+info.length>220 || rows.some(r=>r.label.length>480)
  return <View style={styles.product} wrap={long}>
    {image && <Image src={image.data} style={styles.photo}/>}
    <View style={styles.content}>
      <Copy value={name} style={styles.name}/>
      {info && <Copy value={info} style={styles.meta}/>}
      <View style={[styles.line,styles.labels]} minPresenceAhead={20}>
        <Text style={styles.option}>{sets?'Set size':corporate?'Option':'Code, finish and crystal colours'}</Text>
        {corporate && <Text style={styles.quantity}>{sets?'Qty (sets)':'Quantity'}</Text>}
        <Text style={styles.price}>{sets?'Price per set':'Unit price'}</Text>
        {corporate && <Text style={styles.lead}>Lead time</Text>}
      </View>
      {rows.map(({label,quantity,price,leadDays},i)=>
        <View key={i} style={[styles.line,i%2 ? {backgroundColor:'#faf9f7'} : {}]} wrap={long}>
          <View style={styles.option}>
            {label.split('\n').map((line,j)=><Copy key={j} style={j ? {color:muted,marginTop:3,lineHeight:1.25} : {lineHeight:1.25}} value={line}/>)}
          </View>
          {corporate && <Text style={styles.quantity}>{quantity>0 ? quantity.toLocaleString('en-US') : '-'}</Text>}
          <Text style={styles.price}>{price==null?'Enquire for pricing':money.format(price)}</Text>
          {corporate && <Text style={styles.lead}>{leadDays == null ? 'On request' : leadDays + (leadDays === 1 ? ' day' : ' days')}</Text>}
        </View>)}
    </View>
  </View>
}

export function PortalCataloguePDF({ model, images }) {
  const { corporate, currency, precision, groups, generatedAt } = model
  const title = corporate ? 'Corporate Gifts' : 'Crystocraft Range'
  const money = new Intl.NumberFormat('en-US',{minimumFractionDigits:precision,maximumFractionDigits:precision})
  const colors = new Map(model.colors.map(c=>[c.code,c.name]))
  // Limit how much content react-pdf has to remeasure at every automatic page break.
  const batches = []
  for (let i=0; i<groups.length; i+=30) batches.push(groups.slice(i,i+30))
  return <Document title={'Crystocraft | '+title+' | '+currency} author="Crystocraft">
    {batches.map((batch,b)=><Page key={b} size="A4" style={styles.page}>
      <View style={styles.header} fixed>
        <Image style={{width:134,height:23.45}} src={logo}/>
        <View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.caption}>Indicative prices in {currency}   /   {formatOcDate(generatedAt,{day:'numeric',month:'short',year:'numeric'})}</Text>
        </View>
      </View>
      {batch.flatMap((group,index)=>tables(group,corporate,colors).map((rows,i)=>
        <Product key={index+'-'+i} first={group.rows[0]} rows={rows} image={images.get(group.image)}
          corporate={corporate} money={money} continued={i>0}/>))}
      <View style={styles.footer} fixed>
        <View>
          <Text>Contact Crystocraft for a quotation and availability.</Text>
          <Text>{corporate ? 'Final prices depend on specifications, quantity and customisation.' :
            'Retired stock can be ordered. We will confirm available quantities after receiving your enquiry.'}</Text>
        </View>
      </View>
      <Text fixed style={{position:'absolute',right:32,bottom:23,width:65,height:14,textAlign:'right',color:muted}}
        render={({pageNumber,totalPages})=>pageNumber+' / '+totalPages}/>
    </Page>)}
  </Document>
}

export async function cataloguePdfBlob(model, images) {
  if (!model.rows.length) throw Error('No matching products')
  return pdf(<PortalCataloguePDF model={model} images={images}/>).toBlob()
}
