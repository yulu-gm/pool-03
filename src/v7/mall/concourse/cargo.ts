import { type Joinery,k } from '../../../galleria/kit.ts'
import { obstacle,type Block,type Survey } from '../../shared/space.ts'
import { alloy,bone,both,bronze,coal,enamel,ink,ivory,rivet } from './hardware.ts'

export const gate = { x:7.35, z:5.95, rail:7.051, padX:1.15, padZ:8.20 }

export function freight(g:Joinery,s:Survey) {
  const {x,z,rail,padX,padZ}=gate
  g.group('foam:freight')
  // Real jambs, surface track, top casing and the offset load pad sit
  // outside the public axis. Leaves run in front of the masonry, not in it.
  for(const side of both) {
    const jambZ = z+side*2.07
    s.block(obstacle('cargo-jamb',x-.034,jambZ,.294,.164,3.06))
    g.box(x-.034,1.536,jambZ,.294,3.072,.164,0x726d60,k.steel)
    g.box(x-.179,1.539,jambZ,.02,3.078,.187,alloy,k.stainless)
    g.box(x-.027,1.534,jambZ-side*.083,.247,3.068,.017,coal,k.rubber)
    g.box(rail,.03,z+side*2.076,.256,.06,4.162,0x8b8272,k.steel)
    g.box(rail,.064,z+side*2.076,.042,.01,4.152,ink,k.rubber)
    g.box(rail,2.994,z+side*2.88,.213,.182,2.498,0x625e55,k.steel)
    g.box(rail,2.9,z+side*2.88,.043,.012,2.493,coal,k.rubber)
    g.box(rail,1.554,z+side*4.111,.142,3.04,.078,alloy,k.steel)
    s.block(obstacle('cargo-stop',rail,z+side*4.111,.142,.078,3.01))
    for (let n=0;n<4;n++) {
      const u=z+side*(2.251+n*.58)
      g.box(x-.203,3.081,u,.288,.049,.067,alloy,k.steel)
      g.rod([x-.117,3.234,u],[x-.378,3.103,u],.021,alloy,k.steel,8)
    }
  }
  g.box(x-.116,3.109,z,.69,.322,4.52,0xa29a8a,k.enamel)
  g.box(x-.136,3.289,z,.566,.041,4.55,0x766858,k.steel)
  for(const side of both) {
    g.place(x-.116+side*.35,3.106,z,side*Math.PI/2,()=>{
      g.box(0,0,0,1.323,.268,.066,coal,k.enamel)
      g.sign('cargo:clear',0,.007,.035,1.281,.207,512,96,k.print)
      for(const t of both) {
        g.rod([t*.804,0,.003],[t*.804,0,.056],.08,ink,k.rubber,12,.077,true)
        g.rod([t*.804,0,.057],[t*.804,0,.066],.058,0xa45727,k.glaze,12,.047,true)
        for(const h of [-.084,.084]) rivet(g,t*.633,h,.036,.0067)
      }
    })
  }

  g.group('foam:contact')
  g.box(padX,.012,padZ,2.18,.024,1.52,0x3e3828,k.steel)
  g.box(padX,.029,padZ,2.117,.011,1.459,0x514a31,k.steel)
  g.box(padX,.036,padZ,2.071,.014,1.426,0xaa854b,k.brass)
  for(let j=-6;j<=6;j++)g.box(padX+j*.15,.046,padZ,.062,.009,1.322,0x7f6d47,k.brass,31)
  const length=x-.42-padX
  g.box(padX+length*.5,.006,padZ,length,.012,.105,0x826941,k.brass)
  for(const side of both) {
    const u=padX+side*.424
    for(let i=0;i<23;i++) {
      const v=(i+.5)/23
      g.box(u,.0021,-.75+v*8.21,.049,.003,8.2/23,0x807962,k.trace,16)
    }
    for(const dz of both) {
      g.rod([padX+side*.971,.043,padZ+dz*.626],[padX+side*.971,.052,padZ+dz*.626],
        .022,0x786646,k.steel,6,.02,true)
    }
    for(let j=0;j<12;j++) {
      const u=padX+side*1.051,v=padZ-.628+j*.114
      g.flat(u-.009,u+.009,v-.039,v+.039,.036,0xc79243,k.backup,false,.3)
    }
  }
  // Receiver relays sit behind a glazed inspection cover above the kick strip.
  // The masonry pier between the stop and WINDWARD is 480.5 mm wide.
  // Leave 38 mm on both sides. The back of the case sits at x=7.25.
  const rx=x-.182, rz=z+4.397
  g.place(rx,0,rz,-Math.PI/2,()=>{
    g.box(0,1.503,0,.404,.941,.164,0x4d6861,k.enamel)
    g.box(0,1.512,.086,.37,.884,.025,0x667b72,k.enamel)
    g.box(0,1.61,.107,.314,.408,.019,ink,k.rubber)
    for(const index of [-1,0,1]) {
      const u=index*.094
      g.box(u,1.617,.133,.073,.282,.048,bone,k.laminate)
      g.box(u,1.612,.159,.056,.103,.013,0x453e33,k.enamel)
      for(const t of both)rivet(g,u,1.614+t*.106,.158,.011)
    }
    for(const sign of both) {
      g.box(sign*.153,1.61,.148,.008,.414,.08,0x515349,k.steel)
      g.box(0,1.609+sign*.205,.148,.312,.009,.08,0x515349,k.steel)
      for(const h of [1.128,1.899])rivet(g,.155*sign,h,.1)
    }
    g.box(0,1.609,.18,.299,.401,.009,0x97aeaa,k.glass)
    g.sign('cargo:relay',0,1.256,.103,.289,.14,320,152,k.print)
    g.rod([0,.132,0],[0,1.034,0],.027,alloy,k.steel,9)
    g.rod([0,1.971,0],[0,3.165,0],.028,alloy,k.steel,9)
    g.rod([0,3.165,0],[-.42,3.165,0],.028,alloy,k.steel,9)
    for(const y of [1.027,1.982,3.165])g.rod([0,y-.021,0],[0,y+.021,0],.041,bronze,k.steel,8,.041,true)
    for(const y of [.264,.905,2.056,2.911])g.box(0,y,.017,.13,.052,.058,0x796849,k.steel)
  })
  s.block(obstacle('relay',rx-.053,rz,.27,.404,2.02,1.012))
}

export function leaf(g:Joinery,side:number) {
  // Local X is normal to the glass, Z is the sliding axis.
  const frame=0x627874
  for (const t of both) {
    g.box(0,1.53,t*1.006,.133,2.857,.068,frame,k.enamel)
    g.box(0,1.528,t*.971,.082,2.767,.019,0x3c4039,k.rubber)
    g.box(t*.068,1.53,-side*.995,.017,2.866,.069,alloy,k.steel)
    g.box(.002,2.959,t*.697,.112,.132,.109,0x545551,k.steel)
    g.place(.073*t,1.119,0,t*Math.PI/2,()=>{
      g.box(0,0,0,2.083,.269,.021,enamel,k.enamel)
      g.sign('cargo:stripe',0,0,.012,1.843,.159,576,64,k.print)
      for(const u of both) {
        rivet(g,u*.993,.083,.012)
        rivet(g,u*.993,-.083,.012)
      }
    })
  }
  g.box(0,1.531,0,.016,2.693,1.952,0x8caea9,k.glass)
  g.box(0,.191,0,.14,.193,2.08,0x7e796b,k.steel)
  g.box(0,2.821,0,.143,.128,2.08,frame,k.enamel)
  g.box(0,1.476,0,.047,.042,1.934,bronze,k.brass)
  g.box(0,.296,0,.152,.025,2.08,bronze,k.brass)
}
export const leafZ = (side:number,slide:number) => gate.z + side*(1.04+slide*1.968)
export function doorSolids(blocks:Block[],slide:number) {
  for(const side of both)blocks.push(obstacle('cargo:'+side,gate.rail,leafZ(side,slide),.164,2.08,2.979,.09))
}
