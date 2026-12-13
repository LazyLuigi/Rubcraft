const tau = Math.PI * 2
const sides = [-1, 1]
const walnut = 0x50302b, oak = 0x885235, cedar = 0xc07b42, brass = 0xd89035, gold = 0xffc855
const ink = 0x322c45, blue = 0x24446c, jade = 0x188c83, ivory = 0xffedd2, red = 0xb83c2e
const chalk = [0xf8e8d2, 0xf0d4b8, 0xfff6df, 0xffebce]
const verdigris = [0x167572, 0x28616a, 0x3eaaa1, 0x278e80]
const greens = [0x23614a, 0x619935, 0x82bd45, 0x82a937, 0x4c8837]
const roses = [0xf56775, 0xffd5bf, 0xffdea1, 0xff9f9e, 0xed608b]
const lavender = [0xcf69fd, 0x9982ff, 0xf7a7ef, 0xeee1ff]
const sapphires = [0x16568c, 0x259bd1, 0x4bccea, 0x94ecff]
const pick = (rng, palette) => palette[Math.floor(rng() * palette.length)]

// General ornament. A beam runs between two endpoints, including skew
// roof braces. Structural supports always use the footprint-aware solid().
function beam(b, x, y, z, u, v, w, width, tint, tex='wood', depth=width) {
  const dx=u-x, dy=v-y, dz=w-z
  b((x+u)/2,(y+v)/2,(z+w)/2,Math.hypot(dx,dy,dz)+.01,width,depth,tint,tex,
    0,-Math.atan2(dz,dx),Math.atan2(dy,Math.hypot(dx,dz)))
}

function ring(b, x, y, z, r, w, color, axis='z', n=32, tex='stone') {
  const step = tau/n, span = 2*r*Math.tan(step*.5)+.024
  for(let j=0;j<n;j++) {
    const a=step*j, u=Math.cos(a)*r, v=Math.sin(a)*r
    if(axis==='z') b(x+u,y+v,z,w,span,w,color,tex,0,0,a)
    else if(axis==='y') b(x+u,y,z+v,w,w,span,color,tex,0,-a)
    else b(x,y+u,z+v,w,w,span,color,tex,a)
  }
}

function post({box:b,solid:s}, x, y, z, h, w, c=oak, trim=cedar, mat='bark') {
  s(x,y+h/2,z,w,h,w,c,mat)
  for(const sign of sides) {
    const level = y+h/2 + sign*(h/2-.14)
    b(x,level,z,w*1.44,.28,w*1.44,trim,mat)
    b(x,level-sign*.17,z,w*1.27,.1,w*1.27,brass,'stone')
    b(x,level-sign*.28,z,w*1.1,.12,w*1.1,trim,mat)
  }
}

function windowAt(b,x,y,z,w,h,c=0xffac40,wood=walnut) {
  b(x,y,z,w+.18,h+.2,.16,wood,'wood')
  b(x,y,z+.09,w,h,.064,c,'glow')
  b(x,y-h*.19,z+.128,w*.94,h*.51,.018,0xffdb89,'glow')
  for(const sign of sides) {
    b(x+sign*w*.21,y,z+.15,.051,h,.07,wood,'wood')
    b(x,y+sign*h*.54,z+.08,w+.35,.105,.27,cedar,'wood')
  }
  b(x,y+h*.09,z+.15,w,.066,.071,wood,'wood')
}

function drape({box:b,rng}, x,y,z,len,tint=roses) {
  for(let j=0;j<len;j++){
    const dx=Math.sin(j*1.78)*.1, w=(.29+rng()*.16)*(1-.57*j/len)
    b(x+dx,y-.17*j,z,w,.235,w,pick(rng,greens),'leaf')
    if(rng()<.49) b(x+dx*2,y-.17*j-.05,z+w*.45,.129,.143,.123,pick(rng,tint),'leaf')
  }
}

function planter(c,x,y,z,w,tint=roses) {
  const {box:b,rng}=c
  b(x,y+.13,z,w,.27,.54,oak,'planks')
  b(x,y+.26,z,w+.08,.087,.59,cedar,'wood')
  for(let j=-w/2+.11;j<w/2;j+=.22) {
    const h=.13+rng()*.24, t=pick(rng,tint), u=x+j, v=z+(rng()-.5)*.24
    b(u,y+.29+h/2,v,.29,h,.33,pick(rng,greens),'leaf')
    b(u,y+.31+h,v,.19,.075,.107,t,'leaf')
    b(u,y+.32+h,v,.081,.18,.108,t,'leaf')
    b(u,y+.32+h,v+.065,.049,.048,.03,0xffbe48,'glow')
  }
}

function cask({box:b,solid:s},x,z,w=.76) {
  s(x,.55*w,z,w,1.1*w,w,oak,'bark')
  for(const i of [.16,.91]) b(x,i*w,z,w*1.05,.096,w*1.05,ink,'stone')
  b(x,1.11*w,z,w*.92,.05,w*.92,cedar,'planks')
  for(const i of sides) b(x+i*w*.28,.56*w,z+.5*w,.075,w*.73,.04,cedar,'wood')
}

function gem(b,x,y,z,r,colors=sapphires) {
  for(let j=-3;j<=3;j++) {
    const w=r*(1-.23*Math.abs(j))
    b(x,y+j*r*.29,z,w,r*.32,w,colors[Math.min(3,Math.floor((j+3)/2))],'stone',0,.66)
    b(x-w*.24,y+j*r*.29,z+w*.42,w*.14,r*.28,w*.14,0x88f8ff,'glow')
  }
}

function hut(c) {
  const {box:b,solid:s,rng,lamp}=c
  // An open entrance leads all the way through the front porch.
  s(0,1.59,-3.55,7.36,3.18,.32,0xc49966,'planks')
  for(const side of sides) {
    const x=side*3.54
    s(x,1.59,-.96,.28,3.18,5.25,0xb48454,'planks')
    s(side*2.32,1.59,1.56,2.56,3.18,.3,0xc49052,'planks')
    for(const z of [-3.55,-1,1.61,3.05]) post(c,x,0,z,3.24,.3,walnut,oak)
    post(c,side,0,1.61,3.18,.22)
    windowAt(b,2.25*side,1.79,1.71,1.49,1.35)
    planter(c,2.28*side,.81,2.09,1.57)
    for(const z of [-2.32,.37]) {
      b(side*3.71,1.73,z,.12,1.38,1.49,walnut,'wood')
      b(side*3.79,1.73,z,.06,1.16,1.26,0xffaa42,'glow')
      b(side*3.83,1.73,z,.07,1.24,.08,oak,'wood')
      b(side*3.83,1.73,z,.07,.07,1.4,oak,'wood')
    }
    beam(b,x,2.19,3.05,x-side*.95,3.13,3.05,.18,oak)
    lamp(side*3.03,2.56,2.45,.95)
  }
  s(0,2.98,1.61,2.06,.53,.31,walnut,'wood')
  b(0,3.19,3.05,7.69,.27,.27,oak,'wood')
  s(0,3.28,-.35,7.44,.27,7.17,walnut,'wood')
  for(let j=0;j<9;j++){
    const x=4.18-j*.47, y=3.45+j*.34
    s(0,y,-.4,x*2,.355,6.97,0xe6b272,'planks')
    for(const side of sides) {
      b(side*x,y,-.4,.51,.42,8,walnut,'wood')
      for(let k=0;k<17;k++) {
        const t=pick(rng,[0xc69443,0xe8b854,0xdea543,0xf6c35a,0xc38d36])
        b(side*x,y+.17,k*.47-4.17,.648,.24+rng()*.13,.47,t,'bark',0,0,-side*.5)
      }
      b(side*x,y,3.62,.49,.43,.13,oak,'wood')
    }
  }
  b(0,6.48,-.4,.59,.43,8.05,walnut,'wood')
  b(0,4.76,3.13,.19,2.92,.22,oak,'wood')
  windowAt(b,0,4.6,3.25,1.23,1.2)
  post(c,-2.41,3,-2.17,3.31,.82,0x776a59,0x94846f,'stone')
  // Salt barrels, a trestle table and a net weighted with glazed floats.
  cask(c,-3.53,4.06,.94); cask(c,-2.34,4.02,.73); cask(c,2.35,-2.33,.93)
  s(0,.88,-2.63,3.12,.15,.93,cedar,'planks')
  for(const x of [-1.22,1.22]) b(x,.43,-2.63,.18,.86,.54,oak,'wood')
  for(const x of [1.32,4.15]) post(c,x,0,4.1,2.39,.16)
  b(2.74,2.39,4.1,3.14,.12,.14,walnut,'wood')
  for(let j=0;j<13;j++){
    const x=1.48+j*.21
    b(x,1.49,4.1,.028,1.66,.03,0xd7b276)
    if(j%3===0) b(x,.64,4.1,.11,.17,.12,j%2?red:ivory,'wood')
  }
  for(let j=0;j<8;j++) b(2.74,.72+j*.22,4.1,2.61,.026,.031,0xb5975a)
  for(let j=0;j<4;j++) {
    const x=1.86+.58*j,y=1.54+.22*Math.sin(5*j)
    b(x,y,4.18,.23,.55,.13,j%2?0x528994:0x9bced1,'stone')
    b(x,y+.29,4.18,.29,.12,.12,blue)
    b(x+.06,y-.16,4.26,.051,.056,.03,ink)
  }
}

function glasshouse(c) {
  const {box:b,solid:s,rng,lamp}=c
  // Bronze ribs hold an open, faceted conservatory above the orchid beds.
  for(let j=0;j<7;j++){
    const z=(j-3)*1.32
    for(const side of sides) post(c,side*4.62,0,z,3.46,.159,jade,brass,'stone')
    for(let n=0;n<12;n++) {
      const a=n*tau/24,f=a+tau/24
      const x=4.62*Math.cos(a),y=3.46+Math.sin(a)*3.25
      const u=4.62*Math.cos(f),v=3.46+Math.sin(f)*3.25
      beam(b,x,y,z,u,v,z,.137,j%3?jade:brass,'stone')
      if(j===0) b(x,y,0,.099,.098,8.12,jade,'stone')
      if(j<6&&(n+j)%3===0) beam(b,x,y,z+.24,u,v,z+.24,.055,0x85e2dc,'stone',.38)
    }
  }
  s(0,6.73,0,.34,.29,8.37,brass,'stone')
  for(const side of sides) {
    s(side*4.62,.32,0,.37,.64,8.31,0xb4694b,'stone')
    for(const y of [1.18,2.02,3.39]) b(side*4.62,y,0,.09,.08,8.16,jade,'stone')
    for(const end of sides) {
      post(c,side*1.26,0,end*3.96,4.2,.23,jade,brass,'stone')
      s(side*2.95,.36,end*3.96,3.32,.72,.44,0xbd6853,'stone')
      b(0,3.46,end*3.96,9.35,.17,.21,brass,'stone')
      for(let k=0;k<4;k++) {
        const x=side*(1.93+.74*k),h=2.74+3.25*Math.sqrt(1-(x/4.62)**2)
        b(x,.72+h*.5,end*3.96,.097,h,.112,jade,'stone')
      }
    }
    lamp(side*1.58,2.98,4.09,.92)
    for(let k=-1;k<=1;k++) {
      const z=2.31*k,x=3.08*side
      s(x,.35,z,1.56,.7,1.73,0xb06946,'stone')
      b(x,.74,z,1.68,.15,1.83,0xd18c58,'stone')
      for(let n=0;n<5;n++) {
        const a=tau*n/5, dx=.74*Math.sin(a),dz=.74*Math.cos(a)
        beam(b,x,.78,z,x+dx,1.14+rng()*.53,z+dz,.26,pick(rng,greens),'leaf',.35)
      }
      const h=2.25+rng()*1.97
      b(x,h*.5+.43,z,.085,h-.8,.088,0x5ca143,'leaf')
      for(let n=0;n<4;n++){
        const a=1.8*n,t=pick(rng,k===0?roses:lavender)
        const u=x+Math.sin(a)*.33,v=z+Math.cos(a)*.33,y=h-.42*n
        beam(b,x,y-.22,z,u,y,v,.078,0x559933,'leaf')
        for(let p=0;p<5;p++){
          const r=p*tau/5
          b(u+Math.cos(r)*.225,y+Math.sin(r)*.22,v,.32,.19,.16,t,'leaf',0,0,r)
        }
        b(u,y,v+.053,.19,.18,.23,0xffb335,'glow')
      }
    }
  }
  for(const z of [-3.96,3.96]){
    ring(b,0,4.95,z,1.16,.11,brass)
    for(let n=0;n<8;n++) b(0,4.95,z,2.37,.057,.089,jade,'stone',0,0,n*tau/16)
    gem(b,0,4.95,z,.41)
  }
}

function lighthouse(c) {
  const {box:b,solid:s,spin,lamp,rng}=c
  for(let j=0;j<19;j++) {
    const r=2.52-j*.048,y=.305+j*.61,t=j<2?0x837780:Math.floor(j/4)%2?red:ivory
    s(0,y,-r,2*r+.39,.61,.41,t,'stone')
    for(const q of sides){
      s(q*r,y,0,.41,.61,2*r,t,'stone')
      if(j<4) s(q*(r+.85)*.5,y,r,r-.85,.61,.42,t,'stone')
      else s(q*r*.5,y,r,r+.015,.61,.42,t,'stone')
      for(const f of sides) b(q*r,y,f*r,.56,.63,.54,t,'stone')
      for(let k=0;k<3;k++){
        if(j<4&&k===0) continue
        b(q*r*(k+.49)/3,y+.04,r+.21,r*.311,.52,.06,t===ivory?pick(rng,chalk):t,'stone')
      }
    }
  }
  // Four flights circle the mast and emerge on the front of the gallery.
  post(c,0,0,0,11.86,.34,walnut,brass)
  for(let i=0;i<32;i++) {
    const n=i%4, a=(i+3)*tau/8, r=1.27-.008*i
    const x=Math.round(Math.cos(a))*r,z=Math.round(Math.sin(a))*r
    s(x,.18+i*.373,z,n%2?1.12:1.35,.22,1.18,oak,'planks')
  }
  for(const y of [3.51,6.71,9.98]) {
    const z=2.84-y*.078
    b(0,y,z,.72,.79,.18,ink,'wood')
    b(0,y,z+.11,.47,.54,.07,0xffcb65,'glow')
    ring(b,0,y,z+.18,.39,.11,brass,'z',16)
  }
  for(const q of sides) {
    s(0,11.82,q*2.26,5.78,.44,1.26,ink,'stone')
    s(q*2.27,11.82,0,1.24,.44,3.27,ink,'stone')
  }
  for(const q of sides){
    for(const f of sides) post(c,1.37*q,12.02,1.37*f,2.72,.18,jade,brass,'stone')
    for(let k=-4;k<=4;k++) {
      b(k*.685,12.51,q*2.74,.081,1.03,.08,ink,'stone')
      b(q*2.74,12.51,k*.685,.081,1.03,.08,ink,'stone')
    }
    b(0,13,q*2.74,5.73,.12,.13,brass,'stone')
    b(q*2.74,13,0,.13,.12,5.73,brass,'stone')
    lamp(q*1.17,2.06,2.92)
  }
  spin(0,13.43,0,'y',.95,f=>{
    f(0,0,0,1.29,1.41,1.29,0xffca67,'glow')
    for(const q of sides) {
      f(0,q*.76,0,1.62,.13,1.61,brass,'stone')
      f(q*.76,0,0,.21,1.58,1.58,jade,'stone')
      ring(f,0,0,q*.71,.76,.09,gold,'z',16)
    }
  })
  for(let i=0;i<7;i++){
    const w=4.16-.56*i
    s(0,14.82+i*.245,0,w,.27,w,pick(rng,verdigris),'roof')
  }
  post(c,0,16.42,0,1.42,.09,brass,gold,'stone')
  b(.5,17.38,0,1.04,.54,.084,red,'leaf')
  cask(c,-3.36,.97); cask(c,3.17,-1.34,.9)
}

function lotus(c) {
  const {box:b,solid:s,rng,lamp,spin}=c
  for(const q of sides){
    for(const z of [-3.6,.1,3.8]) {
      post(c,q*4,0,z,4.32,.56,0x35615c,jade,'stone')
      for(let j=0;j<4;j++) b(q*4,4.42+.2*j,z,1.42-.26*j,.215,1.42-.26*j,pick(rng,verdigris),'roof')
      lamp(q*4,5.48,z,.97)
      drape(c,q*3.76,4.32,z+.41,8,roses)
    }
    b(q*4,4,0,.39,.39,8.43,gold,'stone')
    s(q*2.85,.54,-3.39,.67,1.08,.7,jade,'stone')
    post(c,q*2.85,1.08,-3.39,5.68,.37,jade,brass,'stone')
    for(let i=0;i<5;i++){
      const x=q*(2.84-.3*i),y=6.7+.35*i
      b(x,y,-3.39,.72,.44,.74,0x338c7d,'stone')
      b(x,y+.22,-3.39,.76,.063,.76,gold,'stone')
    }
    planter(c,q*2.61,0,3.78,1.75)
  }
  ring(b,0,5.63,-3.28,3.43,.25,brass,'z',48)
  ring(b,0,5.63,-3.28,3.07,.08,0xffd469,'z',48,'glow')
  for(let i=0;i<24;i++){
    const a=i*tau/24
    b(Math.cos(a)*3.65,5.63+Math.sin(a)*3.65,-3.28,i%3?.48:.98,.15,.25,gold,'stone',0,0,a)
  }
  for(let i=0;i<4;i++) {
    const w=5.8-.45*i
    s(0,.141+i*.27,-.32,w,.28,w,pick(rng,verdigris),'stone')
    b(0,.263+i*.27,-.32,w+.04,.056,w+.04,gold,'stone')
  }
  b(0,1.123,-.32,4.12,.056,4.12,0x299699,'glow')
  for(let layer=0;layer<3;layer++) for(let i=0;i<12;i++){
    const a=i*tau/12+layer*.28,r=1.69-.39*layer
    const lift=.51+layer*.49,dx=Math.sin(a),dz=Math.cos(a)
    for(let j=0;j<5;j++) {
      const t=(j+1)/5,w=.68-.12*layer-.23*t*t
      const color=layer===0?[0x638d37,0x9aca49]:[0xd74178,0xff97ac,0xffdaca]
      b(dx*t*r,1.23+t*t*lift,-.32+dz*t*r,w,.18+.096*j,.57,color[Math.floor(t*.98*color.length)],'leaf',0,a)
    }
  }
  spin(0,3.65,-.32,'y',.65,f=>{
    gem(f,0,0,0,.79,[0xff743e,0xffaf3e,0xffc241,0xfff9c2])
    for(let j=0;j<12;j++) {
      const a=j*tau/12
      f(Math.cos(a),Math.sin(2*a)*.41,Math.sin(a),.111,.111,.111,0xffc24c,'glow')
    }
  })
}

function market(c) {
  const {box:b,solid:s,rng,lamp}=c
  const bins=[0xf76d3f,0xf7ba32,0xc33839,0x94c943,0x9875cc,0xff9440]
  for(const [x,z,shade] of [[-3.1,-2.16,0x167572],[2.99,-2.16,0xc6372d],[-3.1,2.25,0x3659b2]]) {
    for(const q of sides) for(const f of sides) post(c,x+2*q,0,z+f*1.35,3.32,.145,walnut,brass)
    s(x,3.31,z,4.64,.18,3.4,walnut,'wood')
    for(let i=0;i<10;i++) {
      const u=x+(i-4.5)*.505,col=i%2?ivory:shade
      for(const q of sides) {
        b(u,3.66,z+q*.96,.505,.127,2.11,col,'leaf',q*.37)
        b(u,3.13,z+q*1.91,.505,.37,.11,col,'leaf')
        b(u,2.92,z+q*1.91,.33,.13,.111,col,'leaf')
      }
    }
    b(x,4.12,z,5.24,.146,.19,gold,'stone')
    for(const q of sides) {
      b(x+q*2.49,4.44,z,.098,.84,.098,walnut,'wood')
      b(x+q*2.75,4.65,z,.53,.31,.06,shade,'leaf')
      lamp(x+q*1.71,2.68,z+1.23,.85)
    }
    s(x,.47,z+.77,3.81,.94,.95,oak,'planks')
    b(x,.97,z+.77,4.14,.11,1.13,cedar,'planks')
    for(let k=-1;k<=1;k++){
      const u=x+1.24*k,t=pick(rng,bins)
      b(u,1.14,z+.77,1.14,.24,.98,walnut,'wood')
      for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
        const a=u+i*.31,w=z+.77+j*.26,h=1.35+.09*rng()
        b(a,h,w,.267,.26,.23,t,'leaf',0,rng()*.46)
        b(a,h+.144,w,.091,.07,.092,0x86b328,'leaf')
      }
      if(k!==0) cask(c,u,z-.87,.87)
    }
  }
  for(let i=0;i<13;i++) {
    const x=(i-6)*.8,y=5.47+.028*(i-6)**2
    b(x,y,-2.01,.851,.034,.045,walnut,'wood',0,0,(i-6)*.076)
    b(x,y-.27,-2.01,.43,.54,.066,pick(rng,bins),'leaf')
    b(x,y-.57,-2.01,.24,.17,.065,ivory,'leaf')
  }
  for(const side of sides) b(side*5.09,3.3,-2.01,.13,6.6,.14,walnut,'wood')
  for(let i=0;i<6;i++) cask(c,2.15+i%3*1.23,1.62+Math.floor(i/3)*1.22,.81+rng()*.3)
  planter(c,3.35,0,4.41,3.41)
}

function boatyard(c) {
  const {box:b,solid:s,lamp,rng}=c
  // Curved keels over a set of temporary wooden cradles.
  for(const [z,size] of [[-1.42,1],[2.29,.83]]) {
    for(const side of sides) {
      s(side*2.41,.4,z,.31,.8,2.12,walnut,'wood')
      for(const f of sides) beam(b,side*2.41,.13,z,side*2.41,1.09,z+f*.95,.18,oak)
    }
    for(let k=-10;k<=10;k++) {
      const x=.437*k*size,t=k*k/100,r=size*(1-.82*t),y=.78+t*t*1.03
      b(x,y,z,.462*size,.19,r*1.43,cedar,'planks')
      for(const f of sides) for(let j=0;j<3;j++)
        b(x,y+.14+j*.18,z+f*r*(.61+j*.108),.469*size,.205,.135,
          j===2?(k%3?jade:gold):j===1?cedar:walnut,'wood')
      if(k%4===0) b(x,y+.36,z,.33,.112,r*1.55,oak,'wood')
    }
  }
  for(const q of sides){
    for(const z of [-4.25,-2.2,.36]) post(c,q*4.86,0,z,4.71,.26,walnut,cedar)
    b(q*4.86,4.65,-1.92,.31,.34,5.37,oak,'wood')
    beam(b,q*4.86,4.62,-4.76,q*4.86,5.82,.61,.27,cedar)
    b(q*4.86,5.22,.35,.32,1.24,.31,walnut,'wood')
    b(q*4.48,4.81,.22,.031,1.16,.031,ink)
    lamp(q*4.48,4.03,.22,1.16)
    for(let j=0;j<5;j++) b(q*5.39,.1+.19*j,-2,.26,.2,3.9,j%2?oak:cedar,'planks')
  }
  for(let j=0;j<11;j++) {
    const z=-4.85+.55*j,y=4.78+.12*j
    s(0,y,z,11.44,.21,.56,0x274762,'roof')
    for(let k=-10;k<=10;k++)
      b(k*.54,y+.159,z,.524,.179,.656,pick(rng,[blue,0x285e78,0x377888,0x467c87]),'roof',-.19)
  }
  s(0,5.97,.56,10.32,.34,.29,walnut,'wood')
  for(const q of sides) beam(b,q*4.86,3.64,.39,q*3.13,5.88,.39,.19,cedar)
  // Block and tackle, hanging oars, and an open davit.
  post(c,-4.76,0,3.94,5.92,.39,oak,walnut)
  b(-2.87,5.84,3.94,5.31,.31,.33,oak,'wood')
  beam(b,-4.76,3.82,3.94,-2.54,5.78,3.94,.26,cedar)
  ring(b,-.78,5.91,3.94,.42,.113,ink,'z',16)
  for(const sgn of sides) b(-.78+sgn*.31,4.71,3.94,.044,2.35,.052,0xe5bc72,'wood')
  b(-.78,3.59,3.94,.95,.18,.28,walnut,'wood')
  lamp(-.78,3.13,3.94,1.34)
  for(let i=0;i<5;i++) {
    const x=2.41+i*.52
    b(x,1.32,4.43,.103,2.63,.105,cedar,'wood')
    b(x,2.7,4.43,.35,.76,.115,i%2?red:jade,'planks')
    b(x,2.87,4.43,.36,.15,.132,ivory,'wood')
  }
  s(3.47,.38,4.43,2.95,.76,.63,walnut,'planks')
}

function observatory(c) {
  const {box:b,solid:s,lamp,spin,rng}=c
  for(let j=0;j<4;j++) {
    const r=5.03-j*.25
    s(0,.15+j*.29,0,r*2,.292,r*2,j%2?blue:ink,'stone')
    b(0,.29+j*.29,0,r*2+.05,.062,r*2+.05,gold,'stone')
  }
  for(let j=0;j<18;j++) {
    const a=tau*(j+1)/38, x=Math.cos(a)*4.33, z=-Math.sin(a)*4.33
    const h=3.12+Math.sin(a)*2.65
    post(c,x,1.15,z,h,.39,blue,brass,'stone')
    for(let k=0;k<6;k++) {
      const r=4.33-.56*k,y=1.15+h+Math.sin(k*.28)*2.18
      b(Math.cos(a)*r,y,-Math.sin(a)*r,.78,.39,r*.174,pick(rng,verdigris),'roof',0,a)
      if(j%4===0) b(Math.cos(a)*r,y+.2,-Math.sin(a)*r,.73,.11,.14,gold,'stone',0,a)
    }
    if(j%3===0) b(x,1.46+h,z,.23,.69,.24,0xffbd30,'glow')
  }
  ring(b,0,1.225,0,3.95,.12,gold,'y',48)
  for(let j=0;j<48;j++){
    const a=j*tau/48
    b(Math.cos(a)*3.62,1.24,Math.sin(a)*3.62,j%4?.32:.71,.06,.097,gold,'stone',0,-a)
  }
  post(c,0,1.15,0,2.27,1.42,ink,gold,'stone')
  for(const q of sides) {
    post(c,q*3.67,1.16,3.7,1.46,.63,blue,brass,'stone')
    lamp(q*3.67,3.01,3.7,1.22)
  }
  // An armillary sphere with three independently turning orbits.
  for(const [axis,r,speed] of [['z',3.31,.34],['x',2.93,-.61],['y',2.57,.79]]) {
    spin(0,5.97,.22,axis,speed,f=>{
      const plane=axis==='z'?'x':axis==='x'?'y':'z'
      ring(f,0,0,0,r,.134,gold,plane,44)
      for(const q of sides){
        const x=plane==='x'?0:q*r, y=plane==='x'?q*r:0
        f(x,y,0,.48,.48,.48,q>0?0x46c9ff:0xf87744,'glow',0,.82,.86)
      }
    })
  }
  gem(b,0,5.97,.22,1.29,[0xff9733,0xffbb39,0xffde73,0xffefb7])
  // A refractor on a three-foot stand.
  for(let i=0;i<3;i++) beam(b,-2.14,2.62,2.17,-2.14+Math.cos(i*tau/3)*.65,1.2,2.17+Math.sin(i*tau/3)*.53,.1,oak)
  for(let i=0;i<7;i++){
    const d=(i-3)*.33,w=.32+.054*i
    b(-2.14,2.62+d*.5,2.17+d*.866,w,w,.37,i%2?ink:gold,'stone',-.524)
  }
}

function crystalPalace(c) {
  const {box:b,solid:s,lamp,rng,spin}=c
  function tower(x,z,w,h) {
    post(c,x,0,z,h*.67,w,0x5389c2,ivory,'stone')
    for(const q of sides) for(const f of sides) {
      b(x+q*w*.44,h*.36,z+f*w*.44,w*.19,h*.65,w*.19,0xa7eeff,'stone')
      b(x+q*w*.54,h*.43,z+f*w*.54,.066,h*.52,.067,0x67d2fe,'glow')
    }
    for(let i=0;i<9;i++){
      const r=w*(1.39-.145*i)
      b(x,h*(.689+.036*i),z,r,h*.039,r,sapphires[Math.floor(i*.38)],'stone',0,.785)
      b(x,h*(.704+.036*i),z,r*1.02,.083,r*1.02,i%3===0?gold:0x75edff,'stone',0,.785)
    }
    b(x,h+.16,z,.17,.46,.17,gold,'stone')
    b(x,h+.46,z,.32,.32,.32,0x84f6ff,'glow',0,.785,.785)
  }
  tower(0,-3.09,2.32,17.42)
  for(const q of sides){
    tower(q*3.63,-3.31,1.62,12.58)
    tower(q*4.37,.16,1.34,8.9)
    tower(q*3.72,3.65,1.71,11.43)
    s(q*4.12,2.19,0,.42,4.38,7.21,ivory,'stone')
    s(q*1.8,2.36,-3.35,3.5,4.72,.42,ivory,'stone')
    for(const z of [-1.66,1.78]) {
      b(q*4.38,2.7,z,.14,2.63,1.43,blue,'stone')
      for(let i=-2;i<=2;i++) b(q*4.47,2.69,z+i*.257,.057,2.29-.28*Math.abs(i),.162,0x4ab1ef,'glow')
    }
    for(let j=0;j<8;j++){
      const x=q*(3.52-.435*j),y=4.58+j*.49
      s(x,y,3.62,.65,1.12,.87,ivory,'stone')
      b(x,y+.62,3.62,.66,.16,.99,gold,'stone')
      b(x,y-.34,4.08,.53,.21,.11,0x47d7ff,'glow')
    }
    for(let j=0;j<4;j++){
      const w=.34+rng()*.33
      gem(b,q*(4.11+j*.48),w*1.03,4.88,w)
    }
    b(q*2.78,4.57,4.29,.047,2.15,.048,brass)
    lamp(q*2.78,3.08,4.29,1.46)
  }
  ring(b,0,5.69,3.72,1.41,.19,gold)
  spin(0,5.69,3.72,'y',.74,f=>gem(f,0,0,0,.9))
  for(let i=0;i<11;i++) {
    b(0,.035,5.15-i*.73,2.68,.068,.72,i%2?0x3e5995:blue,'leaf')
    for(const q of sides) b(q*1.24,.08,5.15-i*.73,.084,.043,.66,gold,'stone')
  }
}

function gardens(c) {
  const {box:b,solid:s,rng,lamp}=c
  for(let j=0;j<3;j++){
    const z=-3.51+j*.26,y=j*3.1,r=4.5-1.42*j
    for(const q of sides) for(const f of sides) {
      post(c,q*r,y,z+1.68*f,3.1,.61,ivory,gold,'stone')
      for(let k=0;k<3;k++) b(q*(r-.19*k),y+2.36+.23*k,z+1.68*f,.86+.35*k,.23,.74,ivory,'stone')
    }
    s(0,y+2.95,z,r*2+1.87,.31,4.87,ivory,'stone')
    b(0,y+3.12,z,r*2+1.89,.087,4.92,brass,'stone')
    for(const q of sides){
      planter(c,q*r*.79,y+3.17,z+2.12,r*.74+1,j%2?roses:lavender)
      for(let k=0;k<3;k++) drape(c,q*(r+.48-.41*k),y+3.28,z+2.47,6+Math.floor(rng()*8),j%2?roses:lavender)
      lamp(q*r*.78,y+2.42,z+1.86)
    }
    b(0,3.22+y,z,2*r+1.68,.17,4.76,0x7ab137,'grass')
    b(0,3.34+y,z,2.31,.1,4.8,0x55afcb)
  }
  s(0,.27,2.38,6.12,.54,4.41,ivory,'stone')
  b(0,.58,2.38,5.67,.11,4,0x3eafba,'glow')
  for(const q of sides) {
    for(let i=0;i<8;i++){
      const x=q*(.36+i*.116)
      b(x,4.95,-.25,.119,8.94,.26,pick(rng,[0x97e9f9,0x4ab1ed,0x93d8e6]),'plain')
      b(x,2.07,.19,.12,3.12,.14,pick(rng,[0x86d9eb,0x5ca7ed,0xb7e8ff]),'plain',-.27)
      b(x,9.34,-.64,.119,.17,.91,0x84e7ee)
      for(let j=0;j<7;j++) b(x,.71+rng()*8.69,-.074,.039,.08+rng()*.49,.04,0x8ce1f9,'glow')
    }
    for(let i=0;i<52;i++){
      const w=.068+rng()*.22
      b(q*rng()*1.41,.65+rng()**3*.62,.44+rng()*1.19,w,w,w,0x9fe5ef,'glow',rng(),0,rng())
    }
    planter(c,4.48*q,0,2.96,2.07)
  }
  post(c,0,9.3,-2.91,2.58,.53,walnut,oak)
  for(let k=0;k<9;k++){
    const a=k*tau/9,x=Math.cos(a)*1.76,z=-2.91+Math.sin(a)*1.64,y=11.46+rng()*1.18
    beam(b,0,10.36,-2.91,x,y,z,.27,oak)
    b(x,y,z,1.96,1.13,1.85,pick(rng,roses),'leaf')
    for(let n=0;n<26;n++) b(x+rng()*2.36-1.18,y+rng()*1.43-.55,z+rng()*2.29-1.14,.55,.49,.59,pick(rng,roses),'leaf')
  }
}

function pagoda(c) {
  const {box:b,solid:s,lamp}=c
  for(let k=0;k<4;k++){
    const r=3.63-.66*k,y=k*3.72
    for(const q of sides) {
      s(q*r,y+1.19,0,.24,2.38,2*r,red,'planks')
      s(q*r*.5,y+1.19,-r,r,2.38,.22,red,'planks')
      const gap=k?.12:.98
      s(q*(r+gap)*.5,y+1.19,r,r-gap,2.38,.22,red,'planks')
      for(const f of sides) post(c,q*r,y,r*f,2.52,.31,red,gold)
      windowAt(b,q*(r+gap)*.5,y+1.21,r+.14,(r-gap)*.69,1.35)
      lamp(q*(r+.72),y+2.17,r+.7,.88)
      b(q*(r+.72),y+2.59,r+.7,.046,.53,.046,gold)
    }
    s(0,y+2.44,0,r*2+1.84,.22,r*2+1.84,walnut,'wood')
    for(let i=0;i<5;i++){
      const w=r+1.31-i*.47
      s(0,y+2.64+.24*i,0,2*w,.272,2*w,i%2?0x254556:0x173148,'roof')
      for(const q of sides) for(const f of sides) {
        b(q*(w-.24),y+2.85+.24*i,f*(w-.24),.54,.21,.54,brass,'stone')
        if(!i) {
          for(let n=0;n<4;n++) b(q*(w+.15*n),y+2.78+n*.147,f*(w+.15*n),.46,.21,.46,n===3?gold:blue,'roof')
        }
      }
      if(!i) for(let j=-7;j<=7;j++)for(const q of sides){
        b(j*w/7,y+2.58,q*w,.096,.14,.24,gold,'stone')
        b(q*w,y+2.58,j*w/7,.24,.14,.096,gold,'stone')
      }
    }
  }
  post(c,0,14.74,0,3.38,.18,gold,brass,'stone')
  for(let i=0;i<7;i++) b(0,14.98+i*.37,0,1.27-i*.15,.134,1.27-i*.15,gold,'stone')
  gem(b,0,17.92,0,.47)
  for(const q of sides) planter(c,q*2.39,0,4.32,2.52)
}

function harp(c) {
  const {box:b,solid:s,spin,lamp}=c
  for(let i=0;i<6;i++) s(0,.14+i*.28,0,10.63-.5*i,.29,5.06-.49*i,i%2?gold:blue,'stone')
  post(c,-3.69,1.66,0,10.44,.78,ivory,gold,'stone')
  const crest=x=>10.41-.33*x+1.1*Math.sin(x*.88)
  for(let i=0;i<31;i++){
    const x=-3.72+i*.248,y=crest(x),bottom=2.07+Math.pow((x+3.72)/7.44,3)*5.97
    b(x,y,0,.32,.71,.88,brass,'stone')
    b(x,y+.42,0,.29,.19,1.02,gold,'stone')
    b(x,bottom,0,.38,.96,1.12,ivory,'stone')
    b(x,bottom+.41,0,.31,.16,1.29,gold,'stone')
    b(x,(y+bottom)*.5,0,.032,Math.abs(y-bottom)+.04,.032,i%4?0xffcd6b:0x87e5fd,'glow')
    b(x,y,.49,.11,.11,.09,i%2?ivory:blue)
  }
  // The harp strings stay visible all the way through the frame.
  for(let i=0;i<10;i++) {
    const x=-3.36+i*.744, h=.4+Math.pow((x+3.72)/7.44,3)*5.97
    s(x,1.68+h*.5,0,.748,h,.66,i%2?blue:ink,'stone')
    b(x,1.71+h*.5,.34,.075,h,.052,gold,'stone')
  }
  post(c,3.73,7.36,0,1.91,.54,brass,gold,'stone')
  // Pearl-inlaid sounding boards and a row of graduated pipe resonators.
  for(const q of sides) {
    for(let i=0;i<9;i++){
      const x=q*(1.22+i*.516),h=1.94+i*.73,z=-2.66+.145*i
      post(c,x,0,z,h,.36,i%2?blue:jade,gold,'stone')
      b(x,h-.63,z+.187,.22,.48,.04,ink)
      b(x,h-.39,z+.201,.26,.061,.041,0xffd979,'glow')
    }
    for(let i=0;i<6;i++) {
      const x=q*(3.46+i*.49),h=4.86-i*.56
      beam(b,x,.19,2.59,x+q*.81,h,2.59,.41,ivory,'stone',.38)
      b(x+q*.81,h,2.59,.35,.47,.35,gold,'stone',0,0,.78)
    }
    lamp(q*3.62,2.21,2.46)
  }
  spin(-3.71,13.43,0,'y',.48,f=>{
    gem(f,0,0,0,1.07)
    ring(f,0,0,0,1.43,.11,gold)
    ring(f,0,0,0,1.7,.1,brass,'x')
  })
}

function library(c) {
  const {box:b,solid:s,spin,lamp,rng}=c
  const bindings=[0xbc4432,0xa9682e,0x285983,0x1d836a,0x694682,0xeac88b]
  // Bookcases line three walls. Each volume has its own cloth binding.
  function shelf(x,z,side) {
    const at=(u,y,v,w,h,d,col,solid=false)=>{
      const put=solid?s:b
      if(side) put(x-side*v,y,z+u,d,h,w,col,'wood')
      else put(x+u,y,z+v,w,h,d,col,'wood')
    }
    at(0,3.37,0,3.48,6.73,.27,walnut,true)
    for(const q of sides) at(1.71*q,3.38,.26,.15,6.76,.64,cedar,true)
    for(let j=0;j<8;j++){
      const y=.32+.81*j
      at(0,y,.27,3.54,.13,.78,cedar)
      for(let i=-5;i<=5;i++){
        const h=.34+rng()*.31
        at(i*.29,y+.06+h*.5,.34,.268,h,.43+rng()*.11,pick(rng,bindings))
        if(i%3===0) at(i*.29,y+.17,.625,.24,.038,.061,gold)
      }
    }
  }
  for(const x of [-3.6,0,3.6]) shelf(x,-4.24,0)
  for(const q of sides){
    for(const z of [-2.18,1.42]) shelf(q*5.16,z,q)
    post(c,4.93*q,0,4.21,7,.64,ivory,gold,'stone')
    for(let j=0;j<10;j++){
      const x=q*(4.75-.5*j),y=5.56+Math.sqrt(25-x*x)*.68
      s(x,y,4.21,.57,1.34,.67,0x44326c,'stone')
      b(x,y-.68,4.21,.59,.19,.78,gold,'stone')
    }
    lamp(q*3.18,6.93,4.21,1.32)
  }
  for(let j=0;j<13;j++){
    const r=5.86*Math.sqrt(1-(j/13)**2)
    s(0,9.51+j*.31,0,2*r,.33,r*1.72,j%2?0x313766:0x443972,'roof')
    for(const q of sides) for(const f of [-1,0,1]){
      b(q*r,9.71+j*.31,f*r*.85,.17,.23,.17,gold,'stone')
      b(f*r,9.71+j*.31,q*r*.85,.17,.23,.17,gold,'stone')
    }
  }
  for(const q of sides) {
    s(q*5.11,8.07,0,.31,2.69,8.46,blue,'stone')
    for(let j=0;j<5;j++) b(q*5.29,8.06,-3.57+j*1.78,.07,1.81,.69,0xffb86a,'glow')
  }
  s(0,8.08,-4.28,10.43,2.72,.23,blue,'stone')
  for(const q of sides) {
    b(q*5.12,6.48,4.21,.55,2.65,.57,ivory,'stone')
    for(let i=0;i<4;i++) {
      const x=q*(4.74-.47*i)
      b(x,8.56+i*.13,4.21,.47,1.93-.25*i,.42,blue,'stone')
      b(x,8.81+i*.16,4.46,.21,.76-.17*i,.061,0xffcf6d,'glow')
    }
    lamp(q*3.59,3.97,-2.14,1.31)
    b(q*3.59,6.87,-2.14,.054,5.08,.054,brass)
  }
  ring(b,0,9.21,4.32,.93,.12,gold)
  gem(b,0,9.21,4.32,.49)
  s(0,.026,1.58,3.61,.052,6.53,0x903563,'leaf')
  for(const q of sides) b(q*1.63,.064,1.58,.096,.033,6.44,gold,'stone')
  gem(b,0,14.21,0,.94)
  post(c,0,0,0,.94,1.47,walnut,brass)
  s(0,1.03,0,3.02,.16,1.64,cedar,'planks')
  for(const q of sides) b(q*.53,1.24,0,1.06,.15,1.31,ivory,'sand',0,0,q*.18)
  spin(0,3.92,0,'y',.24,f=>{
    for(let i=0;i<13;i++) {
      const a=i*tau/13,x=Math.cos(a)*2.34,z=Math.sin(a)*2.34,y=Math.sin(2*a)*1.28
      f(x,y,z,.65,.15,.44,ivory,'sand',0,-a)
      for(const q of sides) f(x,y+q*.1,z,.7,.047,.49,bindings[i%6],'wood',0,-a)
    }
  })
}

function portal(c) {
  const {box:b,solid:s,lamp,spin,rng}=c
  for(let j=0;j<5;j++) s(0,.16+j*.29,0,11.52-.36*j,.3,10.44-.72*j,j%2?0x43516c:ink,'stone')
  for(const q of sides) for(const f of sides) {
    const x=q*4.29,z=f*2.82,h=f>0?4.39:8.83
    post(c,x,1.46,z,h,1.03,ink,blue,'stone')
    for(let j=0;j<7;j++){
      b(x,1.81+j*h/7,z,1.06,.06,1.07,j%2?brass:0x5480ee,j%2?'stone':'glow')
      b(x,2.13+j*h/7,z+.54,.171,.171,.066,0x65eaff,'glow',0,0,.785)
    }
    gem(b,x,2.64+h,z,1.09)
    lamp(x-.71*q,h+1.07,z+.13)
    for(let j=0;j<4;j++) b(x+(rng()-.5)*1.28,1.82,z+.62,.18,.72,.18,0x7e8df8,'stone')
  }
  for(const q of sides) for(let j=0;j<12;j++){
    const x=q*(4.36-.21*Math.sin(j*.52)),y=1.63+j*.441
    s(x,y,0,1.01,.46,1.21,j%2?blue:ink,'stone')
    b(x,y,.65,.58,.23,.094,brass,'stone')
  }
  const y=6.3
  ring(b,0,y,0,4.68,.56,ink,'z',56)
  ring(b,0,y,.31,4.78,.092,gold,'z',56)
  ring(b,0,y,-.31,4.78,.092,gold,'z',56)
  for(const q of sides) {
    spin(0,y,q*.32,'z',q*.14,f=>{
      const r=q===1?4.13:3.65
      ring(f,0,0,0,r,.12,0x43cffa,'z',56,'glow')
      for(let i=0;i<24;i++) {
        const a=i*tau/24,x=r*Math.cos(a),v=r*Math.sin(a)
        f(x,v,0,.41,.42,.26,i%2?blue:gold,'stone',0,0,a+.785)
        f(x,v,0,.18,.187,.33,i%2?0x9781ff:0x6eedff,'glow',0,0,a+.785)
      }
    })
  }
  for(let j=0;j<16;j++) {
    const a=tau*j/16
    b(5.25*Math.cos(a),y+5.25*Math.sin(a),0,1,.46,.54,blue,'stone',0,0,a)
    b(5.76*Math.cos(a),y+5.76*Math.sin(a),0,.41,.41,.41,0x67deff,'glow',0,0,a+.785)
  }
  spin(0,y,0,'y',.48,f=>{
    gem(f,0,0,0,1.43,[0x4f25a7,0x5554e0,0x6cb3ff,0xd7e9ff])
    ring(f,0,0,0,2.04,.073,0xd998ff,'x',36,'glow')
    for(let j=0;j<17;j++){
      const a=j*tau/17
      f(Math.cos(a)*2.27,Math.sin(2*a),Math.sin(a)*2.27,.13,.13,.14,0x79cbff,'glow')
    }
  })
}

export const sanctuaries=[
  {name:'Fisherman’s Hut',w:10,d:10,build:hut},
  {name:'Orchid Conservatory',w:11,d:10,build:glasshouse},
  {name:'Fogbound Lighthouse',w:8,d:8,build:lighthouse},
  {name:'Water Lily Shrine',w:10,d:10,build:lotus},
  {name:'Boatmen’s Market',w:12,d:10,build:market},
  {name:'Canoe Yard',w:12,d:11,build:boatyard},
  {name:'Starlight Observatory',w:11,d:11,build:observatory},
  {name:'Crystal Palace',w:12,d:12,build:crystalPalace},
  {name:'Hanging Gardens',w:12,d:11,build:gardens},
  {name:'Cloud Pagoda',w:11,d:11,build:pagoda},
  {name:'Wind Harp',w:12,d:8,build:harp},
  {name:'Celestial Library',w:12,d:11,build:library},
  {name:'Dawn Portal',w:12,d:11,build:portal}
]
