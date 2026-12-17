import {useEffect,useRef,useState} from 'react'

// Binary STL, optionally with VisCAM RGB555 face colours. No external resources.
function viewer(canvas,bytes,snapshot=false){
  const input=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  const count=input.getUint32(80,true)
  if(!count||count>900000||84+count*50!==input.byteLength)throw Error()
  const values=new Float32Array(count*27)
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
  for(let i=0;i<count;i++){
    const pos=84+i*50,color=input.getUint16(pos+48,true)
    for(let j=0;j<3;j++){
      const offset=i*27+j*9
      for(let k=0;k<3;k++){
        const x=input.getFloat32(pos+12+j*12+k*4,true),n=input.getFloat32(pos+k*4,true)
        if(!Number.isFinite(x)||!Number.isFinite(n)||Math.abs(x)>1e9)throw Error()
        low[k]=Math.min(low[k],x)
        high[k]=Math.max(high[k],x)
        values[offset+k]=x
        values[offset+k+3]=n
        values[offset+k+6]=color&32768?((color>>(10-5*k))&31)/31:.76
      }
    }
  }
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true})
  if(!gl)throw Error()
  const program=gl.createProgram()
  function attach(type,source){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER,`
    attribute vec3 p,n,c;
    uniform vec3 center;
    uniform vec2 scale,angle,pan;
    uniform float radius;
    varying vec3 rgb;
    vec3 rotate(vec3 v){
      vec2 a=cos(angle),b=sin(angle);
      float y=b.x*v.x+a.x*v.y;
      return vec3(a.x*v.x-b.x*v.y,a.y*v.z-b.y*y,a.y*y+b.y*v.z);
    }
    void main(){
      vec3 v=rotate(p-center)/radius;
      gl_Position=vec4(v.xy*scale+pan,v.z*.49,1.);
      vec3 normal=normalize(rotate(n));
      float d=max(0.,dot(normal,normalize(vec3(-.5,.7,-1.))));
      rgb=c*(.50+.56*d)+vec3(.34)*pow(max(0.,dot(normal,normalize(vec3(-.35,.42,-1.)))),30.);
    }`)
  attach(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 rgb; void main(){gl_FragColor=vec4(rgb,1.);}')
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error()
  gl.useProgram(program)
  const buffer=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW)
  for(const [i,name] of ['p','n','c'].entries()){
    const loc=gl.getAttribLocation(program,name)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,12*i)
  }
  const uniform=name=>gl.getUniformLocation(program,name)
  gl.uniform3fv(uniform('center'),low.map((v,k)=>(high[k]+v)/2))
  gl.uniform1f(uniform('radius'),Math.max(...low.map((v,k)=>high[k]-v))*.5)
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(.97,.966,.95,1)
  let yaw=0,pitch=.27,zoom=.87,xOffset=0,yOffset=0
  function draw(){
    const w=canvas.width,h=canvas.height,unit=Math.min(w,h)*zoom
    gl.viewport(0,0,w,h)
    gl.uniform2f(uniform('scale'),unit/w,unit/h)
    gl.uniform2f(uniform('pan'),xOffset,yOffset)
    gl.uniform2f(uniform('angle'),yaw,pitch)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES,0,count*3)
  }
  if(snapshot){
    // Fit the projected vertices so flat and tall pieces both fill the square.
    const cx=(low[0]+high[0])/2,cy=(low[1]+high[1])/2,cz=(low[2]+high[2])/2
    const radius=Math.max(...low.map((v,k)=>high[k]-v))*.5
    if(high[2]-low[2]<radius*.4)pitch=1.19
    const sin=Math.sin(pitch),cos=Math.cos(pitch)
    let bottom=Infinity,top=-Infinity
    for(let i=0;i<values.length;i+=9){
      const y=cos*(values[i+2]-cz)-sin*(values[i+1]-cy)
      bottom=Math.min(bottom,y)
      top=Math.max(top,y)
    }
    const span=Math.max(high[0]-low[0],top-bottom)
    if(!span)throw Error('Empty projection')
    zoom=1.82*radius/span
    yOffset=-(top+bottom)*.91/span
    gl.uniform3fv(uniform('center'),[cx,cy,cz])
    draw()
    return
  }
  const observer=new ResizeObserver(()=>{
    const ratio=Math.min(2,devicePixelRatio)
    canvas.width=Math.max(1,canvas.clientWidth*ratio)
    canvas.height=Math.max(1,canvas.clientHeight*ratio)
    draw()
  })
  observer.observe(canvas)
  return {
    move(x=0,y=0,factor=1){
      yaw+=x
      pitch=Math.max(-1.57,Math.min(1.57,pitch+y))
      zoom=Math.max(.3,Math.min(6,zoom*factor))
      draw()
    },
    pan(x,y){xOffset+=2*x/canvas.clientWidth;yOffset-=2*y/canvas.clientHeight;draw()},
    reset(){yaw=0;pitch=.27;zoom=.87;xOffset=yOffset=0;draw()},
    dispose(){observer.disconnect();gl.deleteBuffer(buffer);gl.deleteProgram(program)}
  }
}
export function modelThumbnail(bytes){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=288
  try{
    viewer(canvas,bytes,true)
    // Copy the frame before releasing the temporary GL context.
    const still=document.createElement('canvas')
    still.width=still.height=canvas.width
    still.getContext('2d').drawImage(canvas,0,0)
    return new Promise((resolve,reject)=>still.toBlob(blob=>blob?resolve(blob):reject(Error('No frame'))))
  }finally{
    canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
export default function ModelPreview({bytes}){
  const ref=useRef(),scene=useRef(),start=useRef()
  const [failed,setFailed]=useState(false),[pan,setPan]=useState(false)
  useEffect(()=>{
    try{scene.current=viewer(ref.current,bytes)}catch{setFailed(true)}
    return ()=>scene.current?.dispose()
  },[bytes])
  if(failed)return <p>3D preview unavailable. Use a binary STL with up to 900,000 triangles and a WebGL browser, or download the original.</p>
  return <>
    <canvas ref={ref} className="w-full cursor-grab" style={{height:'52vh',touchAction:'none'}} aria-label={pan?"Drag to move the model":"Drag to rotate the model"}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);start.current=[e.clientX,e.clientY]}}
      onPointerMove={e=>{
        if(!e.currentTarget.hasPointerCapture(e.pointerId)||!start.current)return
        const dx=e.clientX-start.current[0],dy=e.clientY-start.current[1]
        if(pan)scene.current.pan(dx,dy)
        else scene.current.move(dx*.012,dy*.012)
        start.current=[e.clientX,e.clientY]
      }}/>
    <div className="flex flex-wrap gap-2 items-center mt-2">
      <button className="btn-secondary text-xs" aria-pressed={pan} onClick={()=>setPan(!pan)}>{pan?"Drag to move · switch to rotate":"Drag to rotate · switch to move"}</button>
      {['Left','Right','Up','Down','Zoom in','Zoom out','Reset'].map((title,i)=>
        <button key={title} className="btn-secondary text-xs" onClick={()=>i===6?(setPan(false),scene.current.reset()):scene.current.move(...[[-.35],[.35],[0,.25],[0,-.25],[0,0,1.25],[0,0,.8]][i])}>{title}</button>)}
    </div>
  </>
}
