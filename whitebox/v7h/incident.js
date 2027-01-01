// The night shift only has one way in. Its crash bars always work from inside.
export function incident(r,b){
  const X=r.w/2,Z=r.d/2,H=r.h, opening=r.doors.find(d=>d.o==='hall')
  const sx=opening.x-r.x
  const sides=[-1,1]
  // Keep both the west egress and the run to the south wall unobstructed.
  for(let i=0;i<9;i++){
    const x=-X+1.03+i*1.444,z=-Z+.62
    if(i===5){
      // The cabinet changes into a back door after the wet footprints
      // fade. Its replacement has the same blue finish as the threshold.
      b.animate('residue',c=>{
        c.box(x,1.18,z+.39,1.33,2.36,.09,0x1d434b)
        c.box(x,1.24,z+.464,1.12,2.19,.062,0x29818f)
        c.box(x,1.81,z+.51,.54,.3,.045,'dark')
        c.box(x,.95,z+.56,.87,.075,.086,'brass')
        c.box(x,2.41,z+.43,1.39,.08,.16,0xffb155)
        c.box(x,.042,z+.66,1.22,.042,.5,'brass')
      },(g,p)=>g.visible=p>.54)
      b.animate('residue',c=>{
        c.box(x,1.258,z,1.398,2.49,.86,'stone')
        for(let j=0;j<4;j++){
          const y=.44+j*.578
          c.box(x,y,z+.445,1.33,.529,.064,'white')
          c.box(x,y-.06,z+.5,.38,.066,.058,'steel')
          c.box(x,y+.1,z+.487,.29,.11,.027,j===2?'red':'stone')
        }
      },(g,p)=>g.visible=p<=.54)
      continue
    }
    b.box(x,1.258,z,1.398,2.49,.86,'stone')
    b.box(x,.1,z,1.39,.15,.9,'steel')
    for(let j=0;j<4;j++){
      const y=.44+j*.578
      b.box(x,y,z+.445,1.33,.529,.064,'white')
      b.box(x,y-.06,z+.5,.38,.066,.058,'steel')
      b.box(x,y+.1,z+.487,.29,.11,.027,'stone')
    }
  }
  for (const x of [-4.75,-1.81]){
    const z=Z-1.02
    b.box(x,.44,z,2.74,.87,1.18,'stone')
    b.box(x,.871,z,2.9,.105,1.28,'white')
    b.box(x,1.465,z+.48,2.88,1.1,.097,'steel')
    for(let j=0;j<4;j++)b.box(x,1.025+j*.327,z+.17,2.82,.058,.62,'white')
    for(let j=0;j<6;j++){
      b.box(x-1.363+j*.546,1.516,z+.158,.064,1.04,.643,'stone')
      for(let k=0;k<3;k++){
        const height=.053+((k+j*2)%4)*.045
        if(j<5&&(k!==1||j%2===0))b.box(x-1.092+j*.546,1.058+height/2+.327*k,z+.061,.422,height,.57,'chalk',.051*(k-j))
      }
    }
    b.box(x-.43,.947,z-.44,.44,.039,.346,'chalk',-.14)
  }
  // Two wire mail trolleys returned to their bay, one still carrying packets.
  for(let j=0;j<2;j++){
    const x=X-1.57,z=1.83-1.7*j
    for (const s of sides)for(const t of sides){
      b.cyl(x+s*.91,.11,z+t*.383,.093,.195,'dark')
      b.cyl(x+s*.98,.692,z+t*.458,.04,.979,'steel')
    }
    b.box(x,.23,z,2.04,.095,.99,'steel')
    for(let i=0;i<=2;i++){
      const y=.395+i*.382
      for(const s of sides){
        b.box(x,y,z+s*.461,1.99,.047,.044,'steel')
        b.box(x+s*.985,y,z,.044,.047,.95,'steel')
      }
    }
    for(let i=0;i<j*3;i++){
      b.box(x-.58+i*.58,.658,z,.56,.77,.83,i===1?'white':'stone')
      b.box(x-.58+i*.58,1.05,z,.106,.024,.837,'white')
    }
  }
  // Push out only, with the panic hardware on the sorting room side.
  for(const s of sides) b.animate('escape',c=>{
    c.box(0,1.14,-s*.514,.094,2.246,1.019,'stone')
    c.box(.068,1.19,-s*.52,.047,2.08,.92,'white')
    c.box(.102,1.731,-s*.52,.043,.61,.496,'steel')
    c.box(.13,1.731,-s*.52,.03,.49,.395,'glass')
    c.box(.147,1.037,-s*.52,.094,.21,.899,'dark')
    c.box(.215,1.047,-s*.52,.128,.153,.782,'deep')
  },(g,p)=>{
    g.position.set(r.l,0,r.z+s*1.03)
    g.rotation.y=s*p*1.48
  })
  // The absent baseboard is the tell. Hide the whole
  // panel within the footprint of the wall as the last light goes out.
  b.animate('phase',c=>{
    c.box(sx,H/2,Z,2.4,H,.2,'white')
    c.box(sx,H-.024,Z,2.4,.065,.215,'chalk')

  },(g,p)=>{
    g.scale.y=Math.max(.001,1-Math.max(0,(p-.48)/.43))
    g.visible=p<.91
  })
  let leaving=false
  b.animate('departure',()=>{},(_,x)=>{leaving=!!x})
  const red=0xd3452c
  // No ceiling in section. Keep the six corridor lights on the cut face.
  for(let i=0;i<6;i++){
    const u=-3.333+4.3333*i-r.x+(i===3?-1.4:0)
    const d=2.4-r.z
    b.box(u,1.185,d,1.17,.093,.25,'steel')
    b.box(u,1.241,d,1.02,.032,.169,'chalk')
    b.animate('phase',l=>l.box(u,1.267,d,1.03,.03,.174,red),(g,p)=>g.visible=p>.07+i*.13)
  }
  for(let j=0;j<2;j++)b.box(8.7-r.x+.064*j,.031,1.2-r.z,.028,.012,2.2,0xac9e7b)
  b.box(-1.6,.949,Z-1.45,.367,.044,.25,'brass',.09)
  b.box(-1.6,.977,Z-1.45,.324,.017,.215,'chalk',.09)
  b.box(-1.49,.992,Z-1.4,.083,.014,.051,'red',.09)
  b.animate('phase',c=>{
    for(const s of sides){
      c.box(sx+1.213*s,1.581,Z,.078,3.16,.23,red)
      c.box(sx+1.213*s,.052,Z+1.772,.069,.053,3.536,red)
    }
    for(let i=0;i<3;i++)c.box(sx,.036,Z+.24*i,2.34,.017,.064,red)
  },(g,p)=>{g.visible=p>.68})
  // A sequence of low emergency lights marks the disturbance along the hall.
  for(let i=0;i<6;i++)b.animate('phase',c=>{
    for(const s of sides){
      const x=8.75-r.x+i*2.02,z=1.2-r.z+s*.986
      c.box(x,.043,z,1.78,.039,.084,red)
      if((s>0&&i>=2)||(s<0&&(i===0||i>=5)))c.box(x,.49,z+s*.135,1.72,.23,.039,red)
    }
  },(g,p)=>{g.visible=p>.073+i*.13})
  // Broken silhouette, bent forward, arms below the knees. The figure travels
  // eastward ahead of the temporary gap rather than blocking the crossing.
  b.animate('phase',c=>{
    const ink=0x202428
    function limb(radius,points){
      for(let i=1;i<points.length;i++){
        c.rod(...points[i-1],...points[i],radius,ink)
        c.ball(...points[i],radius*1.015,ink)
      }
    }
    limb(.109,[[0,1.25,0],[-.068,1.564,0],[-.01,1.936,0],[.124,2.226,0]])
    limb(.169,[[.044,1.897,0],[.122,2.115,0],[.168,2.178,0]])
    limb(.088,[[.14,2.16,0],[.28,2.437,0],[.418,2.481,0]])
    limb(.151,[[.489,2.46,.015],[.454,2.583,0]])
    for(const s of sides){
      const hip=[.034,1.328,s*.108],knee=[.154+s*.145,.716,s*.138],foot=[-.115+s*.319,.092,s*.11]
      limb(.081,[[.03,1.312,0],hip,knee])
      limb(.062,[knee,foot,[foot[0]+.189,.078,foot[2]]])
      const shoulder=[.124,2.204,s*.294],elbow=[-.125-s*.11,1.434,s*.425],wrist=[.146-s*.289,.62,s*.42]
      limb(.087,[[.16,2.229,0],shoulder,elbow])
      limb(.055,[elbow,wrist,[wrist[0]+.026,.497,s*.393]])
      for(let i=0;i<3;i++)limb(.018,[[wrist[0],.53,s*.401],[wrist[0]+i*.051,.316+i*.034,s*.371]])
    }
  },(g,p)=>{
    g.name='night-porter';g.visible=leaving?p>.63:p>.038
    g.scale.y=Math.min(1,p*5)
    g.position.set(leaving?17.8+(1-p)*2:10+7.8*p,.02,1.2)
  })
}
