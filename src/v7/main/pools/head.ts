import * as T from 'three'

const {abs,cos,sin,sqrt,max,min,PI,exp}=Math
const sq=(x:number)=>x*x
const bell=(x:number,y:number)=>exp(-x*x-y*y)
function fade(a:number,b:number,y:number){
  const t=max(0,min(1,(y-a)/(b-a)))
  return t*t*(3-2*t)
}

// Stations from the V7H effigy, resampled with Hermite tangents. The cheek,
// lids, nose, lips, ears and curls share a single skin. No intersecting
// eyeballs or separate nose cone are visible when diving alongside it.
const profile=[
  [-4.45,.39,.93,.73],[-4.38,.85,1.45,.75],[-4.05,1.62,2.32,.5],
  [-3.4,2.15,2.66,.28],[-2.4,2.73,2.8,.11],[-1.6,2.98,2.96,.1],
  [-.81,3.30,3.13,.05],[0,3.51,3.35,0],[.65,3.55,3.23,0],
  [1.12,3.51,3.18,0],[1.6,3.46,3.36,0],[2.12,3.4,3.38,0],
  [3.48,3.18,3.22,-.21],[4.58,2.74,2.82,-.35],[4.98,1.48,1.92,-.61]
]
function sample(y:number,i:number,k:number){
  const a=profile[max(0,i-1)],b=profile[i],c=profile[i+1],d=profile[min(i+2,profile.length-1)]
  const h=c[0]-b[0],u=(y-b[0])/h
  const sa=(c[k]-a[k])/(c[0]-a[0]),sb=(d[k]-b[k])/(d[0]-b[0])
  return b[k]+(c[k]-b[k])*u*u*(3-2*u)+h*u*(1-u)*((1-u)*sa-u*sb)
}
function fracture(a:number){
  const edge=3.44+.9*cos(a-.31)+.53*cos(2*a)-2.1*max(0,1-abs((a+.66)/.53))
  return min(4.92,max(1.425,edge+.19*sin(13*a)+.084*sin(31*a-.53)+.107*sin(41*a+.763)))
}

function features(x:number,y:number){
  const ax=abs(x),u=ax-1.335
  // Inclined zygoma, hollow under the temples and a slight asymmetry in
  // the brow. Classical uncarved eyes are defined by the actual lid edges.
  let z=.302*bell((ax-1.674)/1.13,(y+.31-.17*u)/.784)
    -.197*bell((ax-2.29)/.517,(y+1.202)/.796)
    -.222*bell((ax-2.735)/.635,(y-.768)/.893)
  if(y> -1.65){
    const cheek=z
    const mid=.482+.058*u+.014*x
    const t=y-mid,q=u/.921,c=max(0,1-q*q),rim=c**.68
    const upper=.344*rim,lower=-.251*rim
    const corner=fade(0,.31,c)
    z-=.473*bell(u/1.072,(t-.11)/.614)
    z+=.379*bell(u/.864,t/.449)
    z+=.147*corner*bell((t-upper)/.088,u/1.36)
      +.078*corner*bell((t-lower)/.087,u/1.28)
      -.097*corner*bell((t-upper-.142)/.069,u/1.17)
      -.076*corner*bell((t-upper+.065)/.056,u/1.13)
      -.034*corner*bell((t-lower-.083)/.047,u/1.24)
    const brow=1.271+.188*cos(u*2.12)+.026*x-.066*u
    z+=.328*bell((u+.163)/1.177,(y-brow)/.289)
    z+=.112*bell((u-.181)/.903,(t+.49)/.194)
    z-=.072*bell((u+.863)/.096,t/.113)
    z=cheek+(z-cheek)*fade(-1.65,-1.015,y)
  }
  if(ax<1.74){
    // A long bridge, soft transition into the forehead, wing creases, two
    // recessed nostrils and the subtle break on the tip of the stone nose.
    const nose=fade(-1.598,-1.089,y)*(1-fade(.49,1.601,y))
    const width=.388+.132*fade(-.18,-1.2,y)
    z+=nose*(.42+.374*fade(1.06,-.947,y))*exp(-sq(x/width))
    z+=.195*bell(x/.438,(y-.953)/.741)
    z+=.236*bell(x/.409,(y+1.132)/.338)
    z+=.314*bell((ax-.449)/.227,(y+1.279)/.239)
    z-=.181*bell((ax-.312)/.15,(y+1.411-.131*ax)/.077)
    z+=.138*bell(x/.128,(y+1.447)/.173)
    z-=.059*bell((ax-.645)/.078,(y+1.307)/.197)
    z-=.066*bell((x+.253)/.078,(y+.968)/.123)
  }
  if(y<.14){
    const cheek=z
    const seam=-2.257-.038*sq(x)+.039*exp(-sq(x/.174))-.006*x
    const a=y-seam,weight=exp(-sq(x/.938))
    z+=.356*bell(x/1.328,(y+2.05)/.853)
    z+=.043*bell((ax-.143)/.092,(y+1.749)/.227)
    z-=.067*bell((ax-.752+.48*(y+1.651))/.108,(y+1.905)/.443)
    // Cupid's bow, lower lip, mouth slit and chin crease.
    z+=weight*(.176*exp(-sq((a-.118-.035*cos((ax-.25)*7))/.106))
      +.238*exp(-sq((a+.178)/.145))-.163*exp(-sq(a/.054)))
    z-=.082*bell((ax-1.014)/.169,a/.158)
    z-=.095*bell(x/.742,(y+2.795)/.126)
    z+=.351*bell(x/.894,(y+3.33)/.491)
    z=cheek+(z-cheek)*(1-fade(-.47,.14,y))
  }
  return z
}

export function head(){
  const pos:number[]=[],idx:number[]=[],crown:number[]=[],cap:number[]=[]
  const n=160,ny=132
  for(let i=0;i<n;i++){
    // More stations in front of the face than behind the cut stone.
    const u=2*i/n-1,a=1.421*u+(PI-1.421)*u**5
    const cs=cos(a),sn=sin(a),front=max(0,cs),top=fracture(a)
    const scalp=.243+2.017*front**1.875+.106*sin(a*11.4)+.164*cos(a*5.34)
      -.327*exp(-sq((a-.062)/.173))+.483*exp(-sq((abs(a)-1.42)/.367))
    let k=0
    for(let j=0;j<=ny;j++){
      let y=j<16?-4.45+j*(1.61/16):j<98?-2.84+(j-16)*(4.234/82):1.394+(j-98)*(top-1.394)/34
      while(k+2<profile.length&&profile[k+1][0]<y)k++
      const width=sample(y,k,1),depth=sample(y,k,2),offset=sample(y,k,3)
      let x=width*sn,z=depth*cs+offset
      if(cs>.194)z+=features(x,y)*fade(.194,.614,cs)
      let swell=0
      if(abs(a)>1.06&&abs(a)<1.978&&y<1.313&&y> -1.527){
        const d=(abs(a)-1.523)*3.38+.117*y
        const e=sqrt(sq(d/.523)+sq((y+.071)/1.024))
        swell+=.362*bell(d/.609,(y+.12)/1.04)+.193*exp(-sq((e-.82)/.134))
          -.126*bell(d/.31,(y+.147)/.55)+.211*bell((d+.134)/.229,(y+.862)/.349)
          +.124*bell((d-.155)/.12,(y-.061)/.488)
      }
      if(y>scalp-.232){
        // Deep carved waves sweep from the parting. Secondary grooves wind
        // around the primary curl rather than meeting at a spherical joint.
        const h=y-scalp,side=a>0?1:-1
        const phi=13*a+side*(1.516*sin(h*2.831+.433*cos(6*a))-.48*h)+.53*sin(7*a)
        const mound=.5+.5*cos(phi)
        const strands=.023*cos(3*phi+.67*sin(4*h))+.011*cos(5*phi-.39)
        const root=fade(-.232,.219,h)
        const ledge=.104*exp(-sq((h-.104)/.241))
        swell+=root*(.172+.317*mound**.736+strands+ledge)
        swell-=.067*exp(-sq((h+.117)/.076))
        y+=.047*root*sin(2*phi+.77)
      }
      // Material missing down one temple, the cheek and part of the chin.
      const crack=abs(x-(-1.047+.142*sin(6*y)+.246*(2.46-y)))
      if(cs>0)swell-=.082*bell(crack/.09,(y-2.25)/1.019)
        +.065*bell((x-1.507-.095*sin(7.8*y))/.076,(y+.443)/.744)
        +.176*bell((x+.961)/.436,(y+3.667)/.273)
      swell-=.121*fade(top-.119,top,y)
      const dx=.013*sin(6.12*x+1.78*y)+.012*cos(8.47*z+3.09*x)
      x+=sn*swell+dx
      z+=cs*swell+.011*sin(6.315*y-7*x)
      pos.push(x,y+.008*cos(3.424*x+7.411*z),z)
    }
  }
  for(let i=0;i<n;i++){
    const a=i*(ny+1),b=(i+1)%n*(ny+1)
    for(let j=0;j<ny;j++)idx.push(a+j,b+j,b+j+1,a+j,b+j+1,a+j+1)
  }
  // The fractured crown coarsens inwards. Offset each successive set of
  // stations tangentially, so no long triangles converge across the cap.
  for(const end of [0,ny]){
    let previous=crown.length/3
    for(let i=0;i<n;i++){
      const j=(i*(ny+1)+end)*3
      crown.push(pos[j],pos[j+1],pos[j+2])
    }
    let count=n
    for(let ring=1;ring<=(end?5:0);ring++){
      count/=2
      const start=crown.length/3
      for(let i=0;i<count;i++){
        const j=((i*n/count)*(ny+1)+end)*3
        const shift=(.933+1.113*cos(i*26.335+ring*7.39))/count
        const r=1-.174*ring+.059*sin(i*53.15+ring*.771)
        const x=r*pos[j]-shift*pos[j+2],z=r*pos[j+2]+shift*pos[j]
        const chip=.133*sin(x*4.37+z*1.224)+.119*cos(z*5.32-x*.26)+.053*cos(i*.75)
        const h=2.813+.151*x+.265*z+chip
        const y=h+(pos[j+1]-h)*fade(.573,1,r)
        crown.push(x,y,z)
      }
      for(let i=0;i<count;i++){
        const p=previous+i*2,q=previous+((i+1)*2)%(count*2),c=start+i,d=start+(i+1)%count
        cap.push(p,p+1,c,p+1,d,c,p+1,q,d)
      }
      previous=start
    }
    const mid=crown.length/3
    crown.push(0,end?2.834:-4.468,end?-.104:.731)
    for(let i=0;i<count;i++){
      const p=previous+i,q=previous+(i+1)%count
      if(end)cap.push(p,q,mid)
      else cap.push(p,mid,q)
    }
  }
  const transform=new T.Matrix4().makeRotationFromEuler(new T.Euler(-.176,.23,-.155,'YXZ')).setPosition(-2.5,-6.32,-4.25)
  function mesh(p:number[],indices:number[],flat=false){
    const a=new T.BufferGeometry()
    a.setAttribute('position',new T.Float32BufferAttribute(p,3));a.setIndex(indices)
    const g=flat?a.toNonIndexed():a
    g.computeVertexNormals()
    return g.applyMatrix4(transform)
  }
  return {skin:mesh(pos,idx),crown:mesh(crown,cap,true)}
}
