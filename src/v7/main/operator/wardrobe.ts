import * as T from 'three'
import {brass,cloth,hair,head,jacket,leather,left,metal,pi,right,rubber,skin,sleeve,sole,torso,webbing,type Tailor} from './tailor'
const {sin,cos,exp,abs,pow,sign,max}=Math
const cotton=0x6d7367,facing=0x545b54,cord=0x353b35,denim=0x424744,trim=0x36342f,hide=0x553f30,bronze=0x886c47
const forms=(x:number,d:number)=>sign(x)*pow(abs(x),d)
const sides=[-1,1]
type Ring=[number,number,number,number?,number?]

// The head is offset to put the right eye at the eyecup. The chin stays
// behind the left hand even at the close end of the zoom.
function portrait(g:Tailor){
  const {low,loops,oval,sweep}=g
  g.set(head)
  const dark=0x38291f,complexion=0xaa7253
  const skull:Ring[]=[
    [-.129,.025,.027,-.062,.42],[-.119,.045,.046,-.052,.72],
    [-.097,.064,.068,-.025,.84],[-.072,.074,.081,-.016,.92],[-.056,.077,.088,-.009,.95],
    [-.048,.078,.091,-.007,.83],[-.039,.082,.093,-.005,.93],[-.029,.083,.096,-.003,.91],
    [-.013,.084,.098,-.001,.88],[.004,.082,.096,.004,.65],[.018,.083,.096,.004,.5],
    [.028,.089,.104,.003,.69],[.038,.089,.106,.004,.46],[.068,.086,.098,.007,.31],
    [.098,.061,.071,.004,.24]]
  loops(skull.length,low?14:22,complexion,skin,(i,t,p,c)=>{
    const [y,r,d,z,occ]=skull[i]
    const x=r*forms(sin(t),.88),b=cos(t)
    let depth=d*forms(b,.81)+(z||0)
    if(b<0){
      depth+=.008*exp(-pow((abs(x)-.034)*52,2)-pow((y-.017)*74,2))
      depth-=.006*exp(-pow((abs(x)-.043)*31,2)-pow((y+.009)*57,2))
    }
    if(y<-.049)c.multiplyScalar(.69)
    p.set(x,y+max(0,b-.25)*.039,depth)
    return occ
  })
  const nose:Ring[]=[[-.035,.007,.006,-.102],[-.026,.016,.013,-.109],[-.018,.012,.017,-.11],
    [.003,.01,.009,-.101],[.021,.013,.006,-.099],[.034,.011,.004,-.096]]
  loops(nose.length,low?7:10,0xac6f50,skin,(i,t,p)=>{
    const [y,r,d,z]=nose[i]
    p.set(r*sin(t),y,d*cos(t)+(z||0))
    return i===0?.4:.74
  })
  for(const s of sides){
    oval([s*.086,-.013,.006],[.013,.031,.018],0xa36247,skin,[.25,0,s*-.103])
    oval([s*.096,-.014,.002],[.004,.018,.011],0x764433,skin)
    oval([s*.014,-.028,-.104],[.009,.008,.01],0x92563d,skin)
    oval([s*.035,.014,-.089],[.018,.004,.005],0x744631,skin,[0,-s*.31,-s*.1])
    sweep([[.016*s,.028,-.098,.003],[.037*s,.027,-.096,.004],[.057*s,.022,-.086,.002]],[0,0,-1],dark,hair,5)
    oval([s*.079,.009,-.025],[.009,.026,.023],dark,hair)
  }
  oval([0,-.054,-.098],[.024,.0035,.004],0x6f4032,skin)
  // Cropped hair around both ears, a stitched six-panel cap and curved
  // peak. Keep the brim behind the microphone shoe.
  const crown:Ring[]=[[-.076,.065,.044,.049],[-.05,.086,.067,.04],[-.006,.092,.084,.029],[.055,.094,.091,.026]]
  loops(crown.length,low?12:20,dark,hair,(i,t,p)=>{
    const [y,r,d,z]=crown[i]
    p.set(sin(t)*r,y+max(0,-cos(t))*.049,(z||0)+d*cos(t))
  })
  const cap:Ring[]=[[.024,.095,.112,.009,.55],[.041,.099,.115,.006,.9],[.055,.101,.115,.008,.79],
    [.066,.101,.115,.009,.99],[.09,.097,.106,.012],[.113,.084,.088,.013],
    [.131,.067,.065,.014],[.139,.046,.041,.014],[.143,.009,.009,.014]]
  loops(cap.length,low?18:30,0x393e38,cloth,(i,t,p)=>{
    const [y,r,d,z,occ]=cap[i],fold=1-.021*cos(6*t)
    p.set(sin(t)*r*fold,y-cos(t)*max(.0,.011-.0015*i),d*cos(t)*fold+(z||0))
    return occ
  })
  oval([0,.143,.013],[.009,.005,.009],trim,cloth)
  loops(5,low?14:24,0x303631,webbing,(i,t,p)=>{
    const x=.096*sin(t),z=.072*cos(t)-.103
    p.set(x,.045+.02*(z+.17)-1.96*x*x+i*.0017,z)
    return i<2?.48:.91
  })
  for(const s of sides)oval([.081*s,.094,-.044],[.003,.003,.003],0x181a18,brass)
}

// Gathered cloth is cut in its own metric cross-section. At elbows and
// knees several shared loops fan out around the calculated hinge.
function limbs(g:Tailor,s:number){
  const {low,loops}=g
  const arm=s<0?left:right
  const bias=.74*s
  const coats:Ring[]=[
    [-.218,.027,.033],[-.171,.06,.057],[-.04,.084,.084],[.078,.084,.089],
    [.24,.072,.079],[.412,.071,.074],[.487,.076,.073],[.544,.069,.068],
    [.611,.074,.074],[.717,.069,.066],[.762,.073,.071],[.824,.068,.066],
    [.903,.066,.069],[.941,.068,.066],[.972,.067,.066],[1,.063,.064],
    [1.028,.065,.066],[1.06,.068,.067],[1.12,.067,.065]]
  const arms:Ring[]=[
    [.12,.067,.065],[.186,.063,.062],[.246,.069,.063],[.294,.057,.057],
    [.396,.06,.06],[.464,.061,.057],[.527,.055,.056],[.6,.058,.06],
    [.63,.055,.052],[.679,.059,.058],[.717,.047,.052],[.748,.049,.047],
    [.777,.054,.052],[.806,.048,.048],[.831,.038,.041]]
  const upper:Ring[]=[
    [-.048,.068,.075],[.02,.088,.093],[.082,.092,.099],[.144,.095,.102],
    [.192,.096,.105],[.241,.097,.107],[.299,.098,.107],[.366,.096,.106],[.428,.092,.101],[.51,.09,.095],[.61,.084,.096],
    [.658,.087,.093],[.74,.083,.091],[.814,.076,.088],[.9,.078,.081],
    [.953,.075,.079],[1,.076,.083],[1.034,.08,.084],[1.074,.076,.081],[1.12,.073,.078]]
  const lower:Ring[]=[
    [.12,.073,.078],[.146,.075,.083],[.203,.07,.074],[.25,.076,.084],
    [.35,.077,.08],[.51,.067,.071],[.631,.064,.066],[.755,.061,.065],
    [.816,.067,.067],[.862,.059,.059],[.91,.069,.074],[.99,.064,.066],
    [1.036,.068,.064],[1.047,.059,.055]]
  function tube(bands:Ring[],bone:number,arm:boolean,joint:boolean){
    g.set(bone)
    const freq=arm?28:35
    loops(bands.length,low?11:arm?18:15,arm?cotton:denim,sleeve,(i,t,p,c)=>{
      const [h,r,d]=bands[i],fold=joint?max(0,1-abs(h-.964)*3):max(.13,1-abs(h-.24))
      const ridge=sin(t*3+h*4+bias)+.56*sin(t*6-h*8)
      const fan=cos(h*freq+sin(t+bias)*2.27+2.02*t+bias)
      const join=joint?i===bands.length-1:i===0
      const ripple=join?1+.014*cos(3*t+bias):1+.034*ridge+.078*fold*fan
      const inside=join?.24*max(0,-cos(t)):joint?max(0,h-.77)*max(0,-cos(t)):max(0,.38-h)*max(0,-cos(t))
      const j=joint&&i>bands.length-8||!joint&&i===0
      const y=j?h:h+.012*sin(3*t-5*h)+.008*fan
      p.set(r*sin(t)*ripple,y,d*cos(t)*ripple*(1-.49*inside))
      if(!arm&&sin(t)*s<-.8)c.multiplyScalar(.74)
      const gather=1-.107*(1-fan)*fold
      return gather*(1-.71*inside)
    },joint?'start':'end',joint?i=>max(0,(i-(bands.length-7))/6):undefined)
  }
  tube(coats,arm,true,true)
  tube(arms,arm+1,true,false)
  const cuff:Ring[]=[[.794,.036,.037],[.811,.046,.048],[.828,.046,.045],[.843,.041,.041],
    [.939,.04,.036],[.957,.037,.034],[.967,.032,.03]]
  loops(cuff.length,low?10:16,cord,webbing,(i,t,p)=>{
    const [y,x,z]=cuff[i]
    p.set(x*sin(t),y,z*cos(t))
    return i<=1?.46:i===2?.87:1
  })
  const wrist:Ring[]=[[.886,.028,.027],[.978,.031,.026],[1.035,.028,.022],[1.08,.017,.018]]
  loops(wrist.length,low?9:13,0xb68c74,skin,(i,t,p)=>{
    const [y,x,z]=wrist[i]
    p.set(x*sin(t),y,z*cos(t))
    return i<=1?.53:.81
  })
  tube(upper,arm+2,false,true)
  tube(lower,arm+3,false,false)
  shoe(g,s,arm+4)
}

function shoe(g:Tailor,s:number,bone:number){
  const {low,loops,box}=g
  g.set(bone)
  type Row=[number,number,number,number]
  function last(rows:Row[],tint:number,kind:number){
    loops(rows.length,low?11:18,tint,kind,(i,t,p)=>{
      const [y,r,fore,aft]=rows[i]
      const z=fore+(aft-fore)*(.5+.5*forms(cos(t),.74))
      const toe=max(0,-z-.098)
      const arch=exp(-pow((z+.023)*32,2))
      p.set(forms(sin(t),.78)*r*(1-arch*(sin(t)*s<0?.16:.05))-1.14*toe*toe*s,
        y+toe*toe*1.37+arch*.005,z)
      return y<-.075?.52:1
    })
  }
  last([[-.083,.055,-.192,.074],[-.08,.062,-.198,.077],[-.064,.062,-.198,.077],
    [-.057,.063,-.199,.079],[-.053,.061,-.196,.077]],0x252320,rubber)
  last([[-.054,.061,-.196,.077],[-.049,.062,-.197,.078],[-.044,.058,-.194,.074]],0x76533b,leather)
  last([[-.046,.057,-.191,.072],[-.029,.057,-.184,.068],[-.019,.055,-.173,.067],
    [-.003,.051,-.142,.065],[.007,.05,-.116,.063],[.032,.05,-.083,.062],
    [.069,.056,-.064,.06],[.094,.056,-.059,.061]],hide,leather)
  for(let i=0;i<4;i++){
    box([0,.014+.012*i,-.115+.012*i],[.066,.006,.006],0x2b2822,webbing,0,[0,.17*(i%2-.5),0])
  }
  // The floor receives an additional narrow contact only in a vertical
  // mirror. It lifts and fades with the same ankle as the tread.
  g.put(new T.PlaneGeometry(.428,.592),0x0c0a08,sole,[0,-.083,-.057],[-pi/2,0,0])
}


export function wardrobe(g:Tailor){
  const {low,loops,box,oval,sweep}=g
  const rings:Ring[]=[[-.126,.205,.145,.003,.56],[-.119,.222,.163,.002,.78],
    [-.102,.224,.164,.002,.98],[-.069,.222,.166,.001,.9],[-.049,.216,.154,.001,.68],
    [-.031,.222,.167,.002],[.024,.217,.152,.004],[.101,.207,.141,-.003],
    [.187,.203,.14,.002],[.238,.209,.146,-.005],[.291,.196,.133,.001],
    [.436,.201,.139,-.004],[.573,.212,.15,-.005],[.704,.224,.159,-.004],
    [.836,.23,.152,-.003],[.953,.229,.144,.003],[1.046,.226,.126,.008],
    [1.129,.171,.112,.009],[1.169,.128,.109,.009],[1.222,.126,.111,.009],
    [1.287,.13,.108,.012],[1.299,.126,.102,.013],[1.302,.096,.082,.012,.51]]
  g.set(torso)
  function clothPoint(i:number,t:number,p:{set:(x:number,y:number,z:number)=>unknown},tape=0){
    const [y,r,d,z,occ]=rings[i]
    const warp=sin(4*t+y*5)+.6*sin(5*t-y*9.7)
    const ripple=1+.028*warp+.022*sin(11*t+sin(y*5))
    const rippleY=.014*cos(2*t+7*y)+.008*sin(5*t-y*9)
    const fitted=i<=6?.64+.06*max(0,i-2):1
    p.set((r*ripple+tape)*forms(sin(t),fitted),y+rippleY,(d*ripple+tape)*forms(cos(t),fitted)+(z||0))
    return occ
  }
  loops(rings.length,low?20:32,cotton,jacket,(i,t,p,c)=>{
    if(i<4||i>=17)c.setHex(facing)
    if(i>20)c.setHex(cord)
    return clothPoint(i,t,p)
  })
  oval([0,1.222,0],[.093,.271,.087],0x2e302b,webbing)
  // Put a vertex on the centre front of every row. At the old odd
  // segment count the straight zip would disappear into adjacent folds.
  loops(20,6,trim,webbing,(i,t,p)=>{
    const occ=clothPoint(i,pi,p)
    p.x=-.009*sin(t)
    p.z-=.0025+.003*cos(t)
    return occ
  })
  box([0,.793,-.159],[.015,.057,.014],bronze,brass,.003)
  box([.002,.758,-.167],[.011,.056,.006],0x86775a,metal,0,[.15,0,.19])
  // Shoulder strap travels over the actual shape of the chest. The rigid
  // buckle sits on the outer face and the strap disappears into the pouch.
  loops(19,8,0x322f28,webbing,(i,t,p)=>{
    const a=-1.33+2.33*((rings[i][0]+.126)/1.295)
    return clothPoint(i,pi-a+.111*forms(sin(t),.53),p,.014+.005*forms(cos(t),.52))
  })
  if(!low){
    // The keeper is skewed in local space to stay square after the torso
    // bone applies its length. The centre bar crosses both webbing layers.
    const rim:[number,number,number,number][]=[
      [-.034,.629,-.168,.003],[-.001,.565,-.164,.003],
      [.03,.626,-.167,.003],[.001,.688,-.173,.003],[-.034,.629,-.168,.003]]
    sweep(rim,[0,0,-1],bronze,brass,6)
    sweep([[-.017,.659,-.169,.002],[.014,.595,-.17,.002]],[0,0,-1],bronze,brass,6)
    box([-.106,.603,-.135],[.101,.068,.016],facing,cloth,.005,[.02,.36,.1])
    box([-.099,.574,-.149],[.012,.021,.009],bronze,metal)
  }
  box([-.206,.028,-.039],[.145,.347,.227],0x454337,cloth,.019)
  box([-.219,.036,-.152],[.126,.289,.057],0x3a3931,webbing,.011)
  box([-.217,.189,-.072],[.154,.073,.215],hide,leather,.013,[-.064,0,.081])
  box([-.221,.098,-.185],[.123,.151,.021],hide,leather,.009)
  // Folded gusset, edge cord and press-stud keeper on the tape pouch.
  box([-.226,.025,-.196],[.033,.07,.013],bronze,brass)
  box([-.226,.025,-.204],[.017,.056,.006],trim,leather)
  oval([-.226,.015,-.207],[.0058,.014,.0028],0xbaa27b,brass,[0,0,0],7)
  for(const s of sides){
    const x=-.217+s*.055
    sweep([[x,.197,-.158,.002],[x,.163,-.19,.002],[x,.134,-.196,.002],
      [x,.072,-.196,.002],[x,.032,-.194,.002]],[-s,0,0],0x79543b,leather,5)
    oval([x,.054,-.196],[.003,.007,.002],bronze,brass,[0,0,0],6)
    box([-.279,.012,-.045+s*.048],[.007,.293,.005],trim,webbing)
  }
  if(!low){
    sweep([[-.281,.149,-.132,.002],[-.283,-.108,-.132,.002],[-.283,-.133,-.121,.002],
      [-.283,-.133,.039,.002],[-.283,-.111,.056,.002],[-.283,.141,.056,.002]],
      [-1,0,0],0x77573f,leather,6)
    box([-.282,.098,-.046],[.007,.108,.111],0x4d382a,leather)
  }
  for(const s of sides)limbs(g,s)
  portrait(g)
}
