import type { Kit } from '../../shared/kit'
import { api as a, side, pi, out, along, small, paint, label, skin } from './shop'
import { files } from './storage'
import { seat, trestle } from './office'
import { pile } from './paper'
import { postings } from './lobby-board'

export function conference(b:Kit){
  b.group(-15.18,0,8.386,0,k=>{
    trestle(k,4.612,1.412,.828,a.oak)
    for(const s of side)for(let i=0;i<4;i++){
      seat(k,-1.637+i*1.125,1.146*s,s>0?0:pi,a.moss,false)
      if(i===1||i===3)pile(k,-1.638+i*1.126,.828,.361*s,i,.013)
    }
  })
  files(b,-9.05,12.93,4,2.042,0,{simple:true})
  files(b,-8.188,7.29,3,1.4,0,{simple:true})
  for(let i=0;i<4;i++){
    const x=-17.03+i*.734,z=13.171
    // The overflow chairs have been folded into steel floor cradles.
    b.block(x,.619,z,.648,1.238,.643,'stack')
    // Two low trays support the folded feet. Set the front retaining rail
    // just clear of the first row of rubber glides.
    for(const s of side){
      b.box(x+s*.291,.029,z,.043,.058,.641,a.iron)
      b.box(x+s*.291,.459,z+.298,.037,.868,.037,a.iron)
      b.box(x,.047,z+s*.294,.549,.056,.036,a.iron)
      b.box(x+s*.226,.002,z,.088,.004,.552,a.steel)
      b.box(x+s*.267,.047,z,.009,.092,.551,a.rim)
    }
    b.box(x,.861,z+.298,.619,.046,.038,a.iron)
    for(let j=0;j<5;j++){
      const c=z-.217+j*.105,col=j===1&&i!==2?a.moss:a.teal
      const edge=small(col===a.moss?a.rim:a.iron)
      // Pressed back pan riveted to the uprights, with rolled vinyl drawn
      // around its edge. The seat pan is carried on the transverse hinge.
      const outer=j===0||j===4,segments=outer?8:6
      if(outer){
        skin(b,[x,.601,c],[
          [.36,.358,.037,-.03],[.416,.397,.038,-.021],
          [.421,.408,.037,-.015],[.414,.402,.034,.012]
        ],col,0,2)
        skin(b,[x,.601,c],[[.421,.403,.04,.011],[.416,.395,.04,.022]],edge,0,2,'last')
        skin(b,[x,1.046,c+.02],[
          [.375,.163,.042,-.031],[.423,.203,.045,-.021],
          [.427,.211,.041,-.015],[.421,.205,.041,.008]
        ],col,0,2)
        skin(b,[x,1.046,c+.02],[[.43,.211,.04,.007],[.421,.201,.038,.019]],edge,0,2,'last')
      }else{
        // Inside the rack only the lips and rolled edges show. Keep both
        // silhouettes but omit the concealed double-thickness backs.
        skin(b,[x,.601,c],[[.408,.391,.036,-.028],[.421,.408,.037,-.014],[.416,.395,.04,.022]],col,0,1)
        skin(b,[x,1.046,c+.02],[[.407,.186,.034,-.031],[.427,.211,.041,-.015],[.421,.201,.038,.019]],col,0,1)
      }
      b.box(x,1.049,c+.032,.466,.076,.012,edge)
      b.cyl(x,.42,c-.018,.009,.445,edge,6,along)
      for(const s of side){
        b.rod(x+s*.234,.02,c-.038,x+s*.234,1.168,c+.027,.013,a.steel,segments)
        b.rod(x+s*.208,.022,c+.039,x+s*.208,.415,c-.026,.012,a.steel,segments)
        b.cyl(x+s*.227,.42,c-.018,.018,.064,a.iron,segments,along)
        if(outer)b.cyl(x+s*.259,.42,c-.018,.01,.006,small(a.nickel),7,along)
        b.cyl(x+s*.234,.02,c-.038,.016,.032,a.rim,segments)
        b.cyl(x+s*.208,.02,c+.039,.015,.032,a.rim,segments)
        if(outer)b.cyl(x+s*.229,1.049,c+.026,.008,.022,small(a.iron),7,out)
      }
      b.cyl(x,1.169,c+.027,.013,.472,a.steel,8,along)
      b.cyl(x,.142,c-.032,.011,.468,a.steel,segments,along)
      if(j===4)b.print(x,1.048,c+.0401,.124,.035,label('CITY PARKS','','#d9d1ae','#3f4136',91,29))
    }
  }
}
export function landing(b:Kit){
  for(let i=0;i<4;i++)seat(b,-25.51+i*.91,5.05,0,a.teal,false)
  files(b,-26.07,-2.88,3,1.965,0,{w:1.22,d:.669})
  b.box(-.12,1.18,9.067,5.08,2.36,.234,a.formica)
  b.box(-.12,2.381,9.067,5.16,.079,.293,a.walnut)
  b.block(-.12,1.21,9.067,5.16,2.42,.293,'freestanding-panel')
  b.box(-.12,1.531,9.214,3.67,.964,.079,a.walnut)
  b.box(-.12,1.531,9.255,3.605,.893,.018,paint('fabric',0x5d6551))
  postings(b)
  for(const s of side){
    files(b,s*3.601,14.731,3,1.938,pi)
    files(b,s*2.466,6.87,3,2.09,0)
  }
}
