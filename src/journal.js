import {designs,chapters,routes} from './sites.js'
import {S,CHUNK} from './terrain.js'
import {postcard,portrait} from './postcards.js'
import {habitats,species} from './fauna.js'
import './journal.css'

const destinations=chapters.map(([name,from,to])=>[name,Array.from({length:to-from},(_,i)=>i+from)])
const locations=routes.map(([i,k],id)=>({name:designs[id].name,x:(i+.5)*S*CHUNK,z:(k+.5)*S*CHUNK}))

export function journal(pos,travel,close){
  const dialog=document.getElementById('journal')
  const tabs=dialog.querySelector('nav'),gallery=dialog.querySelector('.places')
  const heading=dialog.querySelector('h2'),kicker=dialog.querySelector('header small')
  const leave=dialog.querySelector('.leave-book'),foot=dialog.querySelector('footer')
  const journalTitle=heading.textContent,tip=foot.textContent
  const current=[0,0]
  let wild=false
  function select(index){
    current[Number(wild)]=index
    for(const [j,tab] of Array.from(tabs.children).entries())
      tab.setAttribute('aria-pressed',j===index)
    gallery.replaceChildren()
    const ids=(wild?habitats:destinations)[index][1]
    for(const i of ids){
      const {name,x,z}=wild?species[i]:locations[i]
      const d=Math.hypot(x-pos.x,z-pos.z)
      const meters=d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'
      const card=document.createElement('button')
      card.className='destination'
      card.dataset.id=i
      card.setAttribute('aria-label',(wild?'Watch ':'Travel to ')+name)
      card.innerHTML='<span class="number">'+String(i+1).padStart(2,'0')+'</span><strong>'+name+'</strong><span class="distance">'+meters+' <span>↗</span></span>'
      card.prepend(wild?portrait(species[i],index):postcard(i,index))
      card.onclick=()=>travel(i,wild)
      gallery.append(card)
    }
    gallery.scrollTop=0
  }
  leave.onclick=close
  dialog.onpointerdown=e=>{if(e.target===dialog)close()}
  return {
    show(animals=false){
      wild=animals
      dialog.hidden=false
      dialog.classList.toggle('wildlife',wild)
      heading.textContent=wild?'Wildlife Guide':journalTitle
      kicker.textContent=wild?'Rubcraft · 50 species':'Rubcraft · 40 destinations'
      foot.textContent=wild?'Choose an animal to see it in the wild. You’ll arrive in flight mode.':tip
      leave.setAttribute('aria-label',wild?'Close wildlife guide':'Close travel journal')
      tabs.setAttribute('aria-label',wild?'Habitats':'Regions to explore')
      tabs.replaceChildren()
      for(const [index,[name,ids]] of (wild?habitats:destinations).entries()){
        const btn=document.createElement('button')
        btn.innerHTML=name+' <small>'+ids.length+'</small>'
        btn.onclick=()=>select(index)
        tabs.append(btn)
      }
      select(current[Number(wild)])
      heading.focus({preventScroll:true})
    },
    hide(){dialog.hidden=true},
    visible:()=>!dialog.hidden,
    animals:()=>wild
  }
}
