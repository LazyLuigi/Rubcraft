// Metres, facing +Z. The gait clock is driven by distance travelled, while
// breathing, glances, ear twitches and the tail use the individual's own time.
const {sin,cos,hypot,atan2,asin,PI}=Math
const signs=[-1,1]
const ink=0x201e24, coffee=0x39251d, cream=0xffe6bc, ivory=0xfff6e1
const horn=0xe6cc9d, pink=0xd38c80, hoof=0x352d2e, snow=0xfffcf6
const amber=0xe5a344, hazel=0x9f6134, blue=0x6da6ab

// The local Y axis follows the line between the two pivots. This also keeps
// articulated limb segments joined while their endpoints travel in 3D.
function link(draw,x,y,z,u,v,a,w,d,color) {
  const dx=u-x,dy=v-y,dz=a-z,len=hypot(dx,dy,dz)
  draw((x+u)*.5,(y+v)*.5,(z+a)*.5,w,len+w*.119,d,color,atan2(dz,dy),0,-asin(dx/len))
}

function body({box,time,phase,move},w,y,h,d,coat,belly,lower,feet,leg,options={}) {
  const gait=options.hop?Math.max(0,sin(phase)):.5+.5*cos(phase*2)
  const bob=move*gait*(options.hop?h*.451:h*.067)+h*.017*sin(time*2.7)
  const b=(x,v,z,a,j,l,c,rx=0,ry=0,rz=0)=>box(x,v+bob,z,a,j,l,c,rx,ry,rz)
  const bar=(...args)=>link(b,...args)
  b(0,y,0,w,h,d,coat)
  b(0,y-h*.381,.018*d,w*.883,h*.326,d*.797,belly)
  b(0,y+h*.394,-d*.038,w*.863,h*.287,d*.818,options.back||coat)
  for(const end of signs) {
    const front=end>0
    const baseZ=d*(front?.354:-.342)
    const hip=y-h*.071+bob
    const jointW=leg*(front?1.39:1.55)
    b(0,y+.016*h,end*d*.394,w*1.042,h*.868,d*.314,coat)
    for(const side of signs) {
      const p=phase+(options.hop?(front?.55:0):side*end<0?PI:0)
      const x=side*w*(options.stance||.362)
      const paw=options.hop&&!front?1.8:1
      const step=leg*.342
      const lift=Math.max(0,sin(p))
      const heel=step+move*(options.hop?gait*h*.329+lift*hip*.093:lift*hip*.186)
      const z=baseZ-cos(p)*move*hip*.334
      const kneeY=heel+(hip-heel)*(front?.491:.577)
      const kneeZ=(baseZ+z)*.5-end*(hip-heel)*(front?.052:.132)
      const elbowX=x+side*w*.034
      link(box,x,hip,baseZ,elbowX,kneeY,kneeZ,jointW,jointW*(front?1.071:1.278),options.thigh||coat)
      if(front||options.hop||y<.381) {
        link(box,elbowX,kneeY,kneeZ,x,heel+leg*.224,z,leg,leg*1.076,lower)
      } else {
        // The rear knee points forward and the hock bends back above the paw.
        const hockY=heel+(hip-heel)*.279
        const hockZ=z-hip*.061
        link(box,elbowX,kneeY,kneeZ,x,hockY,hockZ,leg*1.124,leg*1.22,lower)
        link(box,x,hockY,hockZ,x,heel+leg*.224,z,leg,leg*1.076,lower)
      }
      box(x,heel,z+leg*(paw-.78),leg*1.221,step*2,leg*1.532*paw,feet)
    }
  }

  // A head has its own pitch and yaw about the base of the skull. All the
  // muzzle, eye, ear and antler coordinates below are fractions of head size.
  function head(cy,cz,width,height,length,fur,jaw,nose,ear,opts={}) {
    const yaw=sin(time*1.32)*.129*(1-.66*move)+sin(time*.483)*.153
    const pitch=(opts.pitch||0)+.036*sin(time*2.09)+.055*move*sin(phase*2)+
      (opts.graze||0)*(1-move)*Math.max(0,cos(time*.715))**6
    const C=cos(yaw),S=sin(yaw),P=cos(pitch),Q=sin(pitch)
    function f(x,v,z,a,j,l,c,rx=0,ry=0,rz=0) {
      const u=x*width,r=v*height,t=(z+.28)*length
      const depth=t*C-u*S
      b(u*C+t*S,cy+r*P-depth*Q,cz-length*.28+r*Q+depth*P,
        a*width,j*height,l*length,c,pitch+rx,yaw+ry,rz)
    }
    function shaft(x,v,z,u,q,a,size,c) {
      const dx=(u-x)*width,dy=(q-v)*height,dz=(a-z)*length
      const len=hypot(dx,dy,dz)
      f((u+x)/2,(q+v)/2,(a+z)/2,size,(len+size*width*.126)/height,size*width/length,c,atan2(dz,dy),0,-asin(dx/len))
    }
    f(0,0,0,1,.926,1,fur)
    f(0,.388,-.053,.832,.277,.806,fur)
    const snout=opts.snout??.355, broad=opts.broad||.592
    f(0,-.183,.456+snout*.5,broad,.371,snout+.064,jaw)
    f(0,-.354,.443+snout*.468,broad*.865,.153,snout+.076,opts.chin||jaw)
    if(opts.nostrils) {
      f(0,-.134,.473+snout,broad*1.021,.312,.126,nose)
      for(const i of signs)f(i*broad*.278,-.126,.556+snout,.104,.094,.051,coffee)
    } else {
      f(0,-.049,.493+snout,broad*.468,.154,.121,nose)
      f(0,-.223,.512+snout,.044,.216,.038,coffee)
    }
    const blink=sin(time*1.936)>.994,eyeY=opts.eyeY||.094
    for(const i of signs) {
      const u=(opts.space||.309)*i
      if(opts.mask) f(i*.318,.087,.518,.388,.312,.067,opts.mask,0,0,-i*.16)
      const v=opts.mask?.573:.519
      f(u,eyeY,v,.181,blink?.039:.194,.061,ink)
      // Retract the iris behind the lid to keep instance counts stable.
      const gaze=blink?.301:v
      f(u,eyeY-.028,gaze+.037,.139,.108,.028,opts.iris||hazel)
      f(u-i*.014,eyeY+.015,gaze+.058,.083,.127,.019,ink)
      f(u-.029,eyeY+.051,gaze+.076,.056,.055,.022,snow)
      if(opts.brow) f(u,eyeY+.157,v,.224,.066,.059,opts.brow,0,0,-i*.135)
      const flick=.071*Math.max(0,cos(time*3.149+i))**9
      const tilt=-i*((opts.tilt??.197)+flick)
      const outer=opts.rim||fur
      if(ear==='point'||ear==='giant'||ear==='long') {
        const height=ear==='giant'?.968:ear==='long'?1.288:.496
        const base=ear==='giant'?.625:ear==='long'?.307:.394
        const x=i*.346-height*sin(tilt)*.36
        f(x,.384+height*.422,-.108,base,height,.244,outer,-.176,0,tilt)
        f(x-height*sin(tilt)*.352,.391+height*.902,-.179,base*.591,height*.286,.192,outer,-.176,0,tilt)
        f(x,.414+height*.414,.022,base*.588,height*.752,.036,opts.inner||pink,-.176,0,tilt)
      } else if(ear==='round') {
        f(i*.414,.439,-.054,.302,.327,.236,outer,-.11,0,tilt)
        f(i*.414,.446,.073,.193,.18,.057,opts.inner||pink,-.11,0,tilt)
      } else if(ear==='side') {
        f(i*.605,.293,-.191,.452,.223,.207,outer,0,0,i*((opts.flop??.252)+flick))
        f(i*.622,.298,-.081,.287,.117,.037,opts.inner||pink,0,0,i*((opts.flop??.252)+flick))
      }
    }
    f.shaft=shaft
    return f
  }

  // Each pair describes the rise and run of one segment from the previous
  // joint, so the tip follows the whole chain when the animal swishes it.
  function tail(base,parts,sway=.292) {
    let x=0,v=base,z=-d*.495
    for(let i=0;i<parts.length;i++) {
      const [rise,run,size,col]=parts[i]
      const a=sway*(.63*sin(time*2.626-i*.47)+.47*move*sin(phase-i*.413))
      const q=run>.01?.081*sin(i*.618-time*2.18):0
      const r=run*cos(q)-rise*sin(q)
      const u=x+sin(a)*r,j=v+rise*cos(q)+run*sin(q),l=z-r*cos(a)
      bar(x,v,z,u,j,l,size,size,col)
      x=u; v=j; z=l
    }
  }
  return {b,bar,head,tail}
}

function ruff(b,y,z,w,h,color) {
  b(0,y,z,w,h,w*.526,color)
  for(const i of signs) b(i*w*.407,y+.053*h,z-.083*w,w*.309,h*.846,w*.538,color,0,0,-i*.193)
  b(0,y-h*.433,z,w*.569,h*.357,w*.426,color)
}

function fox(ctx,fur,chest,paws,tip,frost=false) {
  const {head,b,tail,bar}=body(ctx,.318,.437,.334,.733,fur,chest,paws,paws,.074,{back:frost?snow:fur})
  bar(0,.454,.262,0,.62,.416,.29,.263,fur)
  ruff(b,.473,.392,.285,.228,chest)
  const f=head(.638,.433,.349,.294,.31,fur,chest,ink,'point',
    {rim:frost?0xd4e1ea:coffee,inner:frost?0xa4b7ce:0xe79576,brow:chest,iris:frost?blue:amber,snout:.46})
  for(const i of signs) f(i*.416,-.182,.203,.299,.362,.68,chest,0,0,i*.169)
  f(0,.011,.634,.278,.154,.464,fur,.129)
  tail(.48,[[-.024,.173,.147,fur],[-.103,.216,.215,fur],[-.059,.216,.221,fur],
    [.031,.169,.189,tip],[.064,.108,.12,tip]],.536)
}

function cat(ctx,fur,chest,tip,spotted=false) {
  const {b,bar,head,tail}=body(ctx,.409,.59,.409,1.173,fur,chest,fur,chest,.112,{back:fur})
  bar(0,.671,.42,0,.764,.657,.376,.297,fur)
  const f=head(.767,.698,.412,.354,.341,fur,chest,coffee,'round',
    {snout:.208,iris:spotted?blue:0xd9bf48,inner:coffee,brow:chest})
  for(const i of signs) {
    f(i*.375,-.204,.417,.312,.244,.315,chest)
    f(i*.262,-.143,.717,.162,.048,.048,coffee)
    f(i*.479,.101,.202,.083,.183,.194,tip)
    if(spotted) {
      for(let j=0;j<7;j++) {
        const z=(j-3)*.153,y=.595+.119*sin(j*4.9)
        b(i*.211,y,z,.041,.092,.116,0x514b49,0,0,i*.156)
        b(i*.233,y,z,.014,.049,.063,0xaca8a0)
      }
      for(let j=0;j<3;j++) b(i*.109,.824,.278*(j-1),.093,.027,.161,0x625e61)
      f(i*.219,.45,.389,.136,.092,.092,0x534f51)
    }
  }
  const thick=spotted?.132:.074
  tail(.666,Array.from({length:9},(_,i)=>[-.105+.022*i,.122,thick*(i===8?.84:1),i===8||spotted&&i%2?tip:fur]),.75)
}

export const mammals=[
  {name:'Red Fox',draw(ctx){fox(ctx,0xd36528,ivory,0x462e29,ivory)}},
  {
    name:'European Rabbit',draw(ctx) {
      const fur=0xbc9478
      const {b,head}=body(ctx,.357,.248,.347,.483,fur,ivory,fur,cream,.077,{hop:true})
      b(0,.332,-.119,.343,.267,.296,fur)
      for(const i of signs)b(i*.159,.224,-.137,.128,.294,.263,0xa98166,.227)
      b(0,.289,-.315,.166,.152,.162,ivory)
      const f=head(.441,.227,.332,.303,.288,fur,ivory,0xac6961,'long',{snout:.164,tilt:.146,inner:0xf4a7a5})
      for(const i of signs) {
        f(i*.222,-.209,.562,.328,.277,.225,ivory)
        for(let j=0;j<2;j++) f(i*.502,-.153-j*.122,.656,.523,.024,.027,cream,0,0,i*(.141-j*.282))
      }
      f(0,-.412,.593,.139,.151,.118,snow)
    }
  },
  {
    name:'Fallow Deer',draw(ctx) {
      const fur=0xb7703d
      const {b,bar,head,tail}=body(ctx,.433,.917,.459,1.153,fur,cream,0xb78557,hoof,.083,{back:0x9c5e33})
      bar(0,.971,.403,0,1.418,.714,.264,.321,fur)
      bar(0,.956,.568,0,1.344,.781,.157,.111,cream)
      const f=head(1.421,.789,.259,.297,.372,fur,0xe6c398,ink,'side',
        {tilt:.48,flop:.531,snout:.365,brow:cream,pitch:.158,graze:.347})
      for(const i of signs) {
        for(let j=0;j<9;j++) b(i*(Math.abs(j-4)>2?.229:.217),.957+.074*sin(j*4.871),.117*(j-4),.024,.053,.061,ivory)
        b(i*.138,.891,-.598,.117,.269,.126,cream)
        f.shaft(i*.27,.387,-.209,i*.91,1.407,-.678,.186,horn)
        f.shaft(i*.614,.893,-.397,i*.859,1.331,.103,.119,horn)
        f(i*1.022,1.677,-.754,.211,.707,.683,horn,-.193,0,-i*.337)
        for(let j=0;j<4;j++)f.shaft(i*1.134,1.819,-.516-j*.154,i*(1.189+.087*j),2.271+.11*sin(j*2.1),-.453-j*.247,.092,horn)
      }
      tail(1.011,[[-.104,.097,.083,coffee],[-.114,.01,.068,cream]])
    }
  },
  {
    name:'Wild Boar',draw(ctx) {
      const fur=0x704632
      const {b,head,tail}=body(ctx,.586,.628,.612,1.214,fur,0x4f342c,coffee,hoof,.142,{back:0x4b3329})
      b(0,.741,.261,.63,.574,.563,fur)
      for(let j=0;j<8;j++) b(0,.937+j*.016,.127*j-.445,.146,.114,.137,coffee,-.366)
      const f=head(.628,.702,.498,.462,.508,fur,0x86563d,0xc5826a,'point',
        {pitch:.344,snout:.581,nostrils:true,inner:0xb47969,rim:coffee,brow:coffee,graze:.182})
      for(const i of signs) {
        f.shaft(i*.244,-.251,.784,i*.431,-.09,.965,.136,ivory)
        f.shaft(i*.431,-.09,.965,i*.459,.129,1.04,.086,ivory)
      }
      tail(.769,[[.045,.087,.044,coffee],[.076,.042,.044,coffee],[.046,-.074,.042,coffee],[-.078,-.021,.04,coffee]])
    }
  },
  {
    name:'Brown Bear',draw(ctx) {
      const fur=0x795137
      const {b,head}=body(ctx,.933,.862,.936,1.642,fur,0x65402d,0x5c3626,coffee,.264,{stance:.343})
      b(0,1.219,.334,.949,.496,.711,0x865a39)
      b(0,.923,-.901,.183,.173,.143,fur)
      b(0,1.065,.742,.788,.661,.633,fur)
      const f=head(1.196,.971,.705,.612,.627,fur,0xbc8b5c,ink,'round',
        {brow:0x69402a,inner:coffee,snout:.359,pitch:.106})
      for(const i of signs) {
        f(i*.431,-.125,.17,.247,.485,.613,fur)
        f(i*.149,-.021,.672,.243,.168,.298,0xba8d67)
      }
    }
  },
  {
    name:'Gray Wolf',draw(ctx) {
      const fur=0x88847e
      const {b,bar,head,tail}=body(ctx,.422,.654,.443,1.062,fur,0xe4d8c3,0xbaac94,0xdbcdb0,.095,{back:0x52565a})
      bar(0,.706,.338,0,.901,.579,.417,.389,fur)
      ruff(b,.707,.508,.419,.319,0xe9e0ca)
      const f=head(.915,.648,.377,.369,.403,fur,ivory,ink,'point',{snout:.491,inner:coffee,brow:0xe3caa5,iris:amber})
      f(0,.061,.649,.277,.172,.435,fur,.213)
      for(const i of signs) {
        f(i*.399,-.159,.232,.304,.321,.565,ivory,0,0,i*.188)
        f(i*.298,.308,.461,.238,.171,.132,0x5d5e60)
        b(i*.209,.732,-.08,.055,.167,.721,0x747476)
      }
      tail(.762,[[-.097,.166,.173,fur],[-.161,.168,.183,0x727274],[-.183,.082,.177,fur],[-.085,.087,.127,0x494850]])
    }
  },
  {
    name:'Eurasian Lynx',draw(ctx) {
      const fur=0xc58b51
      const {b,head,tail}=body(ctx,.337,.516,.361,.812,fur,ivory,fur,cream,.087)
      const f=head(.687,.431,.378,.321,.308,fur,ivory,0x7d4638,'point',
        {snout:.19,rim:0x75513b,inner:cream,iris:0xeacc3d,brow:ivory})
      for(const i of signs) {
        f(i*.477,1.081,-.221,.084,.562,.071,ink,-.166,0,-i*.221)
        f(i*.468,-.161,.126,.366,.577,.679,cream,0,0,i*.282)
        f(i*.538,-.256,.437,.141,.491,.054,coffee,0,0,i*.272)
        for(let j=0;j<6;j++)b(i*.173,.527+.079*sin(j*4.4),.113*(j-2.5),.03,.051,.056,coffee)
      }
      tail(.596,[[-.036,.112,.094,fur],[-.057,.069,.085,ink]])
    }
  },
  {
    name:'Red Squirrel',draw(ctx) {
      const fur=0xb85229
      const {b,head,tail}=body(ctx,.214,.227,.234,.355,fur,cream,0x8c3e21,coffee,.057,{hop:true})
      b(0,.305,.071,.203,.218,.221,fur,.186)
      const f=head(.421,.173,.217,.207,.226,fur,ivory,coffee,'point',{snout:.193,inner:0xd2875a,rim:0x9c4122})
      for(const i of signs) {
        f(i*.477,1.013,-.238,.091,.285,.097,0x76311b,-.26,0,-i*.186)
        f(i*.381,-.154,.286,.333,.352,.427,0xdd7136)
      }
      tail(.244,[[-.016,.134,.116,fur],[.102,.122,.152,fur],[.198,.069,.199,0xc6602c],
        [.182,-.034,.215,0xd77932],[.092,-.102,.191,0xdf8236],[-.026,-.143,.142,0xf09b4c]],.469)
    }
  },
  {
    name:'European Badger',draw(ctx) {
      const {b,head,tail}=body(ctx,.412,.31,.361,.804,0x777777,ink,ink,ink,.097,{back:0x9b9b93,thigh:0x47474a})
      const f=head(.337,.496,.342,.312,.387,ivory,ivory,ink,'round',{snout:.363,pitch:.149,mask:ink,rim:ink,inner:ivory})
      for(const i of signs) {
        f(i*.292,.199,.037,.199,.602,.946,ink)
        f(i*.233,-.082,.681,.132,.178,.296,ink,.266,0,i*.217)
        b(i*.206,.299,-.014,.042,.253,.661,0x434347)
      }
      tail(.356,[[-.052,.137,.116,0xa2a298],[-.075,.062,.086,ivory]])
    }
  },
  {
    name:'Raccoon',draw(ctx) {
      const fur=0x857f73
      const {head,tail}=body(ctx,.352,.356,.325,.639,fur,0xb5ab9b,0x564f49,ink,.088,{back:0x716b64})
      const f=head(.471,.383,.333,.277,.276,fur,ivory,ink,'round',
        {mask:ink,brow:ivory,snout:.296,rim:ivory,inner:ink,iris:0xb99864})
      for(const i of signs) {
        f(i*.493,.068,.232,.088,.294,.637,ink)
        f(i*.424,-.138,.283,.281,.226,.541,ivory)
      }
      tail(.419,Array.from({length:7},(_,i)=>[-.068+.014*i,.094,i===6?.119:.153,i%2?0xc0ad94:0x3c3939]),.696)
    }
  },
  {
    name:'Highland Cow',draw(ctx) {
      const fur=0xb75c25
      const {b,head,tail}=body(ctx,.873,1.083,.915,1.814,fur,0xb06932,0x96411e,hoof,.183)
      const f=head(1.195,1.024,.768,.692,.638,fur,0xcca076,0xe5a77e,'side',
        {nostrils:true,flop:-.226,broad:.746,snout:.241,pitch:.122,graze:.291})
      for(const i of signs) {
        f.shaft(i*.329,.348,-.119,i*.846,.428,-.139,.189,0xc1ac88)
        f.shaft(i*.846,.428,-.139,i*1.167,.709,-.086,.126,ivory)
        f.shaft(i*1.167,.709,-.086,i*1.228,.937,.017,.068,0x684d39)
        for(let j=0;j<7;j++)b(i*.417,.795,.239*(j-3),.132,.534+.127*sin(j*1.819),.262,j%2?0xa64e23:fur,0,0,i*.086)
        f(i*.427,-.116,.118,.226,.863,.749,0xaa5024,0,0,i*.09)
      }
      for(let j=-3;j<=3;j++)f(j*.122,.48-.058*cos(j*2.489),.443,.169,.356+.104*cos(j*2.489),.337,j%2?0xc67033:0xd47d38,-.217,0,.082*j)
      tail(1.303,[[-.247,.167,.077,fur],[-.356,.052,.066,fur],[-.255,.067,.129,coffee]])
    }
  },
  {
    name:'Sheep',draw(ctx) {
      const {b,head}=body(ctx,.556,.641,.557,.986,ivory,0xf2e5ce,0x685044,hoof,.102)
      for(const i of signs) {
        for(let j=-2;j<=2;j++) {
          b(i*.237,.645+.035*cos(j*1.734),.195*j,.184,.454+.061*sin(j*2.71),.241,j%2?ivory:0xf2e9db)
          b(i*.116,.868,.2*j,.286,.232+.031*cos(j*2.114),.243,j%2?0xf9eedc:snow)
        }
      }
      b(0,.677,-.578,.202,.244,.193,snow)
      const f=head(.764,.579,.352,.391,.345,0x68534c,0x8e6e5e,coffee,'side',
        {flop:-.309,brow:0xb19478,snout:.235,pitch:.186,graze:.439})
      f(0,.443,.071,1.122,.314,1.148,snow)
      f(-.146,.516,.195,.449,.31,.567,ivory)
    }
  },
  {
    name:'Mustang',draw(ctx) {
      const fur=0x9b4726
      const {bar,b,head,tail}=body(ctx,.638,1.339,.715,1.673,fur,0xc38251,0x49271e,hoof,.144)
      bar(0,1.39,.568,0,1.99,1.014,.456,.554,fur)
      bar(0,1.291,.681,0,1.943,1.166,.366,.282,0xad572f)
      for(let i=0;i<7;i++) b(0,1.647+i*.08,.314+i*.089,.211,.376,.192,coffee,.289)
      const f=head(1.929,1.199,.391,.492,.566,fur,0x693d31,0x50342e,'point',
        {pitch:.473,graze:.246,nostrils:true,broad:.694,snout:.518,inner:coffee})
      f(0,.132,.512,.242,.769,.109,ivory)
      f(0,-.021,.739,.192,.117,.503,ivory,.148)
      f(0,.484,-.009,.544,.227,1.065,coffee)
      tail(1.552,[[-.156,.22,.174,coffee],[-.291,.177,.196,coffee],
        [-.341,.091,.207,0x2d1f1b],[-.249,.055,.185,coffee],[-.213,.093,.116,0x482621]],.641)
    }
  },
  {
    name:'Mountain Goat',draw(ctx) {
      const {bar,b,head,tail}=body(ctx,.449,.849,.542,1.121,snow,0xe9e5d8,0xdbcdbb,ink,.105)
      bar(0,.953,.379,0,1.244,.651,.356,.427,snow)
      ruff(b,.892,.546,.392,.408,ivory)
      const f=head(1.258,.732,.309,.33,.352,ivory,0xf7ebd8,ink,'side',{pitch:.172,brow:snow,graze:.298})
      for(const i of signs) {
        f.shaft(i*.241,.361,-.202,i*.347,.947,-.359,.167,0x353034)
        f.shaft(i*.347,.947,-.359,i*.421,1.364,-.638,.089,ink)
        for(let j=-1;j<=1;j++) b(i*.197,.694,j*.262,.132,.439-.062*j,.317,ivory)
      }
      f(0,-.596,.423,.423,.559,.314,ivory,-.136)
      tail(.948,[[.064,.127,.123,ivory],[.089,.061,.084,snow]])
    }
  },
  {
    name:'Alpine Ibex',draw(ctx) {
      const fur=0x94613c
      const {bar,b,head,tail}=body(ctx,.504,.839,.528,1.199,fur,0xf1c997,0x5c4232,hoof,.107,{back:0x795133})
      bar(0,.914,.469,0,1.226,.662,.365,.374,fur)
      const f=head(1.254,.739,.328,.376,.432,fur,0xc69b69,ink,'side',{pitch:.145,brow:cream,graze:.239})
      for(const i of signs) {
        let x=i*.257,y=.376,z=-.147
        for(let j=0;j<9;j++) {
          const u=x+i*(.129-.009*j),v=y+.457*cos(j*.243),a=z-.376*sin(j*.243)
          f.shaft(x,y,z,u,v,a,.341-j*.028,j%2?0x725742:0x8e7862)
          if(j<6)f(x,y,z,.374-.024*j,.085,.314-.019*j,0xb19676,-.221*j)
          x=u; y=v; z=a
        }
        b(i*.254,.746,.018,.051,.118,.956,coffee)
      }
      f(0,-.552,.528,.264,.378,.186,coffee)
      tail(.942,[[.133,.148,.116,0x4c382a]])
    }
  },
  {name:'Snow Leopard',draw(ctx){cat(ctx,0xd5d4cb,snow,0x403f45,true)}},
  {name:'Arctic Fox',draw(ctx){fox(ctx,0xf4f8ff,snow,0xbcc5d4,snow,true)}},
  {
    name:'Fennec Fox',draw(ctx) {
      const fur=0xe6b170
      const {b,head,tail}=body(ctx,.227,.268,.231,.494,fur,cream,0xe1b785,ivory,.051)
      ruff(b,.284,.237,.202,.169,ivory)
      const f=head(.384,.281,.284,.246,.243,fur,ivory,ink,'giant',
        {inner:0xcf7f64,tilt:.429,rim:0xf3c88f,brow:ivory,snout:.312})
      for(const i of signs) f(i*.387,-.166,.236,.357,.333,.673,ivory)
      tail(.31,[[-.064,.137,.099,fur],[-.096,.163,.129,fur],[.018,.132,.121,cream],[.031,.076,.079,coffee]],.759)
    }
  },
  {
    name:'Dromedary',draw(ctx) {
      const fur=0xc59354
      const {bar,b,head,tail}=body(ctx,.819,1.616,.853,2.073,fur,0xe1bb85,0xb48548,0x7d5536,.145)
      for(let i=0;i<4;i++) b(0,2.013+i*.142,-.148-i*.032,.771-i*.131,.244,1.365-i*.257,i===3?0x9e723d:fur)
      bar(0,1.541,.817,0,1.712,1.399,.404,.502,fur)
      bar(0,1.712,1.399,0,2.457,1.615,.349,.379,fur)
      for(let i=0;i<5;i++) b(0,1.78+i*.145,1.166+i*.045,.216,.224,.186,0x9f703b)
      const f=head(2.507,1.816,.404,.429,.625,fur,0xe7bd85,0xaf814e,'round',
        {snout:.347,broad:.831,nostrils:true,brow:coffee,pitch:.051})
      for(const i of signs) f(i*.174,-.36,.812,.369,.135,.234,0xd1a775)
      tail(1.814,[[-.243,.247,.089,fur],[-.416,.05,.083,fur],[-.241,.046,.138,coffee]],.543)
    }
  },
  {
    name:'Arabian Oryx',draw(ctx) {
      const {bar,b,head,tail}=body(ctx,.466,.919,.492,1.246,ivory,cream,0x56372b,ink,.091)
      bar(0,1.011,.473,0,1.258,.748,.278,.348,ivory)
      const f=head(1.319,.838,.268,.298,.387,ivory,ivory,ink,'side',
        {pitch:.214,mask:coffee,graze:.218})
      f(0,.227,.548,.168,.498,.071,coffee)
      f(0,-.056,.684,.213,.174,.348,coffee)
      for(const i of signs) {
        f.shaft(i*.21,.418,-.177,i*.511,2.217,-.963,.212,0x483a31)
        f.shaft(i*.511,2.217,-.963,i*.675,3.719,-1.827,.124,ink)
        for(let j=0;j<4;j++) f(i*(.251+.071*j),.671+j*.376,-.286-j*.159,.24,.086,.173,0x908679,-.497)
        b(i*.229,.773,.003,.043,.09,1.019,0x96673f)
      }
      tail(1.023,[[-.192,.134,.042,ivory],[-.268,.038,.045,ivory],[-.163,.041,.093,ink]])
    }
  },
  {
    name:'Bighorn Sheep',draw(ctx) {
      const fur=0x916a50
      const {bar,b,head}=body(ctx,.542,.806,.563,1.241,fur,cream,0x8a6547,hoof,.119,{back:0x795642})
      bar(0,.896,.389,0,1.071,.733,.394,.507,fur)
      b(0,.864,-.649,.419,.415,.143,ivory)
      const f=head(1.115,.773,.391,.419,.456,fur,cream,ink,'side',{pitch:.16,brow:cream})
      for(const i of signs) {
        let x=i*.342,y=.357,z=.116
        for(let j=0;j<13;j++) {
          const a=j*.418
          const u=i*(.499+j*.032),v=.111+.699*cos(a-.568),l=-.209-.653*sin(a-.568)
          f.shaft(x,y,z,u,v,l,.466-.025*j,j%2?0xb58a5d:0xc49b70)
          x=u; y=v; z=l
        }
      }
    }
  },
  {name:'Puma',draw(ctx){cat(ctx,0xbd8452,cream,coffee)}},
  {
    name:'Armadillo',draw(ctx) {
      const {b,head,tail}=body(ctx,.417,.235,.322,.663,0x917463,0xc7a185,0x755543,0x674c44,.073)
      for(let j=-4;j<=4;j++) {
        const d=Math.abs(j)
        const c=j%2?0x7b655c:0x927c6c
        b(0,.326,.079*j,.443-d*d*.004,.247-d*d*.008,.072,c)
        b(0,.445-d*d*.004,.079*j,.307-d*.013,.074,.073,j%2?0xab9280:0xc0a895)
        for(const i of signs)b(i*(.193-.002*d*d),.249,.079*j,.067,.161,.072,c)
      }
      const f=head(.228,.419,.226,.21,.267,0xa18a7a,0xd2a58a,0x714939,'round',
        {snout:.514,broad:.469,pitch:.243,inner:0xd09c89,space:.357})
      f(0,.403,.079,.907,.244,.768,0x796456)
      tail(.262,Array.from({length:7},(_,i)=>[-.054+.01*i,.086,.113-.011*i,i%2?0x867163:0xa78a73]),.744)
    }
  },
  {
    name:'Fire Salamander',draw({box,time,phase,move}) {
      const black=0x181a24,yellow=0xffc617
      const wave=z=>sin(time*2.47+z*13)*.009+sin(phase+z*8)*(.012+.039*move)
      for(let j=-3;j<=3;j++) {
        const z=j*.074,x=wave(z),y=.097+.004*sin(time*2.883+j)
        box(x,y,z,.191,.116,.094,black)
        for(const i of signs) if((i+j)%3)box(x+i*.051,y+.054,z,.057,.032,.069,yellow)
      }
      for(const end of signs)for(const side of signs) {
        const z=end*.154,x=wave(z)
        const p=phase+(side*end>0?PI:0),a=side*.168+x,t=z+.044*cos(p)*move
        const rise=.026*move*Math.max(0,sin(p))
        link(box,x+side*.071,.089,z,a,.063+rise,t-end*.04,.052,.059,black)
        link(box,a,.063+rise,t-end*.04,a+side*.041,.031+rise,t+.02,.048,.045,black)
        box(a,.086+rise,t-end*.04,.043,.034,.048,yellow)
        for(let j=-1;j<=1;j++)box(a+side*.041+j*.021,.013+rise,t+.061,.016,.026,.067,black,0,j*.273)
      }
      const x=wave(.285)
      box(x,.116,.299,.244,.134,.204,black)
      box(x,.089,.399,.211,.071,.061,black)
      for(const i of signs){
        box(x+i*.084,.171,.344,.081,.073,.092,yellow)
        box(x+i*.084,.188,.384,.064,.057,.063,ink)
        box(x+i*.078,.206,.414,.021,.022,.018,snow)
        box(x+i*.054,.183,.249,.048,.019,.082,yellow)
      }
      let a=wave(-.222),z=-.222
      for(let j=0;j<8;j++){
        const w=.128-.013*j
        const u=wave(z-.077)+sin(time*2.144+j*.376)*.013*j
        link(box,a,w*.53+.011,z,u,w*.48+.011,z-.077,w,w,black)
        if(j%2===0)box((a+u)*.5,w+.008,z-.04,w*.476,.018,.042,yellow)
        z-=.077; a=u
      }
    }
  },
  {
    name:'Capybara',draw(ctx) {
      const fur=0xa57349
      const {head,b}=body(ctx,.542,.426,.497,1.015,fur,0xc49365,0x72482f,coffee,.097,{back:0x94613f})
      b(0,.463,.338,.541,.498,.512,fur)
      const f=head(.622,.573,.433,.413,.493,fur,0x906044,0x684536,'round',
        {snout:.289,broad:.864,nostrils:true,brow:0xd6ac7d,rim:coffee,inner:0xa2704d,space:.394,eyeY:.184})
      f(0,-.021,.572,.724,.201,.309,fur)
      for(const i of signs) {
        f(i*.278,-.287,.82,.313,.048,.055,coffee)
        f(i*.437,.38,.237,.117,.091,.331,0xc59364)
      }
    }
  }
]
