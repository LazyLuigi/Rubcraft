import {mammals} from './mammals.js'
import {wings} from './wings.js'

// Each guide entry has a resident in the world. The same models also
// populate other, procedurally chosen home ranges in compatible habitats.
const ranges=[
  [-34,-45.2],[-1.2,52.4],[2,84.4],[-34,-30],[-182,140.4],
  [198,-69.2],[-186.8,-73.2],[46,49.2],[91.6,81.2],[-33.2,29.2],
  [-84.4,138.8],[83.6,134.8],[.4,94],[-64.4,-165.2],[74,-100.4],
  [-49.2,-199.6],[-265.2,320.4],[-230,58],[-330,30],[-323.6,-44.4],
  [278,-220.4],[310,-196.4],[241.2,-318],[-28.4,228.4],[218,52.4],
  [2.4,.74],[-.7,-9.6],[-4.5,-4],[258,43.6],[272.4,-39.6],
  [259.6,87.6],[3.25,7.56],[5,-2.8],[-66.8,-83.6],[-22,41.2],
  [262.8,-59.6],[-3,-7],[5,-16],[73.2,-85.2],[51.6,350],
  [290,-298],[-2.8,7.7],[34,-42],[-2,5],[4.3,1.8],
  [318,-12.4],[329.2,119.6],[291.6,85.2],[-256.4,42.8],[-285,-85]
]
export const habitats=[
  ['Woodlands',[0,2,3,4,5,6,7,8,9,34]],
  ['Meadows',[1,10,11,12,37,41,42,43]],
  ['Mountains',[13,14,15,16,33,38,40]],
  ['Drylands',[17,18,19,20,21,22,23,39,48,49]],
  ['Wetlands',[24,28,29,30,35,44,45,46,47]],
  ['Lakes',[25,26,27,31,32,36]]
]
export const species=[...mammals,...wings].map(({name,draw},id)=>{
  const [x,z]=ranges[id]
  const mode=id>=25&&id<=30?'swim':id===31||id===32?'fish':
    id>=33&&id<=40?'fly':id>=41&&id<=44?'hover':'walk'
  // Camera distances and contact shadows follow each model's proportions.
  let low=Infinity,high=-Infinity,width=0,length=0
  draw({time:0,phase:0,move:0,box(a,b,c,w,h,d){
    low=Math.min(low,b-h/2); high=Math.max(high,b+h/2)
    width=Math.max(width,2*Math.abs(a)+w)
    length=Math.max(length,2*Math.abs(c)+d)
  }})
  const size=Math.max(high-low,length,width)
  return {id,name,draw,x,z,mode,size,low,high,width,length}
})
