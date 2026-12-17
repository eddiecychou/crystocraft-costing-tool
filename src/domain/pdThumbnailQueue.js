// Scoped to a mounted project. Retain only small rendered images, never the source bytes.
export function thumbnailQueue(limit=2,capacity=40){
  const cache=new Map(),jobs=new Map(),waiting=[]
  let active=0
  function pump(){
    while(active<limit&&waiting.length){
      const job=waiting.shift()
      if(job.controller.signal.aborted)continue
      active++
      Promise.resolve().then(()=>{
        job.controller.signal.throwIfAborted()
        return job.load(job.controller.signal)
      }).then(blob=>{
        if(job.controller.signal.aborted)return
        if(cache.size>=capacity)cache.delete(cache.keys().next().value)
        cache.set(job.key,blob)
        for(const listener of job.listeners)listener(blob)
      }).catch(()=>{
        for(const listener of job.listeners)listener(null)
      }).finally(()=>{
        if(jobs.get(job.key)===job)jobs.delete(job.key)
        active--
        pump()
      })
    }
  }
  return (key,load,listener)=>{
    if(cache.has(key)){
      listener(cache.get(key))
      return ()=>{}
    }
    let job=jobs.get(key)
    if(!job){
      job={key,load,listeners:new Set(),controller:new AbortController()}
      jobs.set(key,job)
      waiting.push(job)
    }
    job.listeners.add(listener)
    pump()
    return ()=>{
      job.listeners.delete(listener)
      if(!job.listeners.size&&jobs.get(key)===job){
        jobs.delete(key)
        job.controller.abort()
      }
    }
  }
}
