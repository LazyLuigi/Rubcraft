const {sin,cos,PI,atan2,asin,hypot}=Math
const sides=[-1,1], ink=0x1b1824, ivory=0xfff3d9, sun=0xffb528

// The box callback takes XYZ Euler angles. Compose the basis vectors first
// so a wing tip inherits the shoulder roll as well as its own fold.
function rotation(x,y,z) {
  const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z)
  return [c*e,-c*f,d,a*f+b*d*e,a*e-b*d*f,-b*c,b*f-a*d*e,b*e+a*d*f,a*c]
}
function product(a,b) {
  const m=[]
  for(let i=0;i<9;i+=3) for(let j=0;j<3;j++)
    m.push(a[i]*b[j]+a[i+1]*b[j+3]+a[i+2]*b[j+6])
  return m
}
function euler(m) {
  if(Math.abs(m[2])>.9999999) return [atan2(m[7],m[4]),Math.sign(m[2])*PI/2,0]
  return [atan2(-m[5],m[8]),asin(m[2]),atan2(-m[1],m[0])]
}
function joint(draw,x,y,z,rx=0,ry=0,rz=0,scale=1) {
  let m=rotation(rx,ry,rz)
  if(draw.basis){
    const a=draw.basis,u=x*draw.scale,v=y*draw.scale,w=z*draw.scale
    x=draw.x+a[0]*u+a[1]*v+a[2]*w
    y=draw.y+a[3]*u+a[4]*v+a[5]*w
    z=draw.z+a[6]*u+a[7]*v+a[8]*w
    m=product(a,m)
    scale*=draw.scale
    draw=draw.emit
  }
  const angles=euler(m)
  const child=(u,v,w,width,height,depth,color,p=0,q=0,r=0)=>{
    const a=p||q||r?euler(product(m,rotation(p,q,r))):angles
    draw(x+scale*(m[0]*u+m[1]*v+m[2]*w),
      y+scale*(m[3]*u+m[4]*v+m[5]*w),
      z+scale*(m[6]*u+m[7]*v+m[8]*w),
      width*scale,height*scale,depth*scale,color,a[0],a[1],a[2])
  }
  child.basis=m; child.emit=draw; child.scale=scale
  child.x=x; child.y=y; child.z=z
  return child
}

// A segmented neck, tail or leg in its local sagittal plane.
function link(b,x,y,z,dy,dz,w,c,d=w) {
  b(x,y+dy/2,z+dz/2,w,d,hypot(dy,dz)+d*.3,c,-atan2(dy,dz))
}
function eyes(b,x,y,z,w,iris=0xeca231) {
  for(const s of sides) {
    b(s*x,y,z,w*.45,w,w,iris)
    b(s*(x+w*.15),y,z+w*.06,w*.34,w*.76,w*.72,ink)
    b(s*(x+w*.32),y+w*.18,z+w*.28,w*.12,w*.23,w*.21,0xffffff)
  }
}
function neck(b,path,w,c) {
  for(let i=1;i<path.length;i++){
    const [y,z]=path[i-1],[u,v]=path[i]
    link(b,0,y,z,u-y,v-z,w*(1-.23*i/path.length),c)
  }
}

function duck({box,time:t,phase:p,move:m},mandarin=false) {
  const b=joint(box,0,.082+.011*sin(2*t),0,.033*sin(t*1.6))
  const chest=mandarin?0x733559:0x893f24, head=mandarin?0x245d57:0x047451
  b(0,0,-.045,.39,.324,.61,chest)
  b(0,-.035,-.086,.362,.28,.625,mandarin?ivory:0xb8b8b4)
  b(0,.098,-.123,.337,.181,.49,mandarin?0x924335:0x706454)
  b(0,.14,.181,.236,.245,.21,chest)
  if(!mandarin)b(0,.245,.182,.227,.043,.202,ivory)
  const tail=joint(b,0,.07,-.32,.19+.1*sin(t*3),.15*sin(t*4))
  tail(0,0,-.07,.24,.085,.23,ink)
  tail(0,.045,-.086,.154,.04,.21,mandarin?0x377c7a:ivory)
  for(const s of sides) {
    b(.18*s,.04,-.102,.087,.19,.433,mandarin?0xc96422:0xaaa18e,-.13)
    b(.223*s,.058,-.15,.016,.112,.23,ivory,-.15)
    b(.233*s,.063,-.15,.014,.072,.181,mandarin?0x105875:0x3c429c,-.15)
    if(mandarin) {
      b(.164*s,.213,-.206,.054,.299,.227,0xfa7a13,-.39,0,-s*.14)
      b(.168*s,.325,-.282,.061,.099,.149,0xffbb39,-.39)
      for(let j=0;j<2;j++) b(.206*s,.075,.05+j*.053,.03,.175,.026,ivory,.23)
    }
    const foot=joint(b,.117*s,-.104,-.055,.3+s*m*.72*sin(p))
    foot(0,-.09,0,.047,.18,.046,0xe4721a)
    foot(0,-.161,.04,.119,.047,.145,0xff8521)
  }
  const h=joint(b,0,.271,.195,.062*sin(t*2.7),.26*sin(t*1.14))
  h(0,.102,.018,.246,.235,.245,head)
  h(0,.185,.002,.215,.105,.214,mandarin?0x572138:0x025749)
  for(const s of sides){
    if(mandarin){
      h(s*.123,.117,-.012,.025,.113,.256,ivory,.2)
      h(s*.119,.057,-.04,.037,.106,.236,0xe57d26,.43)
      h(s*.087,.207,-.093,.052,.059,.257,0x307574,.21)
    }
    h(s*.04,.088,.186,.018,.012,.026,ink)
  }
  eyes(h,.135,.133,.066,.059,ivory)
  h(0,.048,.186,.144,.063,.176,mandarin?0xf03433:0xffc526,.086)
  h(0,.018,.203,.139,.016,.148,mandarin?0xffab77:0xdf7716,.086)
  h(0,.045,.268,.095,.03,.023,mandarin?ivory:ink)
}

function swan({box,time:t,move:m,phase:p}) {
  const b=joint(box,0,.104+.018*sin(2*t),0)
  b(0,.03,-.08,.64,.438,1.08,0xfffefa)
  b(0,.048,.34,.437,.37,.449,ivory)
  b(0,.189,-.61,.398,.147,.45,ivory,.3,.11*sin(t*2.4))
  for(const s of sides) {
    const wing=joint(b,s*.254,.142,.19,.23+.06*sin(t*1.77),-.13*s,s*.117)
    wing(0,.045,-.353,.22,.33,.764,0xf5ebdf)
    for(let i=0;i<5;i++) wing(s*.096,.067+i*.046,-.2-i*.133,.091,.205,.44,0xfffdf7,.4+i*.06)
    b(s*.139,-.18,.06,.147,.06,.291,0x4a3733,.57+s*m*sin(p))
  }
  const n=joint(b,0,.152,.39,.06*sin(t*1.22),.28*sin(t*.94))
  neck(n,[[0,0],[.15,.162],[.32,.195],[.52,.092],[.75,.062],[.89,.137],[.937,.253]],.18,0xfffdfa)
  const h=joint(n,0,.951,.286,.103+.12*sin(t*1.79))
  h(0,0,.012,.201,.211,.292,0xfffefa)
  h(0,-.019,.15,.197,.126,.078,ink)
  h(0,-.051,.235,.141,.09,.19,0xf8661b,.23)
  h(0,.044,.155,.091,.088,.095,ink)
  h(0,-.081,.331,.115,.049,.043,ink)
  eyes(h,.095,.022,.09,.047,ink)
}

function otter({box,time:t,move:m,phase:p}) {
  const b=joint(box,0,.055+.019*sin(t*2),0,.048*sin(t*1.8))
  b(0,0,0,.369,.337,.801,0x734029)
  b(0,.068,-.12,.333,.244,.648,0x633924)
  b(0,-.053,.276,.316,.291,.294,0xbd8453)
  let tail=joint(b,0,.02,-.358,0,.18*sin(t*2.4))
  for(let i=0;i<5;i++) {
    const w=.207-.034*i
    tail=joint(tail,0,0,i?-.124:0,-.071,.19*sin(p-i*.68)*m)
    tail(0,0,-.067,w,w*.78,.161,0x60351f)
  }
  for(const s of sides) for(const end of sides) {
    const leg=joint(b,s*.153,-.065,.24*end,.5+m*.65*sin(p)*s*end)
    leg(s*.044,-.086,0,.126,.206,.164,0x724121)
    leg(s*.069,-.184,.02,.133,.079,.157,0x482623)
  }
  const h=joint(b,0,.1,.369,.04+.086*sin(t*2.7),.32*sin(t*.97))
  h(0,.053,.077,.376,.291,.291,0x94582f)
  h(0,.15,.053,.307,.157,.228,0x89502d)
  h(0,-.061,.144,.294,.133,.191,0xffd591)
  for(const s of sides) {
    h(s*.175,.16,-.02,.089,.1,.07,0x704126)
    h(s*.18,.158,.018,.049,.061,.017,0xd78f66)
    h(s*.067,-.007,.215,.138,.101,.122,0xffdca9)
    for(let j=-1;j<=1;j++) h(s*.177,-.013+j*.018,.256,.216,.007,.008,ivory,0,s*.14,s*j*.133)
    h(s*.092,.087,.219,.061,.07,.029,ink)
    h(s*.083,.104,.237,.018,.021,.009,ivory)
  }
  h(0,.029,.284,.098,.053,.041,ink)
}

function alligator({box,time:t,phase:p,move:m}) {
  const b=joint(box,0,.054+.014*sin(t*1.5),0)
  b(0,0,-.013,.61,.343,1.18,0x51683b)
  b(0,-.083,0,.62,.152,1.085,0xbbad62)
  for(let i=0;i<6;i++) for(const s of sides)
    b(.127*s,.174,.404-.176*i,.164,.099,.129,i%2?0x475332:0x6b7942)
  let tail=joint(b,0,0,-.56)
  for(let i=0;i<7;i++){
    const w=.496-.066*i
    tail=joint(tail,0,0,i?-.19:0,-.012,.065*sin(t*2-i*.42)+.183*m*sin(p-i*.53))
    tail(0,0,-.1,w,w*.61,.238,0x44583b)
    tail(0,w*.31,-.124,w*.37,.075,.118,0x333e2a,.32)
  }
  for(const s of sides) for(const e of sides){
    const leg=joint(b,.264*s,-.05,.414*e,0,s*e*(.46+.47*m*sin(p)))
    leg(.118*s,0,0,.315,.131,.168,0x526330)
    leg(.241*s,-.076,.123,.119,.136,.359,0x3d5129)
    for(let j=-1;j<=1;j++) leg(.241*s+j*.046,-.102,.327,.036,.048,.11,0xac9f5e)
  }
  const h=joint(b,0,.012,.47,.02*sin(t*2),.135*sin(t*1.31))
  h(0,.034,.207,.506,.214,.467,0x4d6136)
  h(0,.033,.617,.347,.13,.623,0x6c773c)
  h(0,-.093,.565,.363,.094,.712,0xc0ad68,.03+.042*cos(t*1.69))
  for(const s of sides){
    h(s*.144,.145,.266,.164,.12,.231,0x586637)
    h(.1*s,.099,.855,.069,.061,.092,0x384931)
    for(let j=0;j<6;j++) h(s*.175,-.041,.412+.088*j,.035,.092,.032,ivory)
  }
  eyes(h,.217,.154,.316,.094,sun)
}

function turtle({box,time:t,phase:p,move:m},desert=false) {
  const shell=desert?0x99572b:0x223f36,skin=desert?0xc38c4a:0x3e7448
  const scale=desert?.82:.7
  const breath=.007*sin(t*1.92)
  const b=joint(box,0,((desert?.217:.035)+breath)*scale,0,0,0,0,scale)
  const tall=desert?1.52:1
  b(0,.012,0,.591,.128,.709,desert?0xeabc72:0xea5b29)
  b(0,.04,0,.515,.152,.808,shell)
  b(0,.109*tall,0,.564,.153*tall,.666,shell)
  b(0,.184*tall,0,.431,.135*tall,.523,shell)
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
    const a=Math.abs(i)+Math.abs(j),w=a===2?.143:.173
    b(i*.168,(.265-a*.036)*tall,.202*j,w,.06*tall,w*1.14,desert?0xc28841:0x596933,
      j*.21,0,-i*.34)
    b(i*.168,(.302-a*.036)*tall,.202*j,w*.66,.028,w*.68,desert?0x874325:0x243b26,j*.21,0,-i*.34)
  }
  for(const s of sides) {
    for(let j=-2;j<=2;j++) b(.289*s,.055,.13*j,.028,.066,.084,desert?0x80462d:0xf69932)
    for(const f of sides){
      const swing=s*f*sin(p)*m
      if(desert){
        const lift=.059*m*Math.max(0,s*f*cos(p))-breath
        const step=.113*swing
        link(b,s*.279,-.009,f*.228,lift-.131,step+f*.102,.148,skin,.146)
        b(s*.311,lift-.156,f*.329+step,.161,.121,.154,skin)
        for(let j=-1;j<=1;j++) b(.311*s+j*.048,lift-.195,f*.329+step+.078,.032,.041,.069,ivory)
      }else{
        const leg=joint(b,.208*s,-.035,.242*f,0,swing*.51)
        leg(.078*s,-.052,.049*f,.176,.135,.172,skin)
        leg(.122*s,-.056,.13*f,.156,.118,.263,skin)
        for(let j=-1;j<=1;j++) leg(.122*s+j*.049,-.078,.26*f,.031,.04,.059,ivory)
      }
    }
  }
  const head=joint(b,0,-.014,.317,-.15+.09*sin(t*1.77),.281*sin(t*.82))
  head(0,.004,.079,.141,.128,.209,skin)
  head(0,.02,.205,.211,.195,.216,skin)
  head(0,-.046,.269,.184,.078,.147,desert?0xf2bc72:0xe9c251)
  for(const s of sides) head(s*.106,.012,.178,.017,.024,.153,desert?0x845221:sun)
  eyes(head,.107,.049,.25,.07,desert?0xf8cf6a:0xff8d1a)
  b(0,-.026,-.426,.078,.063,.171,skin,.074,.11*sin(p))
}

function fish({box,time:t,phase:p,move:m},koi=false) {
  const body=koi?ivory:0x73a499, belly=koi?0xffdfb5:0xe2e1cd
  const fin=koi?0xffad5c:0x864f65,back=koi?0xf3491b:0x3d7269
  const beat=p+t*2.72
  const b=joint(box,0,0,0,.047*sin(t*1.43),.071*sin(beat),.083*cos(t*2))
  b(0,0,.051,.223,.261,.496,body)
  b(0,-.075,.046,.202,.152,.409,belly)
  b(0,.101,.036,.186,.089,.359,back)
  b(0,.16,.015,.045,.111,.184,fin,.3)
  for(const s of sides){
    const f=joint(b,.092*s,-.039,.137,-.18,0,s*(.29+.28*sin(beat)))
    f(.058*s,0,-.054,.111,.029,.19,fin,0,s*.54)
    if(koi) {
      b(s*.106,.048,.01,.029,.129,.19,back)
      b(s*.104,-.026,.156,.038,.112,.092,0xec541c)
      b(s*.109,.061,-.093,.025,.101,.064,ink)
    } else {
      b(s*.115,0,.052,.022,.059,.479,0xe6758d)
      for(let j=0;j<6;j++) b(s*.115,.045+(j%2)*.049,.229-.071*j,.018,.018,.023,0x214043)
    }
  }
  const h=joint(b,0,0,.231,0,-.072*sin(beat))
  h(0,.006,.097,.194,.211,.188,body)
  h(0,-.028,.187,.15,.103,.086,belly)
  h(0,-.045,.231,.119,.013+.012*sin(t*5),.016,0x8e4342)
  if(koi) {
    h(0,.095,.129,.113,.044,.099,back)
    for(const s of sides)h(.062*s,-.081,.222,.012,.093,.017,0xc0772d,.49)
  }
  eyes(h,.1,.033,.134,.058,0xf6c653)
  let tail=joint(b,0,0,-.161)
  for(let i=0;i<3;i++){
    tail=joint(tail,0,0,i?-.106:0,0,(.156+.139*m)*sin(beat-.74*i))
    tail(0,0,-.061,.192-.054*i,.222-.059*i,.149,koi&&i===1?back:body)
    if(!koi)for(const s of sides)tail(s*(.096-.027*i),0,-.046,.014,.038,.122,0xd06987)
  }
  for(const s of sides) tail(0,s*.063,-.189,.048,.095,.209,fin,s*.59)
}

// Relative wingspan, wingbeat rate, primary and secondary plumage,
// underside, crown, flight feathers, cere and folded tail length.
const birds=[
  [2.28,5.3,0x71412b,0x9b622f,0x673c2c,0xe29b43,0x37282a,0xffbb29,.29],
  [1.32,7.1,0xd4975e,0xeabc83,0xfff0d7,0xb97840,0x905537,0xc79555,.21],
  [1.39,7.7,0xe72a21,0xffce28,0xff4a29,0xf33321,0x146acf,ivory,.61],
  [.81,15.2,0x035694,0x0cc1e9,0xff9132,0x0981ab,0x143e72,ink,.18],
  [.78,11.8,0x1e355c,0x295397,0xf8dcc0,0x173968,0x121932,ink,.39],
  [1.32,8.52,0x4a6682,0x607a97,0xffdda8,0x263953,0x263448,sun,.282],
  [1.58,6.11,0x252133,0x474165,0x222334,0x231e33,0x151521,ink,.351],
  [2.72,4.14,0x41414a,0x65594f,0xd6702d,0xffba57,0x20232b,0x7d746a,.394],
]

function bird({box,time:t,phase:p,move:m},type) {
  const [span,hz,main,cover,breast,crown,primary,bill,tailLen]=birds[type]
  const owl=type===1, macaw=type===2, fisher=type===3, swallow=type===4
  const falcon=type===5, raven=type===6, kite=type===7, pointed=falcon||swallow
  // Soaring birds pause between short series of strokes. The wrist trails
  // the shoulder on the downstroke and folds in during recovery.
  const beat=hz*t+.18*p, cycle=Math.max(0,cos(t*1.67+type))
  const effort=(type===0||kite||falcon ? .13+.58*cycle : owl ? .56 : .71)*(.76+.24*m)
  const lift=sin(beat)*effort
  const b=joint(box,0,-.021*lift*span,0,.032*cos(beat)*effort,0,.063*sin(t*1.4),span*.5)
  const width=owl||fisher ? .305 : kite ? .226 : .254
  b(0,0,.01,width,.233,.552,main)
  b(0,-.065,.058,width*.928,.167,.432,breast)
  b(0,-.039,.221,width*.98,.213,.213,breast)
  b(0,.067,-.007,width*.93,.142,.451,main)
  for(const s of sides) {
    const wing=joint(b,s*width*.41,.048,.077,-.055*effort*cos(beat),s*(pointed?-.22:-.04),s*(.109+lift))
    const chord=owl?.427:pointed?.278:.358
    wing(s*.207,.014,0,.472,.11,chord,main)
    wing(s*.216,.057,.089,.415,.041,chord*.43,main)
    for(let i=0;i<5;i++){
      const x=s*(.059+i*.082)
      wing(x,0,-chord*.435,.085,.047,chord*.58,primary,0,s*.14)
      wing(x,.051,-chord*.194,.086,.041,chord*.41,cover)
      if(owl||falcon||kite) wing(x,.031,-chord*.52,.056,.017,.041,owl?ivory:cover)
    }
    const wrist=joint(wing,s*.418,.01,.045,.099*cos(beat),s*((pointed?.56:.128)+.25*effort*Math.max(0,cos(beat))),
      s*(sin(beat-.91)*.54*effort-.121))
    wrist(s*.124,0,0,.317,.083,chord*.76,macaw?0x247bbc:cover)
    const n=pointed?5:6
    for(let i=0;i<n;i++){
      const r=i/(n-1)
      const length=pointed?.523-r*.324:owl?.355+.085*sin(PI*r):.411+.068*sin(PI*r)-r*.069
      const angle=.066+r*(pointed?.36:.67)
      const feather=joint(wrist,s*.057,0,chord*(.335-.627*r),0,s*angle)
      feather(s*length*.5,0,0,length,.049,chord*.207,primary)
      if(owl||macaw||type===0) feather(s*length*.51,.026,0,length*.35,.017,chord*.18,macaw?0x15bbd7:owl?0xe9bf82:0x69402e)
    }
    // Feet trail close to the abdomen.
    b(.066*s,-.113,-.128,.05,.058,.151,raven?ink:bill)
    b(.069*s,-.121,-.203,.053,.041,.067,ink)
  }
  const tail=joint(b,0,0,-.233,.074+.094*cos(beat*.71),.114*sin(t*.9))
  for(let i=-2;i<=2;i++){
    const len=tailLen*(swallow?.39+.5*Math.abs(i):macaw||kite?1.32-.28*Math.abs(i):1.03-.07*Math.abs(i))
    const fan=joint(tail,.037*i,0,0,0,-i*(swallow?.114:.088))
    fan(0,0,-len*.46,.075,.05,len,macaw?(Math.abs(i)===2?primary:main):primary)
    if(macaw||falcon) fan(0,.003,-len*.906,.072,.054,len*.126,macaw?0x116bb1:ivory)
  }
  const h=joint(b,0,.044,.253,.061*sin(t*2.7),sin(t*1.18)*(owl?.46:.171))
  if(owl){
    h(0,.04,.088,.337,.332,.234,crown)
    for(const s of sides) {
      h(s*.071,.036,.189,.183,.273,.09,ivory,0,0,-s*.241)
      h(s*.07,.069,.235,.079,.102,.018,ink)
      h(s*.061,.091,.249,.022,.027,.009,0xffffff)
      h(s*.077,.147,.228,.109,.029,.026,0xe2c499,0,0,s*.14)
    }
    h(0,-.014,.235,.053,.089,.069,bill,.31)
  } else {
    const w=width*(kite?1.03:macaw?1.13:.94)
    h(0,.022,.086,w,.237,.245,crown)
    h(0,.122,.056,w*.89,.085,.192,crown)
    if(fisher||swallow||falcon||macaw||kite)for(const s of sides){
      h(s*w*.49,-.004,.095,.044,.132,.179,swallow?0xcb4b24:ivory)
      if(fisher) {
        h(s*w*.52,.053,.06,.05,.084,.173,0xe97a22)
        h(s*w*.36,.111,-.046,.117,.088,.192,0x21a8d1,.26)
      }
      if(falcon||kite)h(s*w*.555,-.011,.089,.031,.17,.052,ink,.21)
    }
    if(falcon) for(let j=0;j<4;j++) b(0,-.146,-.075+j*.066,.211,.024,.021,main)
    if(swallow)h(0,-.067,.151,.216,.108,.122,0xb9371d)
    if(kite||raven) h(0,-.094,.202,.078,.164,.081,ink,.25)
    eyes(h,w*.55,.052,.151,macaw?.077:.067,kite?0xff4920:raven?0x6d7f94:sun)
    const length=fisher?.319:raven?.201:swallow?.094:.139
    h(0,.011,.197+length*.41,macaw?.155:.109,macaw?.125:.065,length,bill,.068)
    if(fisher||raven||swallow) h(0,-.02,.198+length*.68,.066,.044,length*.69,ink)
    else {
      h(0,-.042,.243,.101,.054,.102,ink)
      h(0,-.024,.315,.075,macaw?.132:.089,.058,ink,.28)
    }
  }
}

function butterfly({box,time:t,phase:p,move:m},blue) {
  const b=joint(box,0,0,0,.117+.13*sin(t*3),0,.1*sin(t*2.5))
  const dark=blue?0x121b46:0x211522
  const palette=blue?[0x2a5eff,0x15bcff,0x56effe]:[0xff7822,0xffac24,0xff591b]
  const beat=t*(blue?9.5:12.4)+p*.11
  b(0,0,0,.046,.048,.262,dark)
  b(0,.008,.085,.076,.065,.104,dark)
  for(const s of sides){
    b(.042*s,.017,.123,.026,.031,.029,ink)
    b(.049*s,.054,.175,.009,.012,.162,dark,-.5,s*.51)
    b(.085*s,.092,.235,.021,.022,.026,dark)
    const wing=joint(b,.018*s,0,.032,0,s*.03,s*(.35+(.64+.17*m)*sin(beat)))
    // Main forewing and scalloped hindwing, with a dark margin and veins.
    for(let j=0;j<2;j++) {
      const lobe=joint(wing,0,-j*.006,0,0,s*(j?.39:-.434),-s*j*.12)
      for(let i=0;i<6;i++) {
        const u=(i+.5)/6, z=(.5-u)*.203-j*.058
        const len=(j?.29:.36)*(.72+.28*sin(PI*u)+(j?0:.41*(.5-u)))
        lobe(s*len*.5,0,z,len,.019,.041,dark)
        lobe(s*len*.46,0,z,len*.711,.023,.03,palette[i%3])
        if(i%2===0||!blue) lobe(s*len*.917,0,z,.022,.023,.019,blue?0xc0e5ff:ivory)
      }
    }
  }
}

function bee({box,time:t,phase:p,move:m}) {
  const b=joint(box,0,0,0,.03+.09*sin(t*3.1),0,.091*sin(t*2.1))
  const gold=0xffb519,fur=0xcf7518
  const abdomen=joint(b,0,0,-.061,-.19+.078*sin(t*3))
  for(let i=0;i<6;i++){
    const w=.193+.055*sin(i*.88)-.013*i
    abdomen(0,0,-.048*i,w,w*.89,.061,i%2?ink:gold)
  }
  b(0,.009,.047,.259,.246,.22,fur)
  b(0,.083,.061,.23,.145,.186,gold)
  const head=joint(b,0,.022,.181,.085*sin(t*3),.139*sin(t*1.97))
  head(0,.021,.028,.218,.193,.162,0x33211e)
  eyes(head,.102,.031,.071,.112,0x33394d)
  for(const s of sides){
    head(s*.057,.144,.082,.017,.113,.017,ink,.3,0,-s*.39)
    head(s*.084,.19,.103,.033,.031,.03,ink)
    for(let i=0;i<3;i++){
      const l=joint(b,s*.094,-.054,.129-i*.11,-.54+.34*i+.19*m*sin(p+i),0,s*.367)
      l(0,-.055,0,.028,.123,.037,ink)
      l(0,-.139,-.043,.032,.089,.034,ink,.739)
      if(i===2) l(s*.022,-.093,-.025,.053,.082,.065,0xff931c)
    }
    for(let i=0;i<2;i++){
      const wing=joint(b,s*.081,.089,.07-i*.081,0,s*(.13+i*.33),s*(.52+.64*sin(t*33+p*.15-i*.62)))
      const w=i?.219:.326
      wing(s*w*.46,0,0,w,.019,.113,0xc6f4ff)
      wing(s*w*.81,0,.006,.136,.021,.147,0xabe1f6)
      wing(s*w*.48,.009,.053,w,.014,.017,0x719bad)
    }
  }
}

function dragonfly({box,time:t,phase:p}) {
  const b=joint(box,0,0,0,.049*sin(t*2),0,.113*sin(t*2.1))
  b(0,0,.135,.133,.126,.212,0x45bc78)
  b(0,.053,.129,.102,.041,.182,0x8cdf5a)
  const h=joint(b,0,.007,.245,-.03,.22*sin(t*2.1))
  h(0,0,.012,.148,.096,.095,0x276565)
  eyes(h,.073,.018,.024,.093,0x41c8ac)
  let tail=joint(b,0,0,.048)
  for(let i=0;i<9;i++){
    tail=joint(tail,0,0,i?-.069:0,.009*sin(t*3.12-.43*i),.024*sin(t*1.63-.43*i))
    tail(0,0,-.035,.057,.053,.072,i<2?0x11a3b6:0x2ba6fe)
    tail(0,.006,-.057,.06,.054,.018,0x1a3245)
  }
  for(const s of sides){
    for(let j=0;j<3;j++) b(.062*s,-.081,.185-.044*j,.018,.102,.016,ink,.25,0,.47*s)
    for(let n=0;n<2;n++){
      const wing=joint(b,s*.055,.034,.188-.105*n,0,s*(n?.31:-.144),s*(.06+.35*sin(t*27+p*.11+n*1.77)))
      wing(.239*s,0,0,.505,.014,.099,n?0x89cddb:0xb9f9ff)
      wing(.228*s,.009,.047,.472,.013,.013,0x408693)
      wing(.4*s,.003,.035,.067,.017,.029,0x233d48)
      for(let j=0;j<4;j++) wing((.139+.075*j)*s,.007,0,.009,.009,.083,0x66afbd,0,-s*.3)
    }
  }
}

function wader({box:b,time:t,phase:p,move:m},heron=false) {
  const plumage=heron?0x6381a1:0xff8199, leg=heron?0x91804a:0xeb6372
  const y=(heron?.721:.832)+m*.038*sin(2*p)+.007*sin(t*2.15)
  for(const s of sides) {
    const stride=m*s*sin(p),raise=.173*m*Math.max(0,s*cos(p))
    const knee=.368+raise*.56, ankle=.028+raise, z=.225*stride
    const x=.091*s,hinge=-.122+.085*stride-raise*.63
    link(b,x,y-.096,0,knee-y+.096,hinge,.046,leg)
    b(x,knee,hinge,.065,.067,.071,leg)
    link(b,x,knee,hinge,ankle-knee,z-hinge,.034,leg)
    for(let i=-1;i<=1;i++) b(x+.033*i,ankle-.012,z+.085,.03,.031,.19,leg,0,i*.37)
  }
  const body=joint(b,0,y,0,.041*sin(t*1.46))
  body(0,0,-.026,.374,.322,.665,plumage)
  body(0,-.017,.196,.296,.285,.323,heron?ivory:0xffb3bc)
  body(0,.088,-.146,.318,.176,.51,plumage)
  body(0,0,-.394,.183,.081,.29,heron?0x394765:ink,.13,.117*sin(t*1.73))
  for(const s of sides) {
    const wing=joint(body,.156*s,.071,.137,.107+.033*sin(t*1.91))
    wing(0,0,-.235,.133,.237,.497,heron?0x506986:0xfa506f)
    for(let i=0;i<5;i++){
      const c=heron?[0x99a9b5,0x768ea3,0x506083,0x354968,0x263957]:[0xffafab,0xff8590,0xff5066,0xf43e60,ink]
      wing(.047*s,.038-i*.024,-.12-i*.066,.078,.073,.27,c[i],-.51)
    }
  }
  const n=joint(body,0,.045,.247,.071*sin(t*1.09),.24*sin(t*.71))
  const path=heron?[[0,0],[.2,.174],[.35,.082],[.49,-.048],[.712,.003],[.834,.144]]:
    [[0,0],[.155,.123],[.31,.17],[.491,.053],[.667,-.019],[.826,.056],[.938,.205]]
  neck(n,path,heron?.168:.117,heron?0xe1dfd5:0xff9fa9)
  const [u,v]=path[path.length-1]
  const head=joint(n,0,u,v,.074+.166*sin(t*1.71),.128*sin(t*1.32))
  head(0,.025,.048,.187,.178,.225,heron?ivory:0xffadae)
  if(heron) {
    head(0,.101,.031,.166,.071,.208,0x324764)
    for(const s of sides) {
      head(.066*s,.082,-.103,.048,.052,.319,0x233145,-.31)
      for(let j=0;j<3;j++) body(.048*s,-.11+j*.071,.359,.032,.056,.029,ink)
    }
    head(0,-.002,.277,.088,.079,.311,0xe68c22)
    head(0,-.002,.46,.046,.048,.151,0xffc248)
  } else {
    head(0,-.018,.189,.144,.111,.154,0xffede0,.295)
    head(0,-.088,.283,.116,.107,.166,ink,.87)
    head(0,-.14,.323,.078,.063,.078,ink)
  }
  eyes(head,.094,.041,.093,.058,sun)
}

function frog({box,time:t,phase:p,move:m}) {
  const leap=m*Math.max(0,sin(p)), y=.175+leap*.23
  const b=joint(box,0,y,0,-.13-.21*leap*cos(p))
  b(0,0,-.026,.376,.232,.419,0x729d25)
  b(0,.062,-.023,.337,.162,.369,0x94cf32)
  b(0,-.063,.068,.333,.132,.308,0xffefb4)
  const head=joint(b,0,.041,.122,.102+.04*sin(t*2),.157*sin(t*1.36))
  head(0,.013,.047,.439,.163,.241,0x83ce31)
  head(0,-.053,.091,.403,.052,.202,0xffeba1)
  head(0,-.053,.192,.343,.014,.026,0x334321)
  head(0,-.107,.11,.229,.098+.041*sin(t*4.3),.188,0xffebad)
  for(const s of sides) {
    head(s*.156,.119,.052,.162,.157,.161,0x73ac31)
    head(s*.167,.129,.114,.144,.134,.112,0xed4426)
    head(s*.171,.125,.176,.046,.109,.029,ink)
    head(s*.156,.16,.193,.026,.031,.018,ivory)
    head(s*.061,.046,.166,.027,.013,.012,ink)
    b(.18*s,.004,-.046,.043,.115,.244,0x2a7195)
    for(let i=0;i<3;i++) b(.204*s,.012,.031-i*.076,.016,.105,.038,0xffdc4f,.42)
    const hip=joint(box,.181*s,y-.028,-.142,-.065-leap*.68)
    hip(.057*s,0,.069,.151,.154,.263,0x89bd31,.28)
    hip(.119*s,-.058,-.024,.082,.09,.319,0x62991f,-.21)
    const foot=joint(hip,.105*s,-.104,-.158,.065+leap*.86)
    foot(0,0,.081,.113,.054,.21,0xefa125)
    const shoulder=joint(box,.156*s,y,.092,-.46+.47*leap,0,.43*s)
    shoulder(0,-.074,0,.081,.158,.082,0x729f27)
    for(let i=-1;i<=1;i++){
      shoulder(.037*i,-.165,.04,.034,.044,.116,0xf59a16,0,.31*i)
      shoulder(.051*i,-.172,.093,.062,.047,.057,0xff8511)
      foot(.041*i,0,.186,.047,.052,.09,0xff9218)
    }
  }
}

function scorpion({box,time:t,phase:p,move:m}) {
  const shell=0x252135,edge=0x56496b
  const b=joint(box,0,.125+.006*sin(t*2),0)
  for(let i=0;i<6;i++) {
    const w=.207+.089*sin(i*.743)
    b(0,0,.157-i*.074,w,.131,.079,i%2?shell:0x332c42)
    b(0,.057,.151-i*.074,w*.77,.041,.057,edge)
  }
  for(const s of sides) {
    b(.081*s,.081,.165,.032,.029,.03,0xff9c28)
    for(let i=0;i<4;i++) {
      const t0=s*sin(p+i*PI*.72)*m
      const leg=joint(b,s*.094,0,.114-i*.082,0,s*(i*.421-.57+.18*t0))
      const lift=.026*m*Math.max(0,s*cos(p+i*PI*.72))-.006*sin(t*2)
      leg(s*.092,.023,0,.217,.041,.056,edge,0,0,s*.269)
      leg(s*.212,-.022+.5*lift,0,.051,.186-lift,.059,shell,0,0,.43*s)
      leg(s*.263,-.104+lift,0,.071,.04,.052,0x927160)
    }
    const claw=joint(b,.077*s,0,.133,-.086+.12*sin(2*t+s),.43*s+.1*sin(p)*m)
    claw(.049*s,0,.106,.085,.081,.274,edge,0,.41*s)
    claw(.112*s,.013,.274,.149,.112,.171,0x332d49)
    for(const q of sides){
      const finger=joint(claw,(.113+.051*q)*s,.022,.318,0,s*q*(.21+.19*sin(3.44*t+s)))
      finger(0,0,.071,.05,.077,.162,edge)
      finger(-.016*q*s,0,.158,.032,.047,.07,0xc17a45,0,-.6*q*s)
    }
  }
  let tail=joint(b,0,.021,-.207,0,.199*sin(t*1.42))
  for(let i=0;i<6;i++) {
    tail=joint(tail,0,0,i?-.109:0,(i?.48:.236)+.043*sin(1.63*t-.5*i))
    tail(0,0,-.057,.091,.094,.127,i%2?shell:edge)
  }
  tail(0,0,-.126,.116,.109,.126,0x744052)
  tail(0,.043,-.208,.037,.048,.127,0xe28a46,.803)
}

export const wings=[
  {name:'Mallard', draw:duck},
  {name:'Mute Swan', draw:swan},
  {name:'Mandarin Duck', draw:c=>duck(c,true)},
  {name:'River Otter', draw:otter},
  {name:'American Alligator', draw:alligator},
  {name:'Painted Turtle', draw:turtle},
  {name:'Koi Carp', draw:c=>fish(c,true)},
  {name:'Rainbow Trout', draw:c=>fish(c,false)},
  {name:'Golden Eagle', draw:c=>bird(c,0)},
  {name:'Barn Owl', draw:c=>bird(c,1)},
  {name:'Scarlet Macaw', draw:c=>bird(c,2)},
  {name:'Common Kingfisher', draw:c=>bird(c,3)},
  {name:'Barn Swallow', draw:c=>bird(c,4)},
  {name:'Peregrine Falcon', draw:c=>bird(c,5)},
  {name:'Raven', draw:c=>bird(c,6)},
  {name:'Bearded Vulture', draw:c=>bird(c,7)},
  {name:'Monarch Butterfly', draw:c=>butterfly(c,false)},
  {name:'Blue Morpho', draw:c=>butterfly(c,true)},
  {name:'Honeybee', draw:bee},
  {name:'Emperor Dragonfly', draw:dragonfly},
  {name:'Flamingo', draw:wader},
  {name:'Great Blue Heron', draw:c=>wader(c,true)},
  {name:'Tree Frog', draw:frog},
  {name:'Desert Tortoise', draw:c=>turtle(c,true)},
  {name:'Emperor Scorpion', draw:scorpion}
]
