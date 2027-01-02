// Joinery restores the local transform and chart density when its
// synchronous callback returns. Re-enter that exact frame for each part
// so a pause cannot leak a prop's transform into the rest of the floor.
export function* placed(parts:Generator<void>,place:(draw:()=>void)=>void) {
  let done=false
  while(!done){
    place(()=>{done=!!parts.next().done})
    if(!done)yield
  }
}
