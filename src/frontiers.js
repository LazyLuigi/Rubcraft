// Local coordinates, metres. Each site has its own skyline and a walkable approach from +Z.
const sides=[-1,1], tau=Math.PI*2
const gold=0xf9b735, brass=0xb36a22, sun=0xffd781, bone=0xffefc6, dune=0xefbc73, honey=0xc9884b
const lapis=0x164477, jade=0x129aa0, mint=0x44e6ce, ruby=0xbf3039, plum=0x733063
const coal=0x282234, slate=0x443d52, iron=0x28252a, copper=0xd36c37, flame=0xff5309
const bark=0x4c271d, oak=0x8e4d27, cedar=0xc48143, clay=0xcd6036, adobe=0xe69355
const pick=(rng,colors)=>colors[Math.floor(rng()*colors.length)]

// A local panel with its positive depth facing out. Used on façades and tower returns.
function panel(box,x,y,z,yaw=0) {
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return (u,v,d,w,h,l,col,mat,roll=0)=>
    box(x+c*u+s*d,y+v,z-s*u+c*d,w,h,l,col,mat,0,yaw,roll)
}

function lattice(b,w,h,frame=lapis,glass=0xffac41) {
  b(0,0,0,w+.18,h+.2,.17,frame,'wood')
  b(0,0,.1,w,h,.064,glass,'glow')
  for(const s of sides) {
    b(0,s*h/2,.14,w+.31,.11,.21,gold)
    b(s*w/4,0,.15,.046,h,.073,frame)
  }
  b(0,0,.16,.061,h,.07,frame)
  b(0,.15*h,.16,w,.06,.09,frame)
  b(0,h/2+.18,.06,w*.65,.2,.2,frame)
  b(0,h/2+.26,.12,.17,.17,.17,gold,'plain',Math.PI/4)
}

function courses(b,rng,w,h,n,m,colors) {
  const dy=h/n, dx=w/m
  for(let j=0;j<n;j++) for(let i=0;i<m+(j%2);i++) {
    const a=Math.max(0,i-.5*(j%2)), c=Math.min(m,i+1-.5*(j%2))
    b((a+c)*dx*.5-w*.5,(j+.5)*dy,.01,(c-a)*dx-.023,dy-.025,.06+.065*rng(),pick(rng,colors),'stone')
  }
}

function dome({box,solid},x,y,z,r,h,colors) {
  const shape=[.69,.86,.98,1,.97,.9,.79,.64,.47,.29,.16]
  const dy=h/shape.length
  shape.forEach((v,j)=>{
    const a=r*v, b=a*.46, cy=y+(j+.5)*dy
    const c=j===1||j===9?gold:colors[j%colors.length]
    solid(x,cy,z,2*a,dy,2*b,c,'stone')
    box(x,cy,z,2*b,dy-.003,2*a,c,'stone')
    for(const s of sides) {
      box(x+s*.68*a,cy,z,.59*a,dy-.006,1.43*a,c,'stone')
      box(x,cy,z+s*.68*a,1.42*a,dy-.008,.59*a,c,'stone')
      box(x,cy,z+s*a,.11*r,dy+.008,.12*r,j%3?colors[0]:gold)
      box(x+s*a,cy,z,.12*r,dy+.008,.11*r,j%3?colors[0]:gold)
    }
  })
  box(x,y+h+.28*r,z,.076*r,.64*r,.076*r,gold)
  box(x,y+h+.18*r,z,.24*r,.24*r,.24*r,gold,'plain',0,.78,.78)
}

function carpet(box,x,y,z,w,d,a,b) {
  box(x,y+.028,z,w,.055,d,a)
  for(const s of sides) {
    box(x+s*w*.43,y+.063,z,.056*w,.025,d,b)
    box(x,y+.064,z+s*d*.41,w,.023,.09,b)
    for(let i=-5;i<=5;i++) box(x+i*w*.089,y+.028,z+s*(d*.5+.07),w*.05,.039,.18,bone)
  }
  for(const [size,col] of [[.5,b],[.35,a],[.16,bone]]) {
    const t=size*Math.min(w,d)
    box(x,y+.077-.04*size,z,t,.044,t,col,'plain',0,Math.PI/4)
  }
}

function urn(box,x,y,z,s,col,contents) {
  for(const [h,w,c] of [[.08,.46,col],[.25,.62,col],[.43,.68,col],[.61,.62,col],[.72,.5,col],[.8,.59,gold]]) {
    box(x,y+h*s,z,w*s,(h > .7 ? .09 : h < .1 ? .16 : .18)*s,w*s,c,'sand')
  }
  box(x,y+.85*s,z,.47*s,.06*s,.47*s,contents??bark)
}

function palms({box,solid,rng},x,z,h) {
  solid(x,h/2,z,.33,h,.33,oak,'bark')
  for(let j=.24;j<h;j+=.31) box(x,j,z,.42,.13,.43,j%1>.5?cedar:0x9f6533,'bark')
  for(let j=0;j<10;j++) {
    const a=tau*j/10, s=.73+rng()*.22
    const f=panel(box,x,h,z,a)
    for(let k=0;k<6;k++) {
      const w=(k<3?.56:.78-.12*k)*s
      const v=.41+.17*(j%2)-.098*(k-2)**2
      if(k>0) f(0,s*(v+.049*(2*k-5)),(.37*k-.015)*s,.13,.61,.12,0x608530,'leaf')
      f(0,s*v,(.17+.37*k)*s,w,.267,.45,
        pick(rng,[0x37782a,0x699f30,0x99be32,0x588f27]),'leaf')
    }
    if(j%2) f(0,-.18,.27,.25,.37,.31,0xb56926,'bark')
  }
}

function barrel(box,x,z,y=0) {
  box(x,y+.45,z,.73,.89,.73,oak,'planks')
  for(const s of sides) box(x,y+.45+s*.29,z,.77,.081,.77,iron)
  box(x,y+.91,z,.64,.046,.64,cedar,'wood')
  box(x+.16,y+.95,z-.12,.092,.057,.092,bark)
}

function ladder(box,x,y,z,h) {
  for(const s of sides) box(x+s*.34,y+h*.5,z,.087,h,.092,cedar,'wood')
  for(let a=.28;a<h-.19;a+=.29) box(x,y+a,z+.065,.75,.072,.062,oak,'wood')
}

// Segmented metalwork in the XY plane, for stationary and moving parts.
function ring(box,x,y,z,r,thick,depth,col,n=24) {
  for(let i=0;i<n;i++) {
    const a=i*tau/n
    box(x+Math.sin(a)*r,y+Math.cos(a)*r,z,tau*(r+thick*.35)/n,thick,depth,col,'plain',0,0,-a)
  }
}

function palace(ctx) {
  const {box,solid,lamp}=ctx
  // Central audience hall, accessible under a pointed entrance arch.
  solid(0,3,-4.32,8,6,.48,bone,'sand')
  solid(0,6,-1.12,8.34,.45,6.99,bone,'sand')
  solid(0,6.32,-1.12,8.62,.23,7.19,lapis,'stone')
  box(0,6.48,-1.12,8.78,.11,7.33,gold)
  dome(ctx,0,6.52,-1,3.38,4.35,[jade,0x219eaf,0x22b4b1,0x42c8bb])
  for(const s of sides) {
    solid(s*3.86,2.95,-1,.4,5.9,6.5,bone,'sand')
    solid(s*2.85,2.94,2,2.2,5.88,.61,bone,'sand')
    for(let j=0;j<4;j++) lattice(panel(box,s*4.06,2.9,-3.31+j*1.52,s*Math.PI/2),.8,2.6)
    lattice(panel(box,s*2.69,2.57,2.33),.89,2.29)
    solid(s*1.73,2,2.42,.41,4,.65,jade,'stone')
    for(let i=0;i<6;i++) {
      const x=1.69-(i+.55)*.14
      box(s*x,4+i*.29,2.24,2.2-2*x+1.6,.33,.68,bone,'sand')
      box(s*(2*x-1.83),4+i*.29,2.64,.36,.33,.21,i%2?lapis:gold)
    }
    for(const z of [-3.65,3.1]) {
      const x=s*4.72, h=z<0?10.4:7.8
      solid(x,h/2,z,1.69,h,1.69,dune,'sand')
      for(const d of [0,.38,h*.56,h-2.53,h-.46,h-.27]) {
        box(x,d+.1,z,1.9,.2,1.9,d===h-.27?gold:jade,'stone')
      }
      for(const t of sides) {
        lattice(panel(box,x,h-1.39,z+t*.85,t<0?Math.PI:0),.67,1.36)
        lattice(panel(box,x+t*.85,h-1.39,z,t*Math.PI/2),.67,1.36)
        box(x+t*.63,h*.29,z+.86,.089,h*.45,.09,bone)
      }
      dome(ctx,x,h,z,1.11,1.72,[jade,0x087d99,0x30bcc7])
    }
    for(let i=0;i<4;i++) {
      const z=4.88-i*1.45
      solid(2.42*s,.61,z,.35,1.22,.35,bone,'sand')
      box(2.42*s,1.18,z,.47,.11,.47,gold)
      lamp(2.42*s,1.48,z,.88)
    }
  }
  for(let i=-8;i<=8;i++) box(i*.448,5.84,2.58,.26,.26,.12,i%2?gold:jade,'plain',0,0,.785)
  carpet(box,0,0,2.4,2.33,5.7,lapis,gold)
  carpet(box,0,0,-2.36,3.55,2.82,jade,bone)
  lamp(0,5.42,-.8,1.65)
  for(const x of [-2,0,2]) lattice(panel(box,x,2.77,-4.06),1.25,2.48)
}

function temple({box,solid,rng,lamp,spin}) {
  for(const s of sides) {
    // Batter the two pylons, alternating bonded stone and inset lapis bands.
    for(let j=0;j<8;j++){
      const w=4.19-j*.136,d=3.14-j*.117,y=j*.89
      solid(s*3.55,y+.445,.4,w,.89,d,honey,'sand')
      courses(panel(box,s*3.55,y,.4+d/2),rng,w,.89,2,4,[dune,0xebaf61,0xe29b54,0xc7884f])
      box(s*3.55,y+.45,.4+d/2+.08,.49,.9,.1,lapis)
      box(s*3.55,y+.45,.4+d/2+.15,.3,.3,.09,j%2?gold:mint,'plain',0,0,.785)
    }
    for(const [y,w,c] of [[7.19,3.54,lapis],[7.38,3.8,gold],[7.66,4,bone]]) {
      box(s*3.55,y,.4,w,.26,w-.85,c,'sand')
    }
    for(let i=-4;i<=4;i++) box(s*3.55+.4*i,7.64,1.992,.18,.27,.061,i%2?lapis:jade)
    for(const z of [-2.32,-4.26]) for(const u of [1.71,4.65]){
      const x=s*u
      solid(x,2.4,z,.84,4.8,.84,dune,'sand')
      for(const y of [.22,.52,3.94,4.25,4.52]) box(x,y,z,1.13,.22,1.13,y===4.25?lapis:gold,'sand')
      solid(x,4.91,z,1.36,.41,1.36,bone,'stone')
    }
    const x=s*4.24,z=4.26
    solid(x,.39,z,1.66,.78,1.66,honey,'stone')
    for(let j=0;j<9;j++){
      const w=1.11-j*.059
      solid(x,.78+(j+.5)*.8,z,w,.8,w,dune,'sand')
      box(x,1.15+j*.8,z+w*.51,.22,.33,.057,j%2?jade:lapis,'plain',0,0,j*.785)
    }
    for(let i=0;i<5;i++) box(x,8.06+i*.15,z,.65-i*.12,.17,.65-i*.12,gold)
    lamp(s*1.23,3.89,.5,1.33)
    for(let j=0;j<9;j++){
      box(s*(.75+j*.35),5.41+.101*j,2.03,.39,1.22-j*.074,.17,j%3===0?gold:j%3===1?jade:lapis,'stone')
      box(s*(.75+j*.35),5.99+.064*j,2.05,.41,.13,.21,gold)
    }
  }
  solid(0,5.35,.4,5.11,1.91,2.44,dune,'sand')
  solid(0,5.31,-3.02,10.31,.43,4.33,0xeaab5d,'sand')
  box(0,4.44,.37,4.3,.21,2.84,lapis)
  spin(0,5.78,2.28,'z',.17,b=>{
    ring(b,0,0,0,.87,.24,.31,gold)
    for(let i=-4;i<=4;i++) b(0,i*.16,0,1.55*Math.sqrt(1-i*i/23),.163,.22,0xff842d,'glow')
    for(let i=0;i<12;i++){
      const a=i*tau/12
      b(1.11*Math.sin(a),1.11*Math.cos(a),0,.14,.29,.24,gold,'plain',0,0,-a)
    }
  })
  carpet(box,0,0,2.02,2.54,6.78,lapis,gold)
}

function souk({box,solid,lamp,rng}) {
  // Gabled awnings with striped silk, scalloped valances, tables of spices.
  for(const [x,z,ridge,c,alt] of [[-3.3,1.48,4.7,ruby,0xffcb70],[3.3,1.48,4.37,jade,bone],[0,-3.33,5.35,plum,gold]]) {
    for(const s of sides) {
      for(const t of sides){
        solid(x+s*2.02,1.54,z+t*1.67,.16,3.08,.16,bark,'wood')
        box(x+s*2.02,3.11,z+t*1.67,.23,.27,.23,gold)
      }
      solid(x,ridge/2,z+s*1.65,.18,ridge,.18,oak,'bark')
      lamp(x+s*1.6,2.77,z+1.89,.9)
    }
    const dy=(ridge-3.1)/5
    for(let i=-5;i<=5;i++) {
      const col=i%2?c:alt
      for(let j=0;j<5;j++) {
        const d=(j+.5)*.436
        const rise=ridge-(j+.5)*dy-.19*Math.sin(Math.PI*j/5)
        for(const s of sides) box(x+i*.432,rise,z+d*s,.433,.14,.53,col,'plain',s*Math.atan2(dy,.436))
      }
      for(const s of sides) {
        box(x+i*.432,2.95,z+2.17*s,.425,.36,.098,col)
        box(x+i*.432,2.76,z+2.17*s,.28,.13,.091,col)
        box(x+i*.432,2.65,z+2.17*s,.089,.15,.092,gold)
      }
    }
    box(x,ridge+.063,z,4.95,.13,.16,bark,'wood')
    box(x,ridge+.4,z,.075,.85,.079,oak)
    box(x+.47,ridge+.63,z,.91,.38,.068,c)
    box(x+.84,ridge+.63,z,.13,.4,.083,alt)
    solid(x,.4,z+.54,3.53,.8,.9,oak,'planks')
    box(x,.84,z+.54,3.71,.13,1.06,cedar,'wood')
    carpet(box,x,0,z+1.87,2.73,1.39,c,alt)
    for(let n=-2;n<=2;n++){
      const u=x+n*.66, dye=pick(rng,[0xffb200,0xace138,0xd73039,0x9b373b,0xff7226,0x63306d])
      box(u,1.02,z+.55,.62,.22,.71,brass,'wood')
      for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++)
        box(u+.166*a,1.13+rng()*.06,z+.55+.185*b,.165,.135,.18,dye,'sand',0,rng()*.2)
      box(u,1.27,z+.55,.25,.135,.33,dye,'sand')
    }
    for(let j=0;j<4;j++) urn(box,x-1.6+j*.76,0,z-1.09,.73+.56*rng(),pick(rng,[jade,clay,copper]),c)
  }
  for(const s of sides) {
    for(let j=0;j<3;j++) barrel(box,s*(3.46+j*.73),-3.58)
    urn(box,s*5,0,4.51,1.3,lapis,gold)
  }
}

function pyramid({box,solid,rng,lamp}) {
  // The cut in the southern terraces leaves a real vaulted passage.
  for(let i=0;i<15;i++) {
    const w=11.86-.702*i, y=i*.59, c=i%4?dune:0xe79847
    if(i<6) {
      const span=(w-2.82)*.5
      for(const s of sides) solid((1.41+span/2)*s,y+.295,0,span,.59,w,c,'sand')
    } else solid(0,y+.295,0,w,.59,w,c,'sand')
    const n=Math.floor(w/.92)
    for(const s of sides) {
      for(let j=0;j<n;j++){
        const d=w*((j+.5)/n-.5)
        const col=pick(rng,[0xebad5e,0xd69a59,0xffcc79,0xffdc97])
        if(i>=6||Math.abs(d)>1.88)
          box(d,y+.29,s*w*.5,w/n-.03,.55,.09,col,'stone')
        box(s*w*.5,y+.29,d,.091,.55,w/n-.03,col,'stone')
      }
      if(i%3===0) box(s*(w-.61)*.5,y+.61,0,.24,.086,w-.42,gold)
    }
  }
  for(let j=0;j<6;j++) {
    box(0,8.94+.23*j,0,1.85-.3*j,.25,1.85-.3*j,gold)
    box(0,8.96+.23*j,.935-.15*j,.19,.13,.067,0xffad39,'glow')
  }
  for(const s of sides){
    solid(s*1.58,2,5.52,.62,4,.63,lapis,'stone')
    for(let i=0;i<6;i++) box(s*1.58,.35+.66*i,5.52,.67,.11,.69,gold)
    for(const z of [-4.3,-1.7,1.7,4.3]) lamp(.99*s,2.96,z,1.1)
    for(let i=0;i<50;i++) {
      const a=i/50
      const x=s*(6.19-5.31*a)
      box(x,.09+8.85*a,0,.49,.18,1.53,i%5?bone:gold,'sand')
      for(const t of sides) box(x,.19+8.85*a,.83*t,.49,.38,.16,i%5?lapis:gold)
    }
    for(const z of [-2.64,-.91,.91,2.64]) box(s*1.35,1.63,z,.21,3.25,.25,lapis,'stone')
  }
  solid(0,4.09,4.35,3.89,.64,3.54,honey,'sand')
  for(let i=-5;i<=5;i++) box(i*.325,4.08,6.14,.28,.47,.12,i%2?jade:gold)
  carpet(box,0,0,1.62,2.21,7.89,0x962d23,gold)
}

function gardens(ctx) {
  const {box,solid,rng,lamp}=ctx
  function pool(x,y,z,w,d) {
    solid(x,y+.21,z,w,.42,d,jade,'stone')
    box(x,y+.424,z,w-.19,.06,d-.19,0x40c9d4)
    for(const s of sides) {
      solid(x+s*(w-.19)/2,y+.46,z,.19,.21,d,bone,'sand')
      solid(x,y+.46,z+s*(d-.19)/2,w,.21,.19,bone,'sand')
    }
    for(let i=0;i<12;i++)
      box(x+(rng()-.5)*(w-.72),y+.463,z+(rng()-.5)*(d-.61),.18+rng()*.23,.013,.043,0xa0f5e1)
  }
  for(let j=0;j<3;j++) {
    const y=j*2.09, z=3.35-3.35*j, w=6.9-1.24*j
    if(j) {
      for(const s of sides) solid(s*(w*.5-.25),y*.5,z,.52,y,2.95,dune,'sand')
      solid(0,y-.22,z,w,.44,3.06,honey,'stone')
      for(let n=-1;n<=1;n++) lamp(n*1.21,y-.79,z+1.22)
    }
    pool(0,y,z,w,3.13)
    for(const s of sides) {
      if(j<2) for(let k=0;k<6;k++)
        solid(s*(w*.5+.56),y+(k+1)*.177,z-1.5-k*.54,1.13,(k+1)*.354,.54,dune,'stone')
      for(let i=0;i<12;i++) {
        const x=s*(w*.5-.08), a=z-1.31+i*.231
        box(x,y+.68,a,.39,.33,.32,pick(rng,[0x55872b,0x97c536,0x5ba52d]),'leaf')
        box(x,y+.89,a,.12,.17,.13,pick(rng,[0xff3654,0xffe786,0xff8eca]))
        for(let l=0;l<(j?2+rng()*4:1);l++)
          box(x+.21*s,y+.51-l*.145,a,.17,.19,.21,0x649936,'leaf')
      }
    }
    if(j) for(let i=-5;i<=5;i++) {
      const x=i*.19, d=z+1.82
      box(x,y+.49,z+1.55,.19,.21,.71,i%2?mint:jade)
      box(x,y-.51,d+rng()*.1,.19,2.1,.19,pick(rng,[0x77e8e4,0x3ac6db,0xa3ffff]))
      box(x,y-1.5,d+.27,.22,.2+rng()*.31,.51,bone)
    }
  }
  for(const s of sides) {
    palms(ctx,4.79*s,-3.63,s<0?8.3:6.7)
    palms(ctx,4.89*s,3.87,s<0?4.8:5.7)
    urn(box,5.22*s,0,1.44,1.28,jade,0x88af26)
  }
  for(let j=0;j<5;j++){
    box(0,4.75+.46*j,-3.39,.33,.61,.33,brass)
    box(0,4.99+.46*j,-3.39,1.77-.28*j,.13,1.77-.28*j,gold)
  }
}

function citadel({box,solid,lamp,rng}) {
  function spire(x,z,w,h,top) {
    solid(x,h*.5,z,w,h,w,coal,'stone')
    const face=panel(box,x,0,z+w*.5)
    courses(face,rng,w,h,Math.ceil(h/.56),Math.ceil(w/.8),[0x393143,0x272637,slate,0x33303c])
    for(const s of sides) {
      for(const d of sides)
        box(x+s*w*.463,h*.48,z+d*w*.464,w*.17,.96*h,w*.17,0x241e29,'stone')
      for(let j=0;j<3;j++){
        const f=panel(box,x+s*w*.501,1.58+j*h*.31,z,s*Math.PI/2)
        f(0,0,.03,.31,1.19,.13,flame,'glow')
        f(0,.66,.05,.22,.21,.18,0xff9637,'glow')
      }
    }
    for(const y of [.22,h*.57,h-.21]) box(x,y,z,w+.32,.37,w+.32,iron,'stone')
    for(let i=0;i<3;i++) {
      face(0,1.38+i*h*.31,.11,.21,h*.17,.16,flame,'glow')
      face(0,1.38+i*h*.31,.21,.077,h*.13,.09,sun,'glow')
    }
    for(let k=0;k<11;k++){
      const d=(1-k/11)*(w+.65)
      box(x,h+(k+.5)*top/11,z,d,top/11+.012,d,k===2||k===7?0x982e29:0x49334a,'roof')
      if(k<8) box(x,h+k*top/11,z,d+.07,.093,d+.07,iron,'stone')
    }
    box(x,h+top+.62,z,.088,1.31,.088,brass)
    for(let i=0;i<6;i++) box(x+.13+i*.227,h+top+1-.093*Math.sin(i),z+.11*Math.sin(i),
      .245,.48-i*.051,.083,i===1?gold:ruby)
  }
  solid(0,3.98,-1.7,6.6,7.96,5.23,slate,'stone')
  solid(0,8,-1.7,7.18,.34,5.65,iron,'stone')
  spire(0,-1.71,3.95,10.05,5.25)
  for(const s of sides) {
    spire(s*4.44,-3.56,2.38,8.8,4.51)
    spire(s*3.59,2.69,2.65,6.99,4.11)
    solid(s*4.39,2.08,0,.58,4.16,6.32,slate,'stone')
    for(let k=-3;k<=3;k++) box(s*4.39,4.43,k,.82,.62,.65,coal,'stone')
    for(let j=0;j<6;j++){
      box(s*(1.9-.298*j),3.29+j*.33,3.1,.94,.39,.61,slate,'stone')
      box(s*(1.9-.298*j),3.29+j*.33,3.45,.42,.3,.11,copper)
    }
    lamp(s*1.72,2.41,3.52,1.4)
    for(let i=0;i<4;i++) box(s*(1.96+i*.37),8.56,.91,.26,.81,.45,coal,'stone')
  }
  solid(0,5.8,1.91,5,1.89,2.9,coal,'stone')
  for(let i=-2;i<=2;i++) lattice(panel(box,i*.91,5.74,3.38),.53,.92,copper,flame)
  for(let k=-4;k<=4;k++)box(k*.39,1.92,.98,.354,3.84,.17,k%2?0x62322c:bark,'wood')
  for(const y of [.39,1.88,3.1])box(0,y,1.11,3.69,.13,.17,iron)
  carpet(box,0,0,3.21,2.61,4.32,ruby,brass)
}

function glassworks({box,solid,lamp,rng,spin}) {
  // Twin flues with copper collars over an open kiln and a cooling bench.
  for(const [x,h] of [[-3.1,10.9],[-.18,8.74],[2.61,7.17]]){
    const z=-3.28
    solid(x,h/2,z,1.78,h,1.78,0x7d3931,'stone')
    courses(panel(box,x,0,z+.91),rng,1.8,h,Math.ceil(2*h),3,[0x9d4533,0x703732,0xa54e3a,0x6a3d3c])
    for(let j=0;j<4;j++) {
      const y=h-.24-j*1.36
      box(x,y,z,2.05,.24,2.05,iron)
      box(x,y+.13,z,2.1,.062,2.1,copper)
    }
    box(x,h+.013,z,1.48,.06,1.48,flame,'glow')
    for(let i=0;i<14;i++){
      const s=.11+rng()*.18
      box(x+rng()-.5,h+rng()*1.66,z+rng()-.5,s,s*1.31,s,0xff7d19,'glow')
    }
    for(const side of sides){
      box(x+.78*side,2.5,-1.79,.24,4.92,1.51,copper,'stone')
      for(let j=0;j<5;j++) box(x+.78*side,1.66+j*.71,-1.08,.35,.17,.4,iron)
    }
  }
  solid(-1.88,1.53,-.42,5.87,3.06,2.83,slate,'stone')
  for(let j=0;j<6;j++) solid(-1.88,3.21+j*.34,-.53,6-j*.45,.34,3.16-j*.21,j%2?0x923934:0x602832,'roof')
  for(const x of [-3.23,-.52]){
    box(x,1.5,1.03,1.84,1.84,.14,flame,'glow')
    for(let j=-3;j<=3;j++) box(x+j*.219,1.26,1.12,.226,1.08+rng()*.93,.095,0xffb534,'glow')
    for(let j=0;j<=12;j++){
      const a=j*Math.PI/12
      box(x+Math.cos(a)*1.01,1.81+Math.sin(a),1.18,.39,.28,.48,j===6?gold:iron,'stone',0,0,a)
    }
    for(const side of sides) box(x+side*1.02,1.02,1.18,.34,1.65,.42,iron)
    solid(x,.39,1.37,2.54,.78,1.15,iron,'stone')
    for(let j=0;j<5;j++) box(x+(j-2)*.34,1.33,1.26,.092,1.07,.15,iron)
  }
  solid(3.21,2.68,-.95,3.52,.41,4.69,copper,'roof')
  for(const x of [1.71,4.67]){
    solid(x,1.29,.94,.3,2.58,.31,iron)
    lamp(x,2.14,1.39)
  }
  spin(3.21,1.28,1,'z',.72,b=>{
    ring(b,0,0,0,.89,.181,.22,copper)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      b(Math.sin(a),Math.cos(a),0,.22,.32,.27,brass,'plain',0,0,-a)
      b(0,0,0,.11,1.82,.13,iron,'plain',0,0,a)
    }
    b(0,0,0,.42,.42,.55,gold)
  })
  for(const x of [-2.7,2.7]) {
    solid(x,.39,3.89,3.88,.78,1.1,bark,'planks')
    box(x,.87,3.89,4.08,.18,1.29,slate,'stone')
    for(let i=-3;i<=3;i++){
      const u=x+.52*i,c=pick(rng,[mint,0xff9023,0x228beb,0xbd62f0,0xff4765])
      const h=.31+rng()*.29
      box(u,.96+h*.5,3.89,.34,h,.36,c)
      box(u-.1,1+h*.5,4.077,.041,h*.61,.015,bone,'glow')
      box(u,1.07+h,3.89,.16,.23,.17,c)
      box(u,1.2+h,3.89,.21,.056,.21,gold)
    }
  }
}

function gate({box,solid,lamp,rng}) {
  // Through gate with a raised portcullis and a pair of stepped lava sluices.
  for(const s of sides){
    const x=4.04*s
    solid(x,4.56,-.44,3.6,9.12,4.42,coal,'stone')
    for(const side of sides) {
      const f=panel(box,x,0,-.44+side*2.235,side<0?Math.PI:0)
      courses(f,rng,3.59,9.11,14,4,[slate,0x4c3b4a,0x392c36,0x332a3c])
      for(const a of sides) f(a*1.36,4.14,.11,.39,8.28,.53,iron,'stone')
      for(let i=0;i<4;i++) {
        f(0,8.18+i*.35,.22,3.88+i*.15,.36,.95,i===1?copper:coal,'stone')
        f(-1.38+.92*i,9.92,.21,.57,1.06,1.04,iron,'stone')
      }
    }
    solid(x,9.22,-.44,3.89,.32,4.82,slate,'stone')
    solid(x,6.98,2.23,2.4,.56,1.58,iron,'stone')
    for(let i=-2;i<=2;i++){
      const d=2.84+rng()*.12
      box(x+i*.252,3.79,d,.256,7.14,.28,flame,'glow')
      for(let j=0;j<5;j++) box(x+i*.252,.74+rng()*6.17,d+.151,.129,.15+rng()*.57,.04,0xffad25,'glow')
    }
    solid(x,.38,3.22,2.86,.76,3.62,iron,'stone')
    box(x,.77,3.21,2.58,.11,3.22,flame,'glow')
    for(let j=0;j<26;j++) {
      const a=.06+rng()*.17
      box(x+rng()*1.73-.88,.84+rng()*.97,2.93+rng()*.83,a,1.31*a,a,sun,'glow')
    }
    for(const t of sides) solid(x+t*1.12*s,4.52,2.19,.52,8.99,.74,coal,'stone')
    lamp(1.95*s,3.72,1.92,1.41)
  }
  solid(0,7.05,-.36,5.03,2.49,4.45,slate,'stone')
  for(let i=-5;i<=5;i++){
    box(i*.42,5.31,1.38,.164,2.4,.24,iron)
    box(i*.42,4.12,1.39,.27,.25,.25,brass,'plain',0,0,.785)
    box(i*.431,8.73,-.33,.25,.92,4.43,coal,'stone')
  }
  for(const y of [4.57,5.36,6.15])box(0,y,1.43,4.68,.17,.31,iron)
  for(let i=-3;i<=3;i++) {
    const x=i*.67
    box(x,6.85,1.95,.49,.49,.29,copper,'stone',0,0,.785)
    box(x,6.85,2.13,.19,.19,.12,flame,'glow',0,0,.785)
  }
}

function colossus({box,solid,rng}) {
  // A horned basalt guardian kneels above an incandescent core.
  for(let j=0;j<3;j++) {
    solid(0,.35+j*.7,-.42,10.8-j*.88,.7,8.4-j*.73,slate,'stone')
    for(let i=-6;i<=6;i++)
      box(i*.63,.36+j*.7,3.79-.365*j,.22,.22,.11,i%2?copper:flame,i%2?'stone':'glow',0,0,.785)
  }
  for(const s of sides){
    const x=s*2.19
    solid(x,3.13,-1,2.87,2.21,4.92,coal,'stone')
    solid(x,4.63,.88,2.55,3.06,2.89,slate,'stone')
    for(let j=-1;j<=1;j++) box(x+j*.82,3.21,2.24,.76,2.09,1.06,coal,'stone')
    for(const t of [3.7,4.07,5.53]) box(x,t,.89,2.68,.17,3.02,copper)
    solid(4.36*s,9.74,-.55,2.58,2.61,3.39,slate,'stone')
    solid(4.57*s,7.46,.06,2.08,2.81,2.47,coal,'stone')
    solid(4.13*s,6.18,1.79,2.12,1.89,4.92,slate,'stone')
    for(const z of [1.56,2.13,3.67]) box(4.13*s,6.18,z,2.23,2.01,.22,copper)
    for(let j=0;j<4;j++){
      box((4.68-j*.49)*s,6.48,4.25,.44,1.34,.83,coal,'stone')
      box((4.68-j*.49)*s,7.22,4.33,.42,.26,.61,copper)
    }
    for(let j=0;j<3;j++) {
      const h=1.95-j*.48
      box(s*(4.15+j*.66),11+h*.34,-.47,.56,h,.99,coal,'stone',0,0,-s*.28)
    }
  }
  solid(0,7.63,-1.18,6.12,6.17,4.2,coal,'stone')
  for(let j=0;j<9;j++){
    const t=j/8
    for(const s of sides) {
      box(s*(1.48+t*.77),6.23+j*.5,1.02,1.39+t*.89,.41,.69,slate,'stone',0,0,s*.22)
      box(s*(1.45+t*.77),6.03+j*.5,1.01,1.39+t*.89,.069,.51,flame,'glow',0,0,s*.22)
    }
  }
  ring(box,0,8.42,1.51,1.46,.28,.34,copper)
  for(let i=-5;i<=5;i++) box(0,8.42+i*.23,1.52,2.66*Math.sqrt(1-i*i/36),.24,.31,flame,'glow')
  box(0,8.42,1.76,1.18,1.18,.41,sun,'glow',0,0,.785)
  solid(0,12.88,-1.18,4.7,4.5,4.22,slate,'stone')
  solid(0,11.44,.48,3.21,1.81,2.41,coal,'stone')
  box(0,11.72,1.69,2.79,.46,.17,flame,'glow')
  for(let i=-3;i<=3;i++) box(i*.4,11.87,1.82,.21,.29,.12,bone,'stone')
  for(const s of sides){
    box(s*1.17,13.07,1.11,1.67,.53,.42,flame,'glow',0,0,s*.28)
    box(s*1.17,13.07,1.34,.44,.49,.11,sun,'glow')
    box(s*1.17,13.69,1.31,2.38,.62,1.23,coal,'stone',0,0,s*.28)
    box(s*1.93,11.97,1.23,.57,.97,.82,copper,'stone',0,0,s*.26)
    for(let i=0;i<10;i++){
      const w=1.21-.1*i
      box(s*(2.14+1.79*Math.sin(i*.25)),14.44+i*.43,-1.03,w,.66,w+.37,i===2||i===4?copper:coal,'stone')
    }
  }
  for(let i=-2;i<=2;i++) box(i*.68,15.46,-1.1,.44,1.84-Math.abs(i)*.45,1.26,copper,'stone')
  for(let i=0;i<72;i++){
    const s=.08+rng()*.23
    box((rng()-.5)*8,2.29+rng()*3.84,2.83+rng()*.61,s,s*1.41,s,flame,'glow')
  }
}

function mine({box,solid,lamp,rng,spin}) {
  for(const s of sides) {
    for(const z of [-3.37,.68]){
      solid(2.13*s,5.64,z,.46,11.28,.46,bark,'wood')
      solid(2.13*s,.64,z,.81,1.28,.81,slate,'stone')
      for(let j=0;j<4;j++) {
        const y=1.48+2.55*j
        box(0,y,z,4.92,.29,.49,cedar,'wood')
        box(s*2.13,y,z,.59,.41,.58,iron)
        box(s*2.13,y,z+.314,.16,.16,.069,brass)
        if(j>0) box(0,y+1.29,z+s*.13,.26,4.83,.24,oak,'wood',0,0,s*1.04)
      }
    }
    for(let i=0;i<4;i++) {
      const z=-1.38,y=1.77+i*2.56
      box(s*2.13,y,z,.46,.31,4.65,cedar,'wood')
      for(const t of sides) box(s*2.13+.116*t,y+1.04,z,.2,4.57,.22,oak,'wood',t*1.07)
    }
    box(s*3.47,4.53,-1.59,.41,9.37,.52,bark,'wood',0,0,.32*s)
    solid(s*4.9,.53,-1.59,1.12,1.06,1.11,slate,'stone')
    lamp(s*1.73,3.54,.99,1.34)
    for(let j=0;j<5;j++) barrel(box,s*(3.25+j%3),2.71+Math.floor(j/3))
  }
  solid(0,11.44,-1.33,5.39,.38,5.01,cedar,'planks')
  for(let i=-6;i<=6;i++){
    box(i*.397,11.98,1.09,.092,.89,.12,bark,'wood')
    box(i*.39,11.27,1.23,.19,.137,.21,iron)
  }
  box(0,12.41,1.08,5.42,.12,.17,bark,'wood')
  for(const s of sides) {
    solid(s*1.68,12.97,-.65,.42,2.78,.52,bark,'wood')
    for(let i=0;i<7;i++)
      box(s*(2.88-i*.416),14.14+i*.226,-1.28,.53,.27,5.19,i%2?0xa13d28:clay,'roof')
    box(s*1.22,7.36,1.42,.082,12.94,.085,iron)
  }
  box(0,15.72,-1.28,.49,.33,5.33,bark,'wood')
  box(0,13.87,-.65,3.51,.46,.39,bark,'wood')
  box(0,13.87,.36,.33,.33,2.19,iron)
  spin(0,13.87,1.41,'z',.55,b=>{
    for(const r of [1.12,1.31]) ring(b,0,0,0,r,.157,.32,r>1.2?iron:copper)
    for(let j=0;j<6;j++) b(0,0,0,.139,2.39,.19,brass,'plain',0,0,j*Math.PI/6)
    b(0,0,0,.46,.46,.52,copper)
  })
  for(let i=0;i<20;i++) box(0,.067,5.46-.49*i,2.29,.134,.21,oak,'wood')
  for(const s of sides) box(s*.73,.174,.82,.111,.14,9.72,slate)
  solid(0,.97,3.32,1.81,1.01,2.12,iron,'stone')
  for(const y of [.53,1.44]) box(0,y,3.32,1.99,.16,2.29,copper)
  for(const s of sides) for(const t of sides) box(.81*s,.41,3.32+.76*t,.28,.59,.58,slate)
  for(let i=0;i<24;i++) {
    const x=rng()*1.34-.67,z=3.32+rng()*1.67-.84,h=.28+rng()
    box(x,1.42+h*.43,z,.226,h,.217,pick(rng,[0x194594,0x24b9ef,0x42dbff]),'plain',0,.52,-x*.56)
    box(x+x*.27*h,1.44+h*.91,z,.128,.26,.13,mint,'glow',0,.52,-x*.56)
  }
  ladder(box,-2.61,0,1.16,12.48)
}

function cactus({box,solid},x,z,h) {
  solid(x,h/2,z,.33,h,.33,0x40752f,'leaf')
  for(const s of sides) {
    const y=h*(s<0?.29:.54)
    box(x+s*.36,y,z,.59,.26,.26,0x5c912f,'leaf')
    box(x+s*.63,y+h*.137,z,.26,h*.35,.27,0x698e32,'leaf')
    box(x+s*.63,y+h*.32,z,.16,.11,.17,0xef3353)
    for(let i=0;i<6;i++) box(x+.124*s,.21+i*h*.15,z+.16,.04,.05,.058,sun)
  }
}

function pueblo(ctx) {
  const {box,solid,lamp,rng}=ctx
  function casa(x,y,z,w,d,h,col) {
    solid(x,y+h/2,z,w,h,d,col,'sand')
    solid(x,y+h,z,w+.19,.18,d+.18,bone,'sand')
    for(const side of sides) {
      const face=panel(box,x,y,z+side*d/2,side<0?Math.PI:0)
      for(let i=.28;i<w;i+=.57)
        face(i-w*.5,h-.24,.11,.17,.19,.45,bark,'bark')
      face(0,h-.58,.026,w,.13,.083,clay)
      for(const s of sides) {
        lattice(panel(box,x+s*w*.343,y+1.63,z+side*d/2,side<0?Math.PI:0),.55,.72,bark)
        face(s*w*.34,1.05,.17,.84,.13,.45,cedar,'wood')
        face(s*w*.34,.92,.19,.69,.07,.29,ruby)
      }
      face(0,1,.072,1.16,2,.15,bark,'wood')
      face(0,.97,.17,.92,1.92,.12,0x1d7b79,'planks')
      face(0,2.05,.2,1.52,.17,.23,oak,'wood')
      face(.32,.97,.29,.12,.13,.11,gold)
    }
    for(const s of sides) lattice(panel(box,x+s*w*.5,y+1.67,z,s*Math.PI/2),.73,.91,oak)
    lamp(x-.86,y+1.94,z+d*.5+.34,.81)
    for(let j=0;j<6;j++) box(x+rng()*w-w/2,y+.3+rng()*.52,z+d*.5,.34,.15,.046,honey,'sand')
  }
  casa(0,0,-1.53,10.26,6.34,3.12,adobe)
  casa(-1.04,3.21,-1.96,7.88,4.92,3.32,0xdd733d)
  casa(-2.51,6.62,-2.33,4.46,3.61,3.15,dune)
  casa(3.21,0,3.28,4.22,3.28,2.94,clay)
  casa(-3.48,0,3.12,3.76,2.91,2.96,0xd78c5c)
  for(const s of sides){
    solid(-2.5+s*1.84,10.27,-2.29,.52,.89,3.44,adobe,'sand')
    for(let i=0;i<5;i++) box(-2.5+s*1.84,10.87,-3.83+i*.74,.52,.39,.39,adobe,'sand')
    solid(-2.5,10.26,-2.29+s*1.54,3.51,.85,.39,adobe,'sand')
    for(let i=0;i<5;i++) box(-4+i*.75,10.87,-2.29+s*1.54,.39,.39,.39,adobe,'sand')
  }
  ladder(box,1.54,3.08,.77,4.23)
  ladder(box,-.71,6.69,-.27,4.12)
  ladder(box,-1.21,.04,2.06,3.63)
  for(let j=0;j<5;j++) urn(box,3.77,3.22,-3.37+j*.93,.94, j%2?jade:honey, clay)
  for(let j=0;j<3;j++) urn(box,-3.91+j*.89,3.08,3.36,.94,j%2?clay:jade)
  cactus(ctx,5.27,1.77,2.21)
  cactus(ctx,-5.43,-.11,3.34)
  carpet(box,0,0,3.96,1.76,2.63,jade,bone)
}

function relay(ctx) {
  const {box,solid,lamp,rng}=ctx
  // Two-storey roadside inn with a timber veranda and a horseshoe sign.
  solid(0,3.14,-1.22,8.52,6.28,5.76,0xb56833,'planks')
  solid(0,3.26,2.91,10.37,.29,2.96,cedar,'wood')
  for(const s of sides) {
    for(const z of [-4.02,1.52,4.04]){
      solid(s*4.12,3.49,z,.33,6.98,.33,bark,'wood')
      for(const y of [.19,3.24,6.13]) box(s*4.12,y,z,.46,.34,.46,oak,'wood')
    }
    for(let j=0;j<4;j++) {
      lattice(panel(box,s*4.26,1.68+3.06*(j%2),j<2?-2.79:.33,s*Math.PI/2),1.27,1.19,bark)
    }
    for(const y of [1.68,4.76]){
      lattice(panel(box,s*2.67,y,1.68),1.47,1.32,bark)
      for(const t of sides) box(s*2.67+t*.99,y,1.76,.39,1.51,.15,0x166d74,'planks')
    }
    solid(s*1.39,3.34,4.07,.23,6.68,.22,bark,'wood')
    for(const y of [3.02,6.23]) {
      box(s*3.29,y,4.06,3.69,.28,.29,oak,'wood')
      for(const t of sides) box(s*3+t*.84,y-.46,4.06,.17,1.31,.16,cedar,'wood',0,0,t*.84)
      lamp(s*2.79,y-.53,4.09,.99)
    }
    for(let i=0;i<9;i++) box(s*(1.49+i*.32),3.94,4.04,.086,1.09,.099,oak,'wood')
    box(s*2.88,4.51,4.04,3.22,.13,.2,bark,'wood')
    for(let k=0;k<8;k++) {
      const z=-.08+s*(4.4-k*.55)
      solid(0,6.5+.24*k,z,10.02,.29,.68,ruby,'roof')
      for(let i=-8;i<=8;i++)
        box(i*.579,6.68+.24*k,z,.52,.12,.67,pick(rng,[0xb54629,clay,0x9a372b,0xb65a34]),'roof',s*.38)
    }
    for(let j=0;j<3;j++) barrel(box,s*(4.72+.21*j),2.07+j*.89)
  }
  for(const y of [1.13,4.54]) {
    box(0,y,1.76,1.96,2.26,.21,iron,'wood')
    for(const s of sides) {
      box(s*.45,y,1.91,.84,2.09,.13,oak,'planks')
      box(s*.21,y,2.03,.13,.09,.13,gold)
    }
  }
  for(const x of [-1.4,1.4]) box(x,6.37,4.46,.24,.31,.71,oak,'wood')
  box(0,6.47,4.81,4.64,1.57,.26,bark,'wood')
  for(const y of [5.74,7.19]) box(0,y,4.96,4.7,.12,.17,brass)
  for(let j=-7;j<=7;j++){
    const a=j*.258
    box(.59*Math.sin(a),6.59-.57*Math.cos(a),5.03,.156,.17,.15,gold,'plain',0,0,a)
  }
  for(const s of sides) for(let j=0;j<3;j++) box((1.09+j*.33)*s,6.44,5.03,.22,.21,.16,j===0?ruby:bone,'plain',0,0,.785)
  cactus(ctx,-5.34,-2.21,3.31)
  ladder(box,4.78,0,4.56,4.04)
}

function aqueduct(ctx) {
  const {box,solid,lamp,rng}=ctx
  const colors=[0xd4814b,0xac5335,0xd46838,0xc8653f,0xe68c53]
  // Two galleries of true open arches, with dressed voussoirs and imposts.
  for(const [y,n,rise] of [[0,3,3.31],[5.81,5,1.96]]){
    const step=10.82/n, r=step*.5-.28
    for(let i=0;i<=n;i++) {
      const x=-5.41+step*i
      solid(x,y+rise*.5,0,.61,rise,2.42,clay,'stone')
      for(let j=0;j<Math.floor(rise/.38);j++)
        box(x,y+j*.38+.21,0,.69,.356,2.51,pick(rng,colors),'stone')
      for(const a of [.18,rise-.11]) solid(x,y+a,0,.94,.33,2.76,honey,'stone')
      if(i===n) continue
      const u=x+step*.5
      for(let k=0;k<13;k++) {
        const a=(k+.5)*Math.PI/13
        const dx=r*Math.cos(a),h=r*Math.sin(a)
        box(u+dx,y+rise+h,0,.49,Math.PI*r/13+.036,2.68,k===6?bone:pick(rng,colors),'stone',0,0,a)
      }
      for(const s of sides) for(let j=0;j<6;j++){
        const w=r/6,a=w*(j+.5), low=Math.sqrt(r*r-a*a)
        solid(u+s*a,y+rise+(r+.44+low)*.5,0,w,r+.44-low,2.37,clay,'stone')
      }
    }
    const cap=y+rise+r+.44
    solid(0,cap+.27,0,11.84,.54,2.86,adobe,'stone')
    for(const s of sides) {
      for(let k=-10;k<=10;k++) box(.55*k,cap+.26,s*1.46,.52,.49,.31,pick(rng,colors),'stone')
      box(0,cap+.54,s*1.4,12.04,.096,.54,bone,'sand')
    }
  }
  for(const s of sides) {
    solid(0,9.92,1.13*s,11.85,.94,.46,clay,'stone')
    box(0,10.47,1.13*s,12.04,.17,.66,dune,'stone')
    for(let j=-2;j<=2;j++) lamp(j*2.17,9.94,1.52*s,.91)
  }
  box(0,10,0,11.96,.14,1.83,0x24bfc8)
  for(let j=0;j<27;j++) box(rng()*11-5.5,10.081,rng()*1.46-.73,.23+.39*rng(),.012,.063,mint)
  for(const s of sides){
    solid(5.41*s,.51,0,1.12,1.02,4.19,adobe,'stone')
    for(let j=0;j<10;j++) {
      const z=.14*j-.63
      box(s*(6.09+.18*rng()),5.24,z,.46,9.66,.15,pick(rng,[0x87eafa,0x30bccf,0x41c8da]))
      box(s*5.87,10,z,.86,.21,.155,mint)
    }
    for(let j=0;j<20;j++) box(s*(5.68+rng()*.44),.53+rng()*.39,2*rng()-1,.31,.25,.32,0xe3ffff)
    cactus(ctx,s*4.46,2.86,1.83+rng()*.86)
  }
  for(const s of sides) {
    solid(0,.23,s*2.19,11.91,.46,.42,dune,'stone')
    for(const x of [-4,-2,2,4]) lamp(x,.75,s*2.19)
  }
  box(0,.09,0,11.83,.18,4,0x1ba1b7)
  for(let j=0;j<35;j++) box(rng()*11-5.5,.19,rng()*3.92-1.96,.37,.017,.089,mint)
}

export const frontiers=[
  {name:'Palace of Turquoise Waters',w:12,d:11.5,build:palace},
  {name:'Temple of the Sun Disk',w:12,d:11.5,build:temple},
  {name:'Spice Bazaar',w:12,d:11,build:souk},
  {name:'Hundred-Step Pyramid',w:12,d:12,build:pyramid},
  {name:'Oasis Terrace Gardens',w:12,d:11,build:gardens},
  {name:'Obsidian Citadel',w:12,d:11.5,build:citadel},
  {name:'Inferno Glassworks',w:11,d:10,build:glassworks},
  {name:'Ember Gate',w:12,d:11,build:gate},
  {name:'Lava Colossus',w:12,d:10,build:colossus},
  {name:'Blue Vein Mine',w:11.5,d:11.5,build:mine},
  {name:'Sunset Pueblo',w:12,d:11,build:pueblo},
  {name:'Caravan Inn',w:12,d:10,build:relay},
  {name:'Red Arch Aqueduct',w:12,d:7,build:aqueduct}
]
