import type { Mark } from '../../print'

// A sheet belongs to one resident module. Fill gaps between old rows before
// allocating a new one. Narrow drops and vertical instrument tapes often waste
// most of the fixed-width texture on stairs and in the lift.
type Drop={mark:Mark,w:number,h:number}
type Row={right:number,y:number,height:number}
const gutter=4
const maximum=2048
const cap=4096
function shelves(items:Drop[],w:number,tight:boolean,keep?:Map<string,number[]>){
  let h=0
  const rows:Row[]=[]
  for(const {mark,w:width,h:height} of items){
    const a=width+2*gutter,b=height+2*gutter
    if(a>w)return Infinity
    let fit:Row|undefined
    for(const row of rows){
      if(row.right+a>w)continue
      // Descending height guarantees that a previous row is tall enough.
      if(!tight){fit=row;break}
      if(!fit||row.height<fit.height||(row.height===fit.height&&row.right>fit.right))fit=row
    }
    if(!fit){
      if(h+b>cap)return Infinity
      fit={right:0,y:h,height:b}
      rows.push(fit);h+=b
    }
    keep?.set(mark.key,[fit.right+gutter,fit.y+gutter,width,height])
    fit.right+=a
  }
  return h
}
export function layout(marks:Mark[],low:boolean){
  const cells=new Map<string,number[]>()
  if(!marks.length)return {cells,w:1,h:1,scale:1}
  let scale=low?.79:1
  // Never clip a wide mark or silently allocate beyond the device budget.
  // Try the native print scale at every width before reducing the resolution.
  for(let attempt=0;attempt<18;attempt++,scale*=.87){
    const sizes=marks.map(mark=>({mark,w:Math.max(1,Math.round(mark.w*scale)),h:Math.max(1,Math.round(mark.h*scale))}))
    sizes.sort((a,b)=>b.h-a.h||b.w-a.w)
    let min=1,area=0
    for(const d of sizes){min=Math.max(min,d.w+2*gutter);area+=(d.w+2*gutter)*(d.h+2*gutter)}
    let w=0,h=0,tight=false,best=Infinity
    // 128 pixel widths keep the RGBA rows aligned on all upload paths.
    for(let W=Math.ceil(min/128)*128;W<=maximum;W+=128){
      if(W*cap<area)continue
      for(const fill of [false,true]){
        const H=shelves(sizes,W,fill)
        if(H*W>=best)continue
        w=W;h=H;tight=fill;best=H*W
      }
    }
    if(w){
      shelves(sizes,w,tight,cells)
      return {cells,w,h,scale}
    }
  }
  throw Error('印刷图集无法容纳，请拆分该区域的图样。')
}
