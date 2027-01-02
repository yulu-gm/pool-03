import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {api as a, pi, out, up, small, screw, paint, skin, nicks} from './shop'
import {glaze, rub} from './occupation/wear'

const colours=[0x456156,0x4c665b,0x405e55,0x465e53].map(c=>paint('vinyl',c,.51))

// The vinyl is drawn into three anchored buttons. Matching the pad width
// to the sampling columns keeps the depression under each real fixing.
function buttoned(k:Kit,x:number,i:number){
  const head=.387,cover=colours[i]
  const g=new T.PlaneGeometry(1.419,.676,22,12),v=g.attributes.position
  const shade:number[]=[]
  for(let j=0;j<v.count;j++){
    const u=-v.getX(j),y=v.getY(j)
    const dx=u-head*Math.min(1,Math.max(-1,Math.round(u/head)))
    const edge=Math.pow(Math.max(0,(1-(u/.7095)**2)*(1-(y/.338)**2)),.34)
    const r=dx*dx+y*y
    const crease=.52+.46*Math.cos(6*Math.atan2(dx,y)+i)
    const pull=.94*Math.exp(-r/.004)+.097*crease*Math.exp(-r/.012)
    const height=.0265*edge*(1-.89*pull)
    v.setXYZ(j,u,y,-.0698-height)
    const value=.811+.189*edge-.326*pull+.019*Math.cos(13*u+i)
    shade.push(value,value,value)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  g.userData.lightFace=5
  g.computeVertexNormals()
  const angle:[number,number,number]=[.119,0,0]
  skin(k,[x,.864,.203],[[1.454,.72,.051,-.068],[1.476,.736,.061,-.032],
    [1.476,.734,.062,.05],[1.422,.71,.058,.09]],cover,angle)
  k.mesh(g,x,.864,.203,{...cover,density:14},angle)
  for(let j=-1;j<=1;j++){
    const u=x+j*head
    k.cyl(u,.873,.132,.015,.014,a.rim,10,out)
    k.cyl(u,.873,.121,.013,.009,colours[(i+1)%4],12,out)
  }
}

export function banquette(b:Kit){
  b.group(26.114,0,14.8,0,k=>{
    k.box(0,.052,0,5.853,.104,.72,a.rim)
    k.box(0,.223,-.013,5.962,.342,.864,a.walnut)
    k.box(0,.439,.333,5.963,.476,.106,a.oak)
    k.box(0,.856,.336,5.963,.773,.092,a.oak,[.119,0,0])
    k.box(0,1.245,.38,5.964,.027,.109,a.walnut)
    k.block(0,.248,-.041,5.962,.496,.889,'banquette')
    k.block(0,.826,.291,5.962,.876,.244,'banquette-back')
    k.group(0,0,-.445,pi,q=>{
      q.box(0,.113,.002,5.941,.019,.006,a.iron)
      for(const u of [-2.902,-1.489,0,1.489,2.902]){
        q.box(u,.248,.004,.021,.292,.009,a.trim)
        for(const y of [.144,.349])screw(q,u,y,.009,.004)
      }
      q.print(-.729,.191,.0012,.417,.112,rub[1],0,glaze)
      nicks(q,-2.77,.242,.0006,.151,783,a.ash)
    })
    for(let i=0;i<4;i++){
      const x=(i-1.5)*1.49
      skin(k,[x,.391,-.129],[[1.433,.641,.069,0],[1.476,.731,.073,.027],[1.479,.735,.074,.081],
        [1.469,.724,.071,.104],[1.326,.614,.104,.13],[1.1,.477,.123,i===2?.107:.119]],colours[i])
      skin(k,[x,.391,-.129],[[1.479,.735,.074,.081],[1.482,.741,.076,.085],[1.478,.736,.074,.092]],
        small(i===1?a.teal:a.lake),up,3,false)
      buttoned(k,x,i)
    }
  })
}
