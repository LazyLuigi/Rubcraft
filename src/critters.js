// Small inhabitants, in metres. The thorax is the origin in flight.
// Walking poses keep the planted feet on the local Y=0 plane.
const {sin,cos,atan2,hypot,max}=Math
const sides=[-1,1]
const ink=0x211c33, honey=0xffb42e, ice=0xcbf5ff

// Each panel is measured from the wing root, including the markings.
function wing(box,s,angle,x,y,z,r,w,h,d,color){
  box(s*(x+r*cos(angle)),y+r*sin(angle),z,w,h,d,color,0,0,s*angle)
}

function fly({box,time:t,phase}){
  const a=.27+.77*sin(57*t+.17*phase)
  box(0,0,-.015,.034,.032,.045,0x19555d)
  box(0,.002,.015,.039,.037,.036,ink)
  for(const s of sides){
    box(.015*s,.006,.029,.016,.025,.02,0xd03137)
    wing(box,s,a,.011,.012,-.006,.032,.065,.006,.034,0xb6e5f4)
  }
}

function bee({box,time:t,phase}){
  const a=.49+.86*sin(42*t+.16*phase)
  box(0,0,-.01,.066,.059,.096,0x3e231d)
  box(0,0,-.051,.059,.054,.03,honey)
  box(0,0,-.019,.069,.061,.019,0xffcb38)
  box(0,.003,.026,.072,.062,.032,0xf79315)
  box(0,.004,.054,.059,.05,.033,0x503122)
  for(const s of sides){
    box(.024*s,.009,.065,.017,.024,.021,ink)
    wing(box,s,a,.019,.019,.003,.045,.099,.009,.057,ice)
  }
}

function butterfly({box,time:t,phase}){
  const a=.47+.79*sin(t*12+.11*phase+.46*sin(t*3))
  box(0,0,-.006,.024,.023,.129,ink)
  box(0,.008,.062,.035,.035,.037,0x452241)
  for(const s of sides){
    // Narrow indigo margins remain visible from above and below.
    wing(box,s,a,.008,.002,.044,.084,.173,.01,.117,0x361c50)
    wing(box,s,a,.008,.002,.044,.079,.131,.014,.091,0xff632d)
    wing(box,s,a,.008,.002,-.045,.066,.127,.009,.092,0x4d214e)
    wing(box,s,a,.008,.002,-.045,.061,.096,.014,.073,0xffc239)
  }
}

function moth({box,time:t,phase}){
  const a=.26+.67*sin(t*22+.12*phase+.7*sin(3*t))
  box(0,0,-.006,.032,.031,.127,0xbaa475)
  box(0,.005,.051,.041,.046,.048,0xffedb5)
  for(const s of sides){
    wing(box,s,a,.009,.007,.029,.071,.149,.009,.094,0x8befbf)
    wing(box,s,a,.009,.007,.034,.092,.03,.013,.028,0x815184)
    wing(box,s,a,.009,.007,-.049,.051,.106,.007,.081,0x57cfa7)
    wing(box,s,a,.009,.007,-.101,.073,.023,.011,.073,0xffefa0)
  }
}

function dragonfly({box,time:t,phase}){
  const beat=34*t+.12*phase
  box(0,0,.039,.044,.044,.097,0x0c8ba8)
  box(0,0,-.051,.023,.023,.111,0x2ad9ff)
  box(0,0,-.12,.021,.021,.038,0x194979)
  box(0,0,-.144,.018,.018,.016,0x5aeaff)
  for(const s of sides){
    box(s*.018,.007,.091,.032,.034,.036,0xc0f354)
    wing(box,s,.12+.53*sin(beat),.012,.013,.063,.098,.198,.007,.037,ice)
    wing(box,s,.09+.48*sin(beat-1.6),.012,.013,.017,.082,.168,.008,.045,0x85e2ef)
  }
}

function firefly({box,time:t,phase}){
  const a=.59+.71*sin(31*t+.09*phase)
  const wave=.5+.5*sin(t*4.4+.68*sin(t*1.7)), pulse=wave*wave
  const w=.026+.019*pulse
  const light=(159+96*pulse)<<16|(187+68*pulse)<<8|(36+157*pulse)|0
  box(0,0,-.03,w,w,.044,light)
  box(0,0,.006,.036,.034,.038,0x222334)
  box(0,.002,.029,.033,.031,.023,0xff772a)
  box(0,.006,.038,.036,.014,.013,ink)
  for(const s of sides)wing(box,s,a,.011,.011,-.006,.032,.073,.006,.034,0xf9ecc7)
}

// A segment's local X axis connects its joints. For a foot, Y is the
// contact height, so compensate for the thickness of the tilted segment.
function link(box,x,y,z,X,Y,Z,h,d,color,foot=false){
  const dx=X-x,dy=Y-y+(foot?h*.5:0),dz=Z-z
  const flat=hypot(dx,dz),len=hypot(flat,dy)
  const mid=foot?Y+(h*flat/len-dy)*.5:(Y+y)*.5
  box((x+X)*.5,mid,(z+Z)*.5,len,h,d,color,0,atan2(-dz,dx),atan2(dy,flat))
}

function beetle({box,time:t,phase:p,move:m}){
  const y=.035+.002*sin(t*3)
  box(0,y,-.007,.106,.048,.123,ink)
  box(0,y,.062,.076,.047,.049,0x302032)
  for(const s of sides){
    box(s*.029,y+.017,-.014,.055,.052,.109,0xf93328)
    box(s*.029,y+.044,-.033,.025,.008,.026,ink)
    box(s*.039,y+.044,.013,.018,.008,.02,ink)
    box(s*.025,y+.015,.083,.013,.014,.014,0xffedc1)
    for(let i=-1;i<=1;i++){
      const step=i===0?s:-s
      link(box,s*.035,y,i*.036,s*.081,.012*m*max(0,step*sin(p)),
        i*.057+step*.016*m*cos(p),.012,.013,ink,true)
    }
  }
}

function scorpion({box,time:t,phase:p,move:m}){
  const y=.055+.003*sin(t*2.7)
  box(0,y,-.042,.118,.064,.149,0x683135)
  box(0,y+.004,.049,.107,.068,.084,0xac4930)
  for(const s of sides){
    box(s*.029,y+.037,.071,.018,.016,.02,ink)
    for(let i=0;i<4;i++){
      const beat=p+i*2.56
      link(box,s*.042,y,.06-i*.045,s*(.13+.012*sin(i*1.1)),
        .018*m*max(0,s*sin(beat)),.1-i*.076+s*.024*m*cos(beat),.021,.025,0x8d3c25,true)
    }
    const x=s*(.114+.013*sin(2*t+s)),z=.155+.011*s*m*cos(p)
    const gap=.029+.011*sin(t*3.2+s)
    link(box,s*.035,y,.055,x,y+.015,z,.037,.042,0xad4f29)
    link(box,x,y+.015,z-.021,x+s*gap,y+.02,z+.087,.052,.034,0xde6524)
    link(box,x-s*.007,y+.015,z-.014,x-s*gap,y+.031,z+.066,.032,.025,0xffae38)
  }
  // The segmented tail curls back over the spine, with a delayed tip.
  let z=-.104,h=y
  for(let i=0;i<6;i++){
    const a=.29+i*.718+.14*sin(2.2*t-.38*i)+.055*m*cos(p)
    const Z=z-.068*cos(a),H=h+.068*sin(a)
    const w=i===5?.023:i===4?.054:.044
    link(box,0,h,z,0,H,Z,w,w,i===5?ink:i%2?0xb65522:0xea852b)
    h=H;z=Z
  }
}

function lizard({box,time:t,phase:p,move:m}){
  const wave=m*sin(p),y=.06+.003*sin(2.8*t)+.004*wave*wave
  const green=0x418c42, lime=0x83bf3a
  box(0,y,.078,.139,.085,.303,0x68a62b)
  box(0,y+.043,.086,.038,.013,.27,0xd4e44b)
  const x=.017*sin(t*2.15)-.014*wave,h=y+.025+.008*sin(t*2.4)
  box(x,h,.259,.142,.085,.136,lime)
  box(x,h-.018,.327,.109,.051,.07,0xffdf8d)
  const blink=max(.12,1-26*max(0,sin(t*1.68)-.966))
  const flick=max(0,1-15*(1-sin(t*3.12)))
  box(x,h-.021,.357+.027*flick,.014,.006,.009+.06*flick,0xec6271)
  for(const s of sides){
    box(x+s*.061,h+.022,.301,.033,.033*blink,.038,ink)
    box(x+s*.069,h+.029*blink+.022*(1-blink),.318,.013,.012*blink,.011,ice)
    for(const f of sides){
      const swing=s*f*m,lift=.026*max(0,swing*cos(p)),z=.075+.116*f
      const knee=z-.043*f+.029*swing*sin(p),toe=z+.022*f+.064*swing*sin(p)
      link(box,s*.046,y,z,s*.117,y-.007,knee,.038,.042,green)
      link(box,s*.117,y-.007,knee,s*.126,.003+lift,toe,.03,.03,lime,true)
      box(s*.132,.009+lift,toe+.013,.044,.018,.049,0xd2c951,0,s*.37)
    }
  }
  let X=0,Z=-.055,H=y
  for(let i=0;i<3;i++){
    const a=.22*sin(2*t-.68*i)+.45*m*sin(p-.73*i)
    const u=X+.112*sin(a),v=Z-.112*cos(a),k=.046-.013*i
    link(box,X,H,Z,u,k,v,.061-.018*i,.093-.032*i,i===0?green:i===1?0x29b797:0x43cdf0)
    X=u;Z=v;H=k
  }
}

function crab({box,time:t,phase:p,move:m}){
  const y=.054+.004*sin(t*3)
  box(0,y,0,.17,.069,.135,0xdf4232)
  box(0,y+.029,-.006,.139,.033,.107,0xff7840)
  box(0,y-.011,.056,.117,.037,.044,0xffc885)
  for(const s of sides){
    box(.044*s,y+.047,.046,.024,.057,.024,0xef5931)
    box(.044*s,y+.074,.049,.031,.03,.031,ink)
    box(.039*s,y+.08,.062,.012,.013,.012,ice)
    for(let i=0;i<4;i++){
      const b=p+i*2.4
      link(box,s*.069,y,.044-i*.035,s*(.154+.018*sin(i)),
        .017*m*max(0,s*cos(b)),.062-i*.058+.019*m*s*sin(b),.021,.025,0xee6130,true)
    }
    const h=y+.028+.025*sin(3*t+s),gap=.024+.011*sin(3.8*t+s)
    link(box,s*.069,y,.042,s*.123,h,.123,.032,.043,0xba3223)
    link(box,s*.131,h,.108,s*.087,h-gap,.177,.034,.046,0xf5432e)
    link(box,s*.136,h+.011,.113,s*.109,h+gap,.184,.032,.041,0xff8642)
  }
}

function grasshopper({box,time:t,phase:p,move:m}){
  const y=.052+.003*sin(t*3.7)
  box(0,y,-.009,.055,.054,.175,0x599328)
  box(0,y+.026,-.036,.051,.024,.15,0x94d633,-.12)
  box(0,y+.013,.085,.064,.068,.058,0xace542)
  for(const s of sides){
    box(s*.026,y+.023,.104,.021,.029,.022,0x472330)
    link(box,s*.014,y+.038,.099,s*.046,.146+.012*sin(t*5+s),.17,.007,.007,0x773b1a)
    for(let i=0;i<2;i++){
      const f=i?s:-s
      link(box,s*.021,y,.055-i*.052,s*.058,.014*m*max(0,f*sin(p)),
        .103-i*.109+.025*m*f*cos(p),.011,.012,0x769327,true)
    }
    const z=-.085+.018*s*m*cos(p)
    link(box,s*.022,y,.007,s*.055,y+.059,z,.027,.03,0xb6da37)
    link(box,s*.055,y+.059,z,s*.077,.017*m*max(0,s*sin(p)),
      -.132+.035*s*m*cos(p),.013,.014,0xd7782a,true)
  }
}

// Motion envelopes include wing tips, lifted feet and tail swings.
function model(draw,mode,width,length,low,high){
  return {draw,mode,width,length,low,high,size:max(width,length,high-low)}
}
export const critters={
  fly:model(fly,'hover',.154,.083,-.023,.071),
  bee:model(bee,'hover',.231,.143,-.035,.115),
  butterfly:model(butterfly,'hover',.362,.199,-.057,.171),
  moth:model(moth,'hover',.319,.219,-.057,.131),
  dragonfly:model(dragonfly,'hover',.42,.262,-.071,.137),
  firefly:model(firefly,'hover',.16,.098,-.023,.08),
  beetle:model(beetle,'walk',.176,.171,0,.089),
  scorpion:model(scorpion,'walk',.37,.506,0,.294),
  lizard:model(lizard,'walk',.397,.816,0,.148),
  crab:model(crab,'walk',.362,.344,0,.163),
  grasshopper:model(grasshopper,'walk',.175,.351,0,.166)
}
