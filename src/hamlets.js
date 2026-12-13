// Local coordinates are in metres. Doors, covered stalls and gates leave
// actual gaps in the load-bearing walls so the interiors can be explored.
const oak=0xb47640, beam=0x613720, dark=0x39251d, brass=0xe6a638, iron=0x41444e
const white=0xffe6bc, stone=0x989692, chalk=0xded3ba, red=0xb53c29
const clay=[0xc44020,0xe56429,0xfe7838,0xb5351b]
const slate=[0x304665,0x405988,0x6a80a8,0x364970]
const green=[0x22645e,0x388878,0x529e7f,0x215865]
const straw=[0xc28138,0xe6ab4e,0xffcb70,0xb47731]
const wine=[0x742946,0xa23647,0xcc4c54,0x6f2540]
const tau=Math.PI*2
const sides=[-1,1]
const blooms=[0xff8664,0xffe6cf,0xffcb46,0xfe4371]
const leaves=[0x4c792c,0x80a931,0xb9c943,0x519233]

function tools({box:b,solid:s,lamp,rng,spin}) {
  const pick=arr=>arr[Math.floor(rng()*arr.length)]
  const wood=(x,y,z,w,h,d,c=beam,tilt=0)=>b(x,y,z,w,h,d,c,'wood',0,0,tilt)
  const lit=(x,y,z,w,h,d,c=0xffac39)=>b(x,y,z,w,h,d,c,'glow')
  function post(x,z,h,y=0,size=.28,c=beam) {
    s(x,y+h/2,z,size,h,size,c,'bark')
    for(const level of [y+.12,y+h-.12]){
      wood(x,level,z,size+.115,.21,size+.115,oak)
      b(x,level,z,size+.13,.066,size+.13,iron,'stone')
    }
  }
  function frame(x,y,z,w,h,c=beam) {
    for(const sign of sides) {
      wood(x+sign*w/2,y,z,.135,h+.19,.174,c)
      wood(x,y+sign*h/2,z,w+.336,.133,.252,c)
    }
  }
  function pot(x,y,z,w=1.48) {
    wood(x,y-.13,z,w,.263,.463)
    wood(x,y-.034,z,w+.071,.082,.516,oak)
    for(const sign of sides) b(x+sign*w*.376,y-.132,z,.08,.242,.486,iron,'stone')
    for(let i=-w*.44;i<=w*.45;i+=.219) {
      const h=.102+rng()*.233
      b(x+i,y+.071,z,.254,h+.081,.366,pick(leaves),'leaf')
      b(x+i,y+.013,z+.192,.191,.107,.144,pick(leaves),'leaf',0,0,rng()-.5)
      const c=pick(blooms)
      b(x+i,y+h,z+.078,.152,.073,.12,c,'leaf')
      b(x+i,y+h,z+.08,.075,.151,.117,c,'leaf')
      lit(x+i,y+h,z+.151,.049,.048,.045,0xffd75a)
    }
  }
  function ivy(x,y,z,n=9) {
    for(let i=0;i<n;i++) {
      const w=(.286+.162*rng())*(1-.64*i/n)
      x+=.12*(rng()-.5)
      b(x,y-i*.158,z,w,.19,.228,pick(leaves),'leaf')
      b(x+(i%2?.39:-.39)*w,y-i*.158-.041,z+.12,w*.616,.115,.115,pick(leaves),'leaf',0,0,i%2?-.46:.46)
    }
  }
  function windowAt(x,y,z,w=1.166,h=1.299,flower=false,tint=0xffaf39) {
    wood(x,y,z+.04,w+.18,h+.17,.128,dark)
    lit(x,y,z+.115,w,h,.064,tint)
    lit(x,y-.142*h,z+.151,w*.82,h*.512,.019,0xffdf8f)
    frame(x,y,z+.166,w,h)
    wood(x,y,z+.197,.067,h,.092,oak)
    wood(x,y+.103*h,z+.199,w,.072,.088,oak)
    wood(x,y+h*.5+.093,z+.179,w+.41,.061,.335,dark)
    if(flower) pot(x,y-h*.47,z+.373,w+.281)
  }
  function lampAt(x,y,z,scale=1) {
    wood(x,y+.641*scale,z-.202,.136,.152,.693)
    b(x,y+.45*scale,z,.053,.426*scale,.054,iron,'stone')
    lamp(x,y,z,scale)
  }
  function barrel(x,z,y=0,r=.43) {
    s(x,y+r*1.12,z,r*1.69,2.24*r,r*1.69,oak,'bark')
    for(let i=0;i<8;i++) {
      const a=i*tau/8
      b(x+Math.sin(a)*r*.894,y+r*1.097,z+Math.cos(a)*r*.894,r*.743,2.11*r,r*.18,
        pick([0xa66231,0xb77839,0x905027]),'bark',0,a)
    }
    for(const h of [.341,1.825]) {
      b(x,y+h*r,z,1.846*r,.196*r,1.846*r,iron,'stone')
      b(x,y+h*r,z,1.846*r,.192*r,1.846*r,iron,'stone',0,Math.PI*.25)
    }
  }
  function crate(x,z,y=0,size=.9) {
    s(x,y+size*.5,z,size,size,size,0xb4783f,'planks')
    frame(x,y+size*.5,z+size*.49,size*.84,size*.819)
    wood(x,y+size*.5,z+size*.532,size*1.052,.101,.1,oak,.761)
  }
  function chimney(x,z,base,top,w=.945) {
    s(x,(base+top)/2,z,w,top-base,w,0x817871,'stone')
    const n=Math.ceil((top-base)/.4)
    for(let i=0;i<n;i++) {
      const h=(top-base)/n
      b(x,base+(i+.5)*h,z,w+.069,h-.023,w+.069,pick([stone,0xb4a38d,0x948173]),'stone')
      b(x+w*(i%2?.179:-.19),base+(i+.5)*h,z+w*.519,w*.519,h-.023,.094,0x716359,'stone')
    }
    b(x,top-.12,z,w+.317,.227,w+.317,chalk,'stone')
    b(x,top+.033,z,w*.767,.089,w*.767,dark,'stone')
  }
  function room(x,z,w,d,h,{y=0,c=white,mat='sand',door=1.69,offset=0,cupboard=true}={}) {
    const front=z+d/2,back=z-d/2
    for(const sign of sides) {
      const end=x+sign*w/2
      s(end-sign*.115,y+h/2,z,.23,h,d,c,mat)
      const span=(w-door)*.5-offset*sign
      s(end-sign*span*.5,y+h/2,front-.124,span,h,.248,c,mat)
      for(const depth of [front,back]) {
        wood(end,y+h/2,depth,.266,h,.266)
        wood(end,y+.21,depth,.364,.417,.364,oak)
        wood(end,y+h-.247,depth,.39,.166,.39,dark)
      }
      wood(end,y+h-.115,z,.283,.239,d+.34)
      wood(end,y+.146,z,.286,.261,d+.246)
      // Narrow side lights, braces under each eave, and the corner trim
      // carry around the rooms when approaching from a neighbouring trail.
      const mid=y+Math.min(1.946,h*.526), edge=end+.109*sign
      wood(end,mid,z,.154,1.622,1.364,dark)
      lit(edge,mid,z,.077,1.368,1.091)
      wood(edge+sign*.046,mid,z,.126,1.383,.084)
      wood(edge+sign*.047,mid+.101,z,.128,.077,1.159)
      for(const q of sides) {
        wood(edge,mid+q*.743,z,.339,.157,1.623,oak)
        wood(end,y+h*.5,z+q*d*.236,.17,h,.155)
        b(end,y+h-.586,z+q*(d*.5-.523),.177,1.233,.147,beam,'wood',q*.792)
      }
      wood(x+sign*w*.297,y+h*.5,back,.164,h,.183)
      wood(x+sign*w*.387,y+h-.621,back,.145,1.239,.158,beam,sign*.811)
      if(door){
        wood(x+offset+sign*(door*.5+.037),y+1.236,front,.165,2.472,.398)
        wood(end-sign*span*.5,y+.137,front,span,.245,.14)
      }
    }
    s(x,y+h/2,back+.123,w-.021,h,.24,c,mat)
    for(const depth of [front,back]) wood(x,y+h-.128,depth,w+.41,.264,.316)
    if(door) {
      s(x+offset,y+(h+2.34)/2,front-.129,door,h-2.34,.25,c,mat)
      wood(x+offset,y+2.39,front,door+.553,.181,.419,oak)
    }
    if(door && cupboard) {
      // Cupboards sit against the back wall, clear of the route from the door.
      const shelfWidth=Math.min(w*.568,3.271)
      const u=x+w*.082
      s(u,y+.473,back+.694,shelfWidth,.941,.782,oak,'planks')
      wood(u,y+.958,back+.693,shelfWidth+.078,.125,.872)
      for(let j=0;j<4;j++) {
        const q=u+shelfWidth*(j/4-.374)
        b(q,y+1.178,back+.686,.274,.341,.269,j%2?chalk:green[1],'stone')
        b(q,y+1.419,back+.686,.162,.151,.156,oak,'wood')
      }
      wood(u,y+1.653,back+.45,shelfWidth,.126,.487)
      for(const sign of sides) wood(u+sign*(shelfWidth*.5-.034),y+1.345,back+.429,.094,.711,.376)
    }
    for(let i=-1;i<=1;i++) wood(x+i*w*.314,y+h-.086,z,.179,.176,d+.251)
    lamp(x,y+h-.48,z,.807)
    b(x,y+h-.221,z,.041,.456,.041,iron,'stone')
  }
  // With cross=true the ridge runs east-west. Coloured caps overlap each
  // narrow tile course, leaving the darker substrate visible in the joints.
  function roof(x,y,z,w,d,rise,palette=clay,cross=false) {
    const span=cross?w:d,width=cross?d:w
    const n=Math.max(3,Math.round(width/.986)),m=Math.ceil(span/.598)
    const dh=rise/n,step=width/(2*n+1),tile=span/m
    function piece(fn,u,v,a,h,l,c,t='roof') {
      if(cross) fn(x+v,y+height,z+u,l,h,a,c,t)
      else fn(x+u,y+height,z+v,a,h,l,c,t)
    }
    let height=0
    for(let i=0;i<n;i++) {
      const u=(n-i)*step
      height=i*dh+.116
      piece(s,0,0,u*2+step,dh+.013,span-.131,0x492c21,'wood')
      for(const sign of sides) {
        piece(b,sign*u,0,step*1.097,dh+.049,span,palette[3])
        for(let j=0;j<m;j++) {
          const v=(j-(m-1)*.5)*tile
          height=i*dh+.189+rng()*.032
          piece(b,sign*(u+.045),v,step+.103,dh+.062,tile-.018,pick(palette))
          height+=dh*.44
          piece(b,sign*(u+.063),v,step+.152,.149,tile*.594,pick(palette))
        }
        height=i*dh+.116
      }
    }
    height=rise
    piece(s,0,0,step+.072,dh+.174,span,palette[3])
    for(let j=0;j<m;j++) {
      height=rise+.124
      piece(b,0,(j-(m-1)*.5)*tile,step*1.389,dh+.091,tile-.021,pick(palette))
    }
    for(const sign of sides) {
      height=-.17
      piece(b,sign*(width*.5-.231),0,.318,.196,span-.121,dark,'wood')
      for(let j=1;j<m;j+=2)piece(b,sign*(width*.5-.347),(j-m*.5)*tile,.64,.244,.191,oak,'wood')
    }
  }
  function cap(x,y,z,w,h,palette=slate) {
    const count=Math.ceil(w/.59)
    for(let i=0;i<count;i++) {
      const a=w*(1-i/(count+.24)),dy=h/count
      s(x,y+dy*(i+.5),z,a,dy+.007,a,pick(palette),'roof')
      b(x,y+dy*(i+.12),z,a+.097,dy*.206,a+.097,palette[3],'roof')
      for(const sign of sides) for(const end of sides) {
        b(x+sign*a*.468,y+dy*(i+.528),z+end*a*.468,.152,dy+.056,.152,palette[2],'roof')
      }
    }
    wood(x,y+h+.276,z,.109,.601,.107)
    b(x,y+h+.592,z,.273,.267,.273,brass,'stone')
  }
  function rail(x,y,z,w) {
    for(const dy of [.318,.748]) wood(x,y+dy,z,w,.117,.127,oak)
    const n=Math.ceil(w/1.26)
    for(let i=0;i<=n;i++) {
      const u=x+w*(i/n-.5)
      wood(u,y+.45,z,.144,.9,.154)
      wood(u,y+.866,z,.199,.09,.196,oak)
    }
  }
  function canopy(x,y,z,w,d,c) {
    const n=Math.max(5,Math.round(w/.46)),dw=w/n
    for(let i=0;i<n;i++) {
      const u=x+(i-(n-1)*.5)*dw,col=i%2?white:c
      b(u,y,z,dw-.012,.121,d,col,'sand',.227)
      b(u,y-d*.114-.085,z+d*.478,dw-.012,.237,.119,col,'sand')
      b(u,y-d*.114-.207,z+d*.478,dw*.7,.104,.119,col,'sand')
    }
  }
  return {b,s,lamp,spin,pick,wood,lit,post,frame,pot,ivy,windowAt,lampAt,barrel,crate,chimney,room,roof,cap,rail,canopy}
}

export const hamlets=[
  {
    name:'Alpine Windmill',w:10,d:9,
    build(ctx) {
      const {b,s,wood,room,cap,windowAt,rail,spin,barrel,crate,lampAt,ivy}=tools(ctx)
      room(0,-.741,5.6,5.6,3.8,{c:chalk,mat:'stone'})
      windowAt(-1.791,1.642,2.059,.902,1.256,true)
      windowAt(1.791,1.642,2.059,.902,1.256,true)
      s(0,3.855,-.741,7,.241,7,oak,'planks')
      for(const sign of sides) {
        rail(0,3.98,-.741+sign*3.393,6.76)
        for(const z of [-3.968,2.496]) wood(sign*2.88,3.283,z,.227,1.347,.241,beam,-sign*.739)
      }
      for(let i=0;i<10;i++) {
        const w=4.97-i*.155
        s(0,4.228+i*.514,-.741,w,.514,w,i%3?white:chalk,'sand')
        for(const sign of sides) {
          wood(sign*w*.469,4.228+i*.514,-.741+w*.5,.221,.534,.211)
          wood(sign*w*.469,4.228+i*.514,-.741-w*.5,.221,.534,.211)
        }
      }
      windowAt(0,5.715,1.524,.97,1.297)
      cap(0,9.12,-.741,4.84,3.919,clay)
      wood(0,8.48,2.028,.48,.48,2.122)
      spin(0,8.48,3.193,'z',.427,draw=>{
        for(let i=0;i<4;i++) {
          const a=Math.PI*.234+i*Math.PI/2
          function blade(u,v,z,w,h,d,c,tex='wood'){
            draw(Math.cos(a)*u-Math.sin(a)*v,Math.sin(a)*u+Math.cos(a)*v,z,w,h,d,c,tex,0,0,a)
          }
          blade(0,3.182,0,.199,6.364,.217,beam)
          blade(.735,4.013,-.012,1.297,4.273,.106,0xffe0a1,'sand')
          blade(1.389,4.028,.034,.111,4.374,.181,oak)
          for(let k=0;k<8;k++) blade(.716,1.908+.603*k,.092,1.542,.061,.081,oak)
          blade(.733,5.82,.076,1.232,.286,.046,red,'roof')
        }
        draw(0,0,.122,.815,.817,.381,iron,'stone',0,0,.785)
        draw(0,0,.355,.39,.39,.143,brass,'stone')
      })
      for(const sign of sides) lampAt(sign*1.036,1.949,2.529,.846)
      ivy(2.544,3.659,2.184,12)
      barrel(3.627,2.803);crate(-3.623,1.919);crate(-3.758,.883)
      for(let i=0;i<4;i++) s(3.712,.38+i*.74,-1.804,1.796,.742,1.747,straw[i],'grass')
    }
  },
  {
    name:'Azure Bell Tower',w:8,d:8,
    build(ctx){
      const {b,s,wood,post,room,windowAt,lit,cap,spin,lampAt,rail}=tools(ctx)
      room(0,0,5.23,5.23,4.167,{c:stone,mat:'stone'})
      s(0,6.614,0,4.794,5.016,4.794,chalk,'stone')
      for(const y of [4.117,8.919,9.361]) s(0,y,0,5.816,.323,5.816,y===9.361?slate[0]:beam,'wood')
      for(const sign of sides) {
        lampAt(1.568*sign,2.253,3.093)
        for(const end of sides) {
          post(sign*2.191,end*2.192,2.866,9.437,.371)
          for(let i=0;i<14;i++) b(sign*2.345,.351+.618*i,end*2.345,.567,.458,.567,i%2?stone:chalk,'stone')
        }
        rail(0,9.512,sign*2.687,5.239)
        windowAt(sign*1.744,6.59,2.418,.347,2.875)
      }
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2
        for(let j=0;j<12;j++){
          const t=j*tau/12
          const u=Math.sin(t),v=Math.cos(t)
          const draw=(z,r,w,h,c,tex)=>b(u*r*Math.cos(a)+z*Math.sin(a),6.584+v*r,z*Math.cos(a)-u*r*Math.sin(a),w,h,.128,c,tex,0,a,-t)
          draw(2.438,.867,.654,1.137,slate[0],'roof')
          draw(2.523,1.387,.712,.104,brass,'stone')
          draw(2.58,1.112,j%3?.068:.117,.245,0xffc858,'glow')
        }
        b(Math.sin(a)*2.443,6.584,Math.cos(a)*2.443,.891,.891,.153,slate[0],'roof',0,a)
      }
      for(const sign of sides)for(const hour of [true,false]){
        spin(0,6.584,sign*(hour?2.667:2.762),'z',sign*(hour?-.004:-.048),draw=>{
          const a=hour?.83:-1.41, length=hour?.687:1.027
          draw(-Math.sin(a)*length*.5,Math.cos(a)*length*.5,0,.096,length,.084,0xffcf6d,'glow',0,0,a)
          draw(0,0,0,.246,.246,.134,brass,'stone')
        })
      }
      for(const sign of sides) {
        b(2.662*sign,6.584,0,.088,.111,1.046,0xffcf6d,'glow',.872)
        b(2.665*sign,6.824,.158,.092,.818,.093,0xffcf6d,'glow',.337)
      }
      wood(0,12.224,0,5.531,.319,5.531)
      wood(0,11.967,0,.158,.636,.16)
      for(let i=0;i<4;i++) b(0,11.72-i*.284,0,1.075+.213*i,.29,1.075+.213*i,brass,'stone')
      lit(0,10.437,0,.38,.454,.38)
      cap(0,12.359,0,6.735,5.675)
    }
  },
  {
    name:'Sourdough Bakery',w:10,d:9,
    build(ctx){
      const {room,roof,windowAt,lampAt,post,canopy,b,s,wood,lit,pick,chimney,barrel}=tools(ctx)
      room(-.713,-1.314,6.85,5.47,3.616,{offset:-1.713})
      roof(-.713,3.607,-1.314,8.148,6.662,2.917,clay,true)
      chimney(2.869,-1.174,0,6.872,1.306)
      windowAt(.633,1.804,1.423,2.723,1.507)
      lampAt(-3.618,2.233,1.979)
      for(const x of [-1.238,2.495]) post(x,3.801,2.768)
      canopy(.633,3.097,2.625,4.271,2.847,red)
      s(.633,.489,3.498,3.569,.981,.957,oak,'planks')
      wood(.633,1.011,3.498,3.708,.132,1.08)
      for(let i=0;i<7;i++)for(let j=0;j<2;j++) {
        const x=-.846+i*.488,z=3.271+j*.435,c=pick(straw)
        b(x,1.186,z,.395,.213,.362,c,'sand')
        b(x,1.294,z,.286,.093,.313,0xffc462,'sand')
        for(const side of sides) b(x+side*.074,1.352,z,.032,.022,.218,0xa45525,'wood',0,.332)
      }
      // A brick bread oven with a vaulted mouth.
      s(3.553,1.237,.525,1.914,2.474,2.131,red,'stone')
      for(let i=0;i<4;i++)s(3.55,2.554+.287*i,.525,1.91-.269*i,.291,2.129-.271*i,clay[i],'stone')
      wood(3.55,1.34,1.646,1.353,1.085,.129,dark)
      for(let i=-2;i<=2;i++) lit(3.55+i*.216,1.053,1.732,.196,.231+.39*(1-Math.abs(i)*.45),.073,i%2?0xff731a:0xfeac19)
      for(let i=0;i<=8;i++) {
        const a=i*Math.PI/8
        b(3.55+.744*Math.cos(a),1.424+.744*Math.sin(a),1.742,.3,.257,.325,chalk,'stone',0,0,a)
      }
      barrel(-3.872,2.971)
    }
  },
  {
    name:'Spice Exchange',w:12,d:10,
    build(ctx){
      const {post,roof,wood,canopy,s,b,pot,barrel,lamp,crate,pick}=tools(ctx)
      for(const x of [-4.94,4.94])for(const z of [-3.964,0,3.964]) {
        post(x,z,4.193,0,.359)
        wood(x*.907,3.619,z,.182,1.311,.184,oak,-Math.sign(x)*.745)
      }
      roof(0,4.214,0,11.291,9.163,2.569,green,true)
      for(const z of [-3.851,0,3.851])wood(0,4.051,z,10.26,.274,.261)
      for(const x of [-2.754,2.754])for(const sign of sides) {
        const z=sign*2.844
        const hue=x<0?(sign<0?0x5581a9:red):(sign<0?0x709646:0xe7912f)
        canopy(x,3.094,z,3.913,2.014,hue)
        for(const t of sides) post(x+t*1.745,z,3.021,0,.139)
        s(x,.468,z,3.368,.943,1.161,oak,'planks')
        wood(x,.942,z,3.482,.099,1.241,dark)
        for(let i=0;i<4;i++) {
          const u=x+(i-1.5)*.787
          const c=pick([0xff682b,0xfab839,0xb33536,0xb1bd4c,0x985499])
          wood(u,1.077,z,.748,.179,1.014)
          for(let a=-1;a<=1;a++)for(let k=-1;k<=1;k++) {
            b(u+a*.204,1.195+(a===0&&k===0?.146:0),z+k*.278,.209,.204,.248,c,'leaf')
          }
        }
        lamp(x,2.563,z+.722,.819)
        b(x,2.864,z+.722,.035,.272,.035,iron,'stone')
      }
      for(const z of [-3.934,3.934])for(let i=-5;i<=5;i++){
        const x=i*.742
        const y=3.494+.018*i*i
        wood(x,y,z,.785,.041,.046,beam,.05*i)
        b(x,y-.209,z,.427,.388,.043,pick([red,white,brass,green[1]]),'sand')
      }
      for(const x of [-4.896,4.896]) {
        barrel(x,-1.052);crate(x,.919);pot(x,.936,1.06,1.136)
      }
    }
  },
  {
    name:'Stag Inn',w:12,d:10,
    build(ctx){
      const {room,roof,windowAt,chimney,s,wood,post,rail,lampAt,barrel,ivy,b,pot}=tools(ctx)
      room(-.617,-.884,8.766,6.854,3.51,{offset:-.738,c:chalk,mat:'stone'})
      room(-.617,-.884,9.229,7.138,3.123,{y:3.47,door:0})
      s(-.617,3.47,-.558,9.588,.236,8.563,beam,'wood')
      roof(-.617,6.656,-.884,10.585,8.536,3.96,wine,true)
      chimney(3.562,-2.14,3.465,10.117)
      for(const x of [-3.68,-.619,2.415]){
        windowAt(x,5.067,2.703,1.412,1.568,true)
        for(const sign of sides) wood(x+sign*1.168,5.081,2.741,.177,2.982,.168,beam,sign*.15)
      }
      windowAt(-3.582,1.747,2.558,1.305,1.336,true)
      windowAt(1.405,1.747,2.558,2.047,1.336)
      s(-.62,3.473,3.422,9.601,.217,1.809,oak,'planks')
      rail(-.62,3.591,4.231,9.34)
      for(const x of [-5.064,-2.713,.107,3.773]){
        post(x,4.074,3.429)
        lampAt(x,2.462,4.427,.865)
      }
      for(const x of [-3.628,1.84])pot(x,4.039,4.38,1.61)
      barrel(3.012,3.18);barrel(-4.787,3.088)
      ivy(3.911,6.294,2.839,14)
      // Painted wooden hart above the balcony.
      wood(-.603,7.509,3.539,2.147,1.748,.261,dark)
      wood(-.603,7.424,3.695,.44,.662,.137,oak)
      for(const sign of sides) {
        wood(-.603+sign*.319,7.872,3.739,.103,.779,.087,white,-sign*.826)
        wood(-.603+sign*.559,8.125,3.744,.099,.439,.09,white)
        wood(-.603+sign*.314,8.079,3.743,.077,.297,.087,white)
        b(-.603+sign*.128,7.515,3.77,.061,.063,.041,iron)
      }
      wood(-.603,7.183,3.794,.303,.263,.173,chalk)
    }
  },
  {
    name:'Ember Forge',w:9,d:8,
    build(ctx){
      const {room,roof,chimney,s,wood,post,b,lit,barrel,lampAt,windowAt}=tools(ctx)
      room(-1.449,-1.415,4.826,4.134,3.245,{c:stone,mat:'stone',offset:.775})
      roof(-1.45,3.262,-1.412,5.988,5.212,2.514,slate)
      windowAt(-2.844,1.677,.661,.89,1.034)
      chimney(2.281,-.941,0,6.751,1.361)
      s(2.279,1.265,.059,2.513,2.532,2.174,0x635653,'stone')
      for(let j=0;j<4;j++)s(2.278,2.644+j*.264,.064,2.431-.28*j,.273,2.118-.169*j,stone,'stone')
      wood(2.278,1.37,1.188,1.697,1.473,.094,dark)
      for(const sign of sides)for(let k=0;k<5;k++) b(2.277+sign*.944,.209+.401*k,1.167,.285,.384,.252,stone,'stone')
      for(let i=-3;i<=3;i++){
        lit(2.281+i*.199,1.035,1.259,.192,.48+.531*ctx.rng(),.149,i%2?0xff6419:0xffa01f)
        b(2.281+i*.313,2.052-.036*i*i,1.26,.313,.315,.341,chalk,'stone',0,0,-.214*i)
      }
      s(2.279,.56,1.462,2.165,1.119,.621,iron,'stone')
      for(let i=0;i<17;i++)lit(1.42+ctx.rng()*1.7,1.178,1.451+ctx.rng()*.187,.116,.13,.106,i%2?0xff8a29:0xff3d13)
      for(const x of [-3.624,-.057])post(x,3.139,2.632)
      for(let i=0;i<11;i++) b(-3.897+i*.418,2.931,1.977,.408,.171,2.886,oak,'wood',.213)
      lampAt(-3.626,1.834,3.33,.79)
      barrel(-3.223,1.744)
      s(-1.421,.36,2.618,.781,.731,.797,beam,'bark')
      for(const [w,h,y] of [[.923,.117,.788],[.542,.327,.988],[1.142,.232,1.254]]) b(-1.425,y,2.626,w,h,.51,iron,'stone')
      b(-.746,1.276,2.623,.331,.163,.349,stone,'stone')
    }
  },
  {
    name:'Weavers’ Hall',w:11,d:10,
    build(ctx){
      const {room,roof,post,windowAt,s,b,wood,ivy,lampAt}=tools(ctx)
      room(0,-.938,7.964,6.871,3.586,{c:chalk,mat:'stone',door:2.451})
      s(0,3.566,-.938,9.403,.274,8.061,beam,'wood')
      room(0,-.938,9.053,7.746,3.679,{y:3.692,door:0,c:0xffe6be})
      for(const side of sides) {
        const x=side*2.232
        roof(x,7.357,-.871,5.169,9.119,3.637,side<0?green:slate)
        windowAt(x,5.587,2.951,1.236,1.721,true)
        windowAt(x,8.341,3.688,.747,1.162)
        windowAt(side*2.639,1.786,2.52,1.339,1.428)
        for(const t of sides){
          wood(x+t*1.71,5.532,3.041,.175,3.489,.186,beam)
          wood(x+t*1.314,5.639,3.056,.142,3.329,.134,beam,t*.272)
        }
        post(side*4.394,2.751,3.476)
        lampAt(side*1.486,2.463,2.919)
        ivy(side*4.361,7.016,3.133,13)
      }
      for(let i=0;i<5;i++){
        const x=(i-2)*1.47,c=[wine[1],slate[2],brass,green[1],red][i]
        b(x,3.379,3.514,1.135,.51,.092,c,'sand')
        for(let j=-2;j<=2;j++) b(x+j*.219,3.098+.032*Math.abs(j),3.512,.147,.175,.094,white,'sand')
        s(x,.483,4.306,1.188,.964,.767,oak,'wood')
        for(let j=0;j<4;j++) b(x,1.054+j*.165,4.306,1.118-.081*j,.152,.756,j%2?c:white,'sand')
      }
    }
  },
  {
    name:'Rampart Gate',w:12,d:7,
    build(ctx){
      const {b,s,cap,lampAt,wood,lit,pick,ivy}=tools(ctx)
      for(const side of sides) {
        const x=side*3.858
        s(x,3.762,0,3.736,7.524,5.118,stone,'stone')
        s(x,7.702,0,4.254,.623,5.612,0x676875,'stone')
        s(x,8.953,0,4.1,1.924,5.301,chalk,'stone')
        for(const sign of sides){
          for(let i=0;i<11;i++){
            b(x+sign*1.695,.326+i*.68,2.465,.411,.656,.468,pick([chalk,0x817c79,0xb4ad9c]),'stone')
          }
          for(const y of [2.26,5.317,8.893]) {
            b(x+sign*.903,y,2.676,.304,1.019,.113,dark,'stone')
            lit(x+sign*.903,y,2.741,.097,.762,.043,0xf59735)
          }
          lampAt(x+sign*1.282,3.688,3.039)
        }
        cap(x,9.894,0,5.832,4.677,slate)
        b(x,5.153,2.691,.892,2.578,.099,red,'sand')
        b(x,5.317,2.753,.433,.432,.054,brass,'stone',0,0,.785)
        ivy(x+side*1.713,7.543,2.785,18)
      }
      s(0,6.378,0,4.104,2.61,4.783,stone,'stone')
      for(const side of sides){
        for(let i=0;i<4;i++)s(side*(1.875-i*.183),3.847+i*.346,0,.337+i*.359,.348,4.648,chalk,'stone')
        for(let i=-2;i<=2;i++) b(i*.891,8.074,side*2.21,.631,.79,.457,chalk,'stone')
        for(let i=-5;i<=5;i++) {
          const a=i*.245
          b(1.908*Math.sin(a),3.313+1.763*Math.cos(a),side*2.417,.462,.421,.39,0xd4c4a4,'stone',0,0,-a)
        }
      }
      for(let i=-4;i<=4;i++)wood(i*.36,4.457,1.911,.174,1.691,.219,dark)
      wood(0,3.954,1.918,3.592,.161,.271,iron)
      for(const side of sides)for(let i=0;i<4;i++) {
        const x=side*(2.315+i*.995)
        s(x,10.121,2.586,.592,.887,.414,stone,'stone')
      }
    }
  },
  {
    name:'Harvest Barn',w:12,d:11,
    build(ctx){
      const {room,roof,wood,windowAt,lampAt,s,b,pick,frame}=tools(ctx)
      room(-.947,-.666,7.867,8.084,4.918,{door:3.328,c:0xb23926,mat:'planks',cupboard:false})
      roof(-.947,4.922,-.666,9.277,9.515,3.717,straw)
      for(const sign of sides){
        const x=-.947+sign*2.813
        frame(x,1.719,3.513,1.979,3.276,white)
        for(const t of sides)wood(x,1.735,3.572,.153,3.71,.105,white,t*.529)
        lampAt(-.947+sign*1.865,3.747,3.876)
      }
      for(let i=0;i<5;i++)wood(-.947,1.509+i*.749,-4.393,7.138,.118,.139,oak)
      windowAt(-.947,6.182,4.111,1.473,1.126)
      for(let i=0;i<4;i++) for(let j=0;j<4-i;j++){
        const z=-3.286+j*1.788+i*.89
        s(4.321,.698+i*1.384,z,2.018,1.376,1.751,pick(straw),'grass')
        for(const t of sides) b(4.321,.699+i*1.384,z+t*.42,2.034,1.399,.076,oak,'bark')
      }
      for(let i=0;i<9;i++) s(-3.951+i%3*1.574,.517+Math.floor(i/3)*1.046,-3.356,1.555,1.043,1.562,pick(straw),'grass')
    }
  },
  {
    name:'Pinewood Sawmill',w:12,d:10,
    build(ctx){
      const {b,s,wood,post,roof,spin,crate,lampAt}=tools(ctx)
      for(const x of [-4.939,.602,4.929]) for(const z of [-3.823,3.823]){
        post(x,z,4.828,0,.387)
        wood(x-Math.sign(x)*.575,4.105,z,.232,1.653,.231,oak,-Math.sign(x)*.824)
        if(z>0) lampAt(x,3.078,z+.398)
      }
      for(const z of [-3.823,3.823])wood(0,4.662,z,10.367,.323,.269)
      roof(0,4.806,0,11.774,9.356,2.659,green,true)
      for(let i=0;i<5;i++) for(let j=0;j<5-i;j++){
        const x=1.392+i*.346+j*.711,y=.37+i*.65
        s(x,y,-.273,.694,.683,6.726,0x684424,'bark')
        for(const sign of sides){
          b(x,y,-.273+sign*3.377,.559,.547,.047,0xe3aa64,'wood')
          b(x,y,-.273+sign*3.411,.263,.256,.028,0xa76536,'wood')
        }
      }
      s(-2.187,.588,1.163,4.16,1.171,1.648,beam,'planks')
      wood(-2.148,1.277,1.176,4.718,.218,1.811,oak)
      s(-1.847,1.636,1.641,3.955,.468,.553,0x904d26,'bark')
      spin(-2.299,1.431,.953,'z',1.375,draw=>{
        for(let i=0;i<18;i++) {
          const a=i*tau/18
          draw(-Math.sin(a)*.722,Math.cos(a)*.722,0,.441,.878,.127,0x88969d,'stone',0,0,a)
          draw(-Math.sin(a)*1.162,Math.cos(a)*1.162,0,.223,.227,.141,0xc6cdc8,'stone',0,0,a+.483)
        }
        draw(0,0,0,.617,.683,.161,iron,'stone')
      })
      for(let i=0;i<8;i++)s(-2.551,.108+i*.224,-2.889,3.857,.217,1.818,i%2?oak:0xce914b,'planks')
      crate(-4.033,3.517)
    }
  },
  {
    name:'Wildflower Apiary',w:11,d:10,
    build(ctx){
      const {s,b,room,roof,windowAt,lampAt,wood,rail,pot,ivy,lit}=tools(ctx)
      room(0,-2.729,5.889,3.957,3.251,{c:0xffcb70,mat:'planks'})
      roof(0,3.264,-2.729,7.226,5.383,2.851,green)
      for(const t of sides) {
        windowAt(t*1.882,1.696,-.739,1.02,1.176,true)
        lampAt(t*1.152,2.347,-.349,.746)
        ivy(t*2.832,2.966,-.609,8)
        for(let i=0;i<3;i++) {
          const x=t*(i===1?2.379:3.719),z=.194+i*1.894
          const c=[0xe9a634,0xb44326,0x438692][i]
          s(x,.816,z,1.347,1.624,1.172,c,'planks')
          for(let j=0;j<4;j++)wood(x,.255+j*.414,z,1.426,.073,1.248,white)
          wood(x,.546,z+.665,.946,.071,.413,oak)
          wood(x,.637,z+.594,.576,.103,.071,dark)
          roof(x,1.636,z,1.618,1.537,.638,straw)
        }
        rail(t*2.979,0,4.71,3.534)
        pot(t*2.889,.698,4.816,2.312)
      }
      // A brass bee with striped abdomen and two pairs of ivory wings.
      for(let i=-2;i<=2;i++)wood(.216*i,4.132,-.016,.226,.721-.116*Math.abs(i),.124,i%2?dark:brass)
      for(const t of sides){
        b(.321*t,4.647,-.037,.313,.585,.114,white,'sand',0,0,-t*.613)
        lit(.622*t,4.176,.059,.127,.141,.122)
      }
    }
  },
  {
    name:'Golden Mane Stables',w:12,d:11,
    build(ctx){
      const {post,roof,s,wood,b,pick,lampAt,barrel,rail}=tools(ctx)
      roof(0,3.771,-1.546,12.598,6.786,2.851,clay,true)
      s(0,1.867,-4.149,11.288,3.734,.326,oak,'planks')
      for(const x of [-5.398,-1.8,1.8,5.398]){
        for(const z of [-4.011,1.163])post(x,z,3.719,0,.338)
        s(x,.731,-1.316,.177,1.451,4.962,beam,'planks')
        wood(x,3.391,-1.397,.185,.239,5.767)
        lampAt(x,2.668,1.639,.809)
      }
      for(const x of [-3.6,0,3.6]) {
        s(x,.629,1.115,3.252,1.252,.179,oak,'planks')
        rail(x,.647,1.115,3.238)
        for(const t of sides)wood(x,.645,1.246,3.357,.132,.093,white,t*.328)
        const coat=x<0?0x733920:x>0?0xddbb83:0x43332f
        s(x,1.346,-1.381,.961,.995,2.045,coat,'wood')
        for(const sign of sides)for(const e of sides) {
          wood(x+sign*.338,.571,-1.371+e*.737,.227,1.124,.244,coat)
          wood(x+sign*.338,.123,-1.371+e*.737,.252,.237,.259,dark)
        }
        b(x,1.897,-.352,.648,1.357,.685,coat,'wood',.423)
        wood(x,2.439,.325,.773,.741,1.214,coat)
        wood(x,2.196,.993,.625,.493,.553,0xbd8668)
        wood(x,2.373,.825,.816,.676,.103,red)
        for(const t of sides){
          wood(x+t*.234,2.931,-.013,.152,.381,.235,coat,t*.178)
          b(x+t*.387,2.511,.604,.042,.127,.177,dark)
          b(x+t*.186,2.248,1.284,.093,.069,.028,dark)
          b(x+t*.231,2.547,.934,.067,.096,.037,iron)
        }
        for(let i=0;i<5;i++) wood(x,2.809-i*.206,-.295-i*.136,.279,.303,.288,dark)
        for(let i=0;i<4;i++) b(x+.294*i-.463,.23,1.688,.294,.437,.873,pick(straw),'grass')
      }
      for(const x of [-4.571,4.571])barrel(x,3.631)
      s(0,.387,4.424,4.869,.764,1.121,beam,'planks')
      b(0,.783,4.424,4.658,.05,.916,0x499cbe,'glow')
      for(const sign of sides)wood(0,.832,4.424+sign*.533,4.914,.162,.169,oak)
    }
  },
  {
    name:'Sunrise Balloon',w:11,d:11,
    build(ctx){
      const {b,s,wood,lit,barrel,crate,rail,lampAt,post}=tools(ctx)
      // Twelve radial gores meet at the crown. Each cross-section has a
      // solid core, leaving the ropes and burner visible beneath the skirt.
      const widths=[1.43,1.791,2.327,2.955,3.528,4.214,4.662,4.864,4.935,4.724,4.362,3.835,3.061,2.064,1.047]
      for(let i=0;i<widths.length;i++) {
        const r=widths[i],y=6.441+i*.78
        s(0,y,0,r*1.384,.789,r*1.384,red,'sand')
        for(let j=0;j<24;j++) {
          const a=j*tau/24
          const seam=i===1||i===6||i===12||i===14
          const color=seam?brass:j%4<2?(i<6?slate[1]:red):white
          b(r*Math.sin(a),y,r*Math.cos(a),r*.269,.792,r*.267,color,'sand',0,a)
          if(i===7&&j%2===0)b(r*1.136*Math.sin(a),y,r*1.136*Math.cos(a),.798,.798,.065,brass,'wood',0,a,.785)
        }
      }
      s(0,2.283,0,3.176,.223,3.168,oak,'wood')
      for(const t of sides) {
        s(0,3.061,t*1.508,3.176,1.364,.177,oak,'planks')
        s(t*1.506,3.061,0,.176,1.364,2.895,oak,'planks')
        for(const h of [2.474,3.627]){
          wood(0,h,t*1.512,3.249,.106,.235,beam)
          wood(t*1.512,h,0,.227,.106,3.279,beam)
        }
        for(const e of sides) {
          wood(t*1.397,4.948,e*1.393,.114,2.874,.119,beam)
          b(t*2.617,1.841,e*1.437,.067,4.276,.065,0xe5b562,'wood',0,0,t*.59)
          s(t*3.812,.296,e*1.426,.354,.591,.36,beam,'bark')
        }
        crate(3.177,t*3.631); barrel(-3.021,t*3.465)
        rail(t*2.868,0,4.812,3.376)
        post(t*3.823,1.443,2.297)
        lampAt(t*3.823,1.643,1.867,.86)
      }
      rail(0,0,-4.812,8.488)
      s(0,4.156,0,.786,.756,.779,iron,'stone')
      lit(0,5.204,0,.641,1.437,.664,0xff842d)
      lit(0,5.778,0,.916,.549,.916,0xffd66a)
    }
  },
  {
    name:'Snowfall Chapel',w:10,d:12,
    build(ctx){
      const {b,s,wood,room,roof,cap,lit,windowAt,post,lampAt,ivy}=tools(ctx)
      room(.937,-.434,6.862,9.361,5.059,{c:chalk,mat:'stone',door:1.886,cupboard:false})
      roof(.937,5.034,-.434,8.242,10.863,4.862,slate)
      for(const sign of sides) {
        lampAt(.937+sign*1.424,2.497,4.767)
        windowAt(.937+sign*2.476,2.328,4.252,.783,2.754,false,0x72d2f9)
        for(let i=-1;i<=1;i++) {
          const x=.937+sign*3.473,z=-.477+i*2.611
          b(x,2.785,z,.169,3.017,1.304,slate[0],'stone')
          for(let j=-1;j<=1;j++)lit(x+sign*.111,2.707,z+j*.368,.071,2.356-Math.abs(j)*.42,.318,j?0x4294bf:0xffbc47)
          b(x+sign*.133,2.77,z,.126,.118,1.328,beam,'wood')
          s(x,1.936,z+1.028,.642,3.863,.437,stone,'stone')
        }
      }
      for(let i=0;i<12;i++){
        const a=i*tau/12
        b(.937+.871*Math.sin(a),6.486+.871*Math.cos(a),5.022,.443,.361,.229,chalk,'stone',0,0,-a)
        b(.937+.461*Math.sin(a),6.486+.461*Math.cos(a),5.041,.187,.531,.234,i%2?0x508ac9:0xe68c46,'glow',0,0,-a)
      }
      lit(.937,6.486,5.156,.375,.371,.095,0xffcf69)
      s(-3.325,4.008,.714,2.937,8.024,3.146,0xc9c7bc,'stone')
      for(const sign of sides)for(const e of sides)post(-3.325+sign*1.249,.714+e*1.371,2.818,8.031,.277)
      for(let i=0;i<5;i++) b(-3.325,10.491-i*.33,.714,.763+i*.188,.331,.763+i*.188,brass,'stone')
      wood(-3.325,8.119,.714,3.46,.232,3.671)
      cap(-3.325,10.835,.714,4.07,5.304,green)
      windowAt(-3.325,4.336,2.298,.757,2.917,false,0x5d9fdb)
      ivy(-4.575,7.972,2.416,19)
      for(let j=0;j<5;j++)for(const sign of sides) wood(.937+sign*1.941,.416,-3.656+j*1.475,1.979,.308,.593,oak)
    }
  }
]
