// Deterministic jobs expose only safe suspension points. The same job is
// drained synchronously by CLI tools and cooperatively by the live loader.
type Job<T>=Generator<void,T>
export function complete<T>(job:Job<T>):T{
  let item=job.next()
  while(!item.done)item=job.next()
  return item.value
}
export async function betweenFrames<T>(job:Job<T>,next:()=>Promise<void>):Promise<T>{
  let deadline=performance.now()+7
  for(;;){
    const item=job.next()
    if(item.done)return item.value
    if(performance.now()>=deadline){await next();deadline=performance.now()+7}
  }
}
