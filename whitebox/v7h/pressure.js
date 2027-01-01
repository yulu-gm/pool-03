// The old shop entrance responds to a laden goods cart. Its contacts are
// offset from the opening so a pedestrian can cross behind the parade figure.
export function pressure(r,b){
  const X=r.w/2,cart=11.3,pad=2.25,start=-6.7,side=[-1,1]
  const ink=0x273133,coal=0x162125,smoke=0x39484b,cream=0xf4dbc0
  const contact=p=>Math.max(0,Math.min(1,(p-.854)/.146))
  const slide=p=>contact(p)**2*(3-2*contact(p))
  b.box(cart,.033,pad,2.18,.024,1.52,'dark')
  b.box(cart,.046,pad,2.08,.024,1.42,0xc39755)
  for(let j=-6;j<=6;j++){
    b.box(cart+j*.15,.063,pad,.068,.012,1.32,0x6f6247)
  }
  for(const s of side){
    b.box(cart+s*.424,.035,(start+pad-.71)/2,.061,.011,pad-.71-start,0xaaa796)
    b.box(cart+s*.424,.035,pad+1.14,.062,.011,.79,0xaaa796)
    b.box(X-.034,1.53,s*2.07,.294,3.06,.164,'steel')
    b.box(X-.155,.048,s*2.1,.32,.065,4.20,'steel')
    b.box(X-.235,2.94,s*2.89,.17,.134,1.71,'steel')
    // Both leaves slide on the public side of the reinforced jambs.
    b.animate('weight',c=>{
      c.box(0,1.538,0,.082,2.85,2.076,'glass')
      for(const u of side)c.box(0,1.53,u*1.009,.14,2.873,.062,'steel')
      for(const y of [.17,2.875])c.box(0,y,0,.148,.148,2.08,'stone')
      c.box(0,1.12,0,.136,.274,2.082,ink)
      c.box(-.074,1.12,-s*.745,.029,.083,.257,'chalk')
    },(g,p)=>g.position.set(r.x+X-.299,0,r.z+s*(1.04+1.968*slide(p))))
  }
  b.box(X-.116,3.109,0,.69,.322,4.52,'stone')
  b.box(X-.261,3.302,0,.407,.071,1.104,ink)
  b.box(X-.461,3.11,0,.067,.224,1.104,ink)
  b.box((cart+X-.42)/2,.026,pad,X-.42-cart,.018,.105,0x816d4e)
  b.animate('weight',c=>{
    c.box(X-.261,3.349,0,.32,.036,.992,'orange')
    c.box(X-.498,3.11,0,.033,.146,.992,'orange')
    c.box((cart+X-.42)/2,.051,pad,X-.42-cart,.028,.079,'orange')
    for(const s of side)c.box(cart+s*1.025,.07,pad,.066,.026,1.441,'orange')
  },(g,p)=>{g.visible=p>.853})

  b.animate('weight',c=>{
    for(const s of side)for(const t of side){
      c.rod(s*.424-.073,.132,t*.385,s*.424+.073,.132,t*.385,.13,coal)
      c.rod(s*.424-.085,.132,t*.385,s*.424+.085,.132,t*.385,.054,'steel')
    }
    c.box(0,.282,0,1.18,.13,1.108,coal)
    c.box(0,.364,0,1.118,.073,1.045,smoke)
    // Irregular vertical folds of the robe taper towards the base.
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9,x=Math.cos(a),z=Math.sin(a)
      c.rod(.423*x,.431,.358*z,.576*x,2.439,.406*z,.129,[ink,smoke,ink,coal][i%4])
    }
    c.rod(0,.411,0,0,2.458,0,.436,ink)
    c.rod(-.505,2.478,0,.505,2.478,0,.275,coal)
    c.box(0,1.822,.486,.356,.14,.058,'stone')
    c.box(0,1.83,.521,.215,.045,.017,'steel')
    const petal=[0x9d4830,0xd28b48,0xf0dbac,0x883b3b,0xc09959]
    for(const s of side){
      c.rod(.55*s,2.464,0,.887*s,1.923,.171,.171,ink)
      c.ball(.887*s,1.923,.171,.187,coal)
      c.rod(.887*s,1.923,.171,s*1.226,2.665,.408,.163,ink)
      c.rod(1.171*s,2.506,.358,s*1.227,2.676,.404,.192,coal)
      c.ball(1.24*s,2.784,.443,.15,0x5d6f4d)
      for(let j=-2;j<=2;j++){
        const x=s*(1.286+j*.095),y=3.046-j*j*.042,z=.437+.027*j
        c.rod(1.24*s,2.749,.437,x,y,z,.042,0x657455)
        c.ball(x,y,z,.055,petal[j+2])
        c.ball((1.24*s+x)*.5,(2.749+y)*.5,z+.055,.069,petal[(j+4)%5])
      }
    }
    // The oversized head leans up and over one shoulder.
    c.ball(0,3.026,.017,.466,coal)
    c.ball(-.065,3.087,.171,.387,0xc48e6b)
    c.ball(-.089,3.096,.228,.334,cream)
    for(let j=-4;j<=4;j++){
      const x=j*.074
      c.rod(x,2.933,.391,x*.871,2.039+Math.abs(x)*1.55+.045*(j%3),.517,.078,j%2?ink:coal)
    }
    for(const s of side){
      for(let j=0;j<6;j++){
        const x=s*(.253+.035*j)
        c.rod(x*.858,3.408-.045*j,.088,x,2.288+.056*j,.354-.045*j,.09,j%2?ink:coal)
      }
      const eye=s*.141-.1,z=.526+s*.037
      c.ball(eye,3.155,z,.084,coal)
      c.ball(eye-.02,3.19,z+.063,.019,'chalk')
      c.rod(eye-s*.086,3.253,z-.014,eye+s*.067,3.284,z-.076,.029,coal)
      c.rod(-.111,2.966,.538,-.09+s*.186,2.921,.435+s*.049,.06,ink)
    }
    c.rod(-.096,3.203,.528,-.156,2.987,.625,.06,0xc79874)
    c.rod(-.202,2.866,.498,-.021,2.866,.55,.038,0x8a4432)
  },(g,p)=>{g.name='trolley-effigy';g.position.set(r.x+cart,.021+Math.min(.049,Math.max(0,(p-.865)*1.34)),r.z+start+(pad-start)*p)})
}
