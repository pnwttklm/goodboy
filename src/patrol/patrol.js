import { $, hide } from '../ui.js'
import { prepareCast } from '../cast.js'
import { clamp, pad, random } from '../math.js'
import { monitor } from '../surface.js'
import { Watch, makeCase, missions, pitchSeeds, lookName, deck } from './cases.js'
import { WatchView } from './view.js'
import { overlay } from './hud.js'

const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const button=(cmd,label,symbol,key)=>'<button data-do="'+cmd+'">'+(symbol?icon(symbol):'')+
  '<span>'+label+'</span>'+(key?'<kbd>'+key+'</kbd>':'')+'</button>'
const shell='<canvas id="watchGlass" aria-label="K9 observation camera"></canvas>'+
  '<div id="watchLive" aria-live="polite"></div>'+
  '<div id="watchBar" hidden><div class="senses">'+
  button('scent','Scent','senseicon','F')+button('review','Rewind','replayicon','R')+
  '</div><div class="commit">'+button('zoom','1×','cameraicon','Z')+button('bark','Bark','barkicon','E')+
  '</div></div><button id="watchNext" data-do="next" hidden>Skip <kbd>Enter</kbd></button>'+
  '<div id="watchPanel" hidden><section><div class="unit"></div><h2></h2><div class="desc"></div>'+
  '<div class="choices"></div><div class="foot"></div></section></div>'
const bestTime=n=>(n/1000).toFixed(2)+' s'
const directions={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],
  ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]}
export class Patrol {
  constructor(game,sound,music,best,save) {
    this.game=game;this.sound=sound;this.music=music
    this.best=best;this.save=save
    this.clock=0
    this.screen='loading'
    this.root=document.createElement('div')
    this.root.id='watch'
    this.root.innerHTML=shell
    document.body.appendChild(this.root)
    this.bar=$('watchBar')
    this.panel=$('watchPanel')
    this.glass=$('watchGlass')
    this.hud=overlay(this.glass)
    this.buttons={}
    this.root.querySelectorAll('[data-do]').forEach(b=>{
      this.buttons[b.dataset.do]=b
      b.onclick=()=>{b.blur();this.command(b.dataset.do)}
    })
    this.bind()
  }
  async open() {
    document.body.classList.add('watching')
    hide('main');hide('load',false);hide('tools')
    $('load').firstElementChild.textContent='K9 Patrol   /   Bangkok'
    try{
      await Promise.all([prepareCast('memory'),document.fonts.load('700 24px "Noto Sans Thai"','กรุงเทพ'),
        ...['Head','Label','Text','Bold','Mono'].map(face=>document.fonts.load('24px '+face))])
      if(this.dead)return
      hide('title');hide('load');hide('stage',false);hide('tools',false)
      this.location(0)
      this.menu()
    }catch(e){
      console.error(e)
      this.game.home()
      this.game.panel('Bangkok','Couldn’t start K9 Patrol',e.message,[['Title',()=>this.game.home()]],()=>this.game.home())
    }
  }
  close() {
    this.dead=true
    this.view?.dispose()
    this.root.remove()
    this.game.score('silence')
    document.body.classList.remove('watching')
  }
  location(kind){
    if(this.view?.kind===kind)return
    this.view?.dispose()
    this.view=new WatchView(kind,this.game.options.reduced)
  }
  resize(){
    this.view?.v.resize()
    this.hud.resize()
    if(this.view&&this.screen!=='loading')this.draw()
  }
  bind(){
    const a=this.glass
    const pick=e=>this.view.hit(e.clientX/innerWidth,e.clientY/innerHeight,this.w.scent)
    a.onpointerdown=e=>{
      if(this.screen!=='round'||!this.w.active)return
      if(e.button===2){this.w.clear();return}
      a.setPointerCapture(e.pointerId)
      this.pointer={x:e.clientX,y:e.clientY,id:e.pointerId,distance:0,hit:pick(e)}
    }
    a.onpointermove=e=>{
      if(this.screen!=='round'||!this.w.active)return
      const p=this.pointer
      if(!p||p.id!==e.pointerId){
        if(e.pointerType==='mouse'){
          this.view.hover=pick(e)
          a.style.cursor=this.view.hover<0?'crosshair':'pointer'
        }
        return
      }
      const x=e.clientX-p.x,y=e.clientY-p.y
      p.x=e.clientX;p.y=e.clientY
      p.distance+=Math.hypot(x,y)
      if(p.distance>7)this.view.drag(x,y)
    }
    a.onpointerup=e=>{
      const p=this.pointer
      if(!p||p.id!==e.pointerId)return
      this.pointer=null
      if(this.screen!=='round'||!this.w.active||p.distance>7)return
      // Take the person under the finger on contact, not after they walk away.
      this.w.lock(p.hit)
      if(this.view.zoom>1)this.view.follow=true
      this.view.hover=-1
    }
    a.onlostpointercapture=e=>{if(e.pointerId===this.pointer?.id)this.pointer=null}
    a.onpointerleave=()=>{if(this.view)this.view.hover=-1}
    a.onwheel=e=>{
      if(!this.w?.active||this.screen!=='round')return
      e.preventDefault()
      this.view.zoomBy(Math.exp(-clamp(e.deltaY,-180,180)*.003),this.w.selected,e.clientX/innerWidth,e.clientY/innerHeight)
    }
    a.oncontextmenu=e=>e.preventDefault()
  }
  show(screen,unit,title,desc,items,back,foot=''){
    this.pointer=null
    this.screen=screen
    this.root.dataset.screen=screen
    this.bar.hidden=this.buttons.next.hidden=true
    this.panel.hidden=false
    this.panel.querySelector('.unit').innerHTML=unit
    this.panel.querySelector('h2').innerHTML=title
    this.panel.querySelector('.desc').innerHTML=desc
    this.panel.querySelector('.foot').innerHTML=foot
    const rows=this.panel.querySelector('.choices')
    rows.replaceChildren()
    this.back=back
    this.actions=items.map(([label,action,aside],i)=>{
      const b=document.createElement('button')
      b.innerHTML='<span>'+label+'</span>'+(aside?'<small>'+aside+'</small>':'')
      b.onclick=()=>{this.sound.unlock();action()}
      rows.append(b)
      return b
    })
    hide('pause')
    hide('tools',screen==='paused')
    this.panel.scrollTop=0
    document.activeElement?.blur()
  }
  menu(){
    this.w=null
    this.location(0)
    this.view.reset()
    this.clock=0
    this.sound.pause(false)
    this.game.room('terminal')
    this.game.score('silence')
    this.session=null
    this.show('menu',icon('paw')+' Good Boy &nbsp; / &nbsp; Bangkok','K9 <em>Patrol</em>',
      'You’re Mochi. Read the crowd.<br>One bark tells Krit who to stop.',
      [['Three cases',()=>this.run('pitch'),'Pitch run  ›'],
       ['Endless shift',()=>this.run('endless'),this.best.streak?'Best  '+this.best.streak:'Keep going  ›'],
       ['Case files',()=>this.files(),'Practice  ›'],
       ['Back to story menu',()=>this.game.home()]],()=>this.game.home(),
      'SUVARNA­BHUMI &nbsp; / &nbsp; SIAM &nbsp; / &nbsp; YAOWARAT')
    this.draw()
  }
  files(){
    this.show('files','K9 unit   /   Bangkok','Case files',
      'Choose a call. Each run gives you a new crowd.',
      [...missions.map((c,i)=>[pad(i+1)+' &nbsp; '+c.name,()=>this.run('single',i),this.best['time'+i]?bestTime(this.best['time'+i]):c.place]),
       ['Back',()=>this.menu()]],()=>this.menu(),'PERSONAL BESTS &nbsp; / &nbsp; CLEAN SEARCHES')
  }
  run(mode,kind=0){
    this.session={mode,kind,number:0,stats:[],points:0,wins:0,bag:[],last:-1}
    this.deal()
  }
  deal(again=false){
    const s=this.session
    if(!again){
      if(s.mode==='pitch')s.kind=s.number
      if(s.mode==='endless'){
        if(!s.bag.length){
          s.bag=deck(seed(),s.last)
        }
        s.kind=s.bag.shift()
        s.last=s.kind
      }
      s.seed=s.mode==='pitch'?pitchSeeds[s.kind]:seed()
      s.level=s.mode==='endless'?Math.min(2,Math.floor(s.number/3)):0
      s.variant=s.mode==='pitch'?0:random(s.seed^199).int(3)
    }
    s.retry=again
    const c=makeCase(s.kind,s.seed,s.level,s.variant)
    this.location(c.kind)
    this.view.start(c)
    this.screen='round'
    this.root.dataset.screen='round'
    this.panel.hidden=true
    this.buttons.next.hidden=true
    this.sound.pause(false)
    this.game.room(c.kind?c.scene:'terminal')
    this.game.score('patrol')
    this.w=new Watch(c,(name,pan)=>this.game.fx(name,pan),s.mode==='single'&&this.game.options.relaxed)
    this.lastPhase=''
    this.roundDone=false
    this.pointer=null
    this.clock=0
    hide('tools',false)
    hide('pause',false)
    document.activeElement?.blur()
    this.draw()
  }
  score(){
    if(this.roundDone)return
    const s=this.session,w=this.w,c=w.file
    this.roundDone=true
    if(s.mode==='pitch')s.stats.push(w.success)
    s.points+=w.points
    s.wins+=+w.success
    s.record=false
    if(s.mode==='endless'&&s.wins>(this.best.streak||0)){
      this.best.streak=s.wins
      s.record=true
    }
    if(s.mode==='single'&&w.success&&!w.relaxed&&!s.retry&&!w.usedScent&&!w.usedReview){
      const time=Math.round(1000*(c.limit-w.remaining)), key='time'+c.kind
      if(!this.best[key]||time<this.best[key]){this.best[key]=time;s.record=true}
    }
    if(s.record)this.save(this.best)
  }
  finish(){
    const s=this.session,w=this.w,c=w.file
    this.score()
    if((s.mode==='pitch'&&s.number<2)||(s.mode==='endless'&&w.success)){
      s.number++
      this.deal()
      return
    }
    const back=()=>this.menu(),again=()=>this.deal(true)
    const fresh=()=>this.run(s.mode,c.kind)
    let title,summary,items
    if(s.mode==='pitch'){
      title=s.wins===3?'Good boy.':s.wins+' of 3 solved'
      summary=missions.map((m,i)=>'<p><b class="'+(s.stats[i]?'ok':'no')+'">'+
        (s.stats[i]?'✓':'×')+'</b> '+m.place+'</p>').join('')
      items=[['Endless shift',()=>this.run('endless'),'New crowd  ›'],['Run again',fresh],['K9 menu',back]]
    }else if(s.mode==='endless'){
      title='Shift over'
      summary='<b>'+s.wins+' solved</b> &nbsp; / &nbsp; Best streak '+(this.best.streak||0)+'<br>'+c.missed+'.'
      items=[['New shift',fresh],['Practice this case',()=>{this.session={...s,mode:'single',points:0,number:0,stats:[],wins:0};again()}],['K9 menu',back]]
    }else {
      title=w.success?c.solved:w.expired?'Time’s up':'Missed call'
      summary=(w.success?'Good nose, Mochi.':c.missed+'.')+'<br>'+
        (w.thief?'No. '+(c.answer+1)+' · '+lookName(c.crowd[c.answer]):w.square?'The helper stopped the adult who took Min’s hand.':'The passenger walked away from the '+c.bag.word+' case.')
      if(s.record)summary+='<br>New best · '+bestTime(this.best['time'+c.kind])
      items=[['New crowd',fresh],['Same crowd',()=>{Object.assign(s,{stats:[],points:0,wins:0});again()}],['Case files',()=>this.files()],['K9 menu',back]]
    }
    this.game.score(w.success?'home':'silence')
    this.show('result','K9 Patrol &nbsp; / &nbsp; '+s.points+' pts',title,summary,items,back,
      s.mode==='pitch'?'KRIT &nbsp; / &nbsp; “I’VE GOT YOU, TOO.”':'BANGKOK &nbsp; / &nbsp; K9 UNIT')
    this.clock=0
    this.draw()
  }
  pause(lost=false){
    if(this.screen==='paused'&&!lost){this.resume();return}
    if(this.screen!=='round')return
    this.sound.pause(true)
    const w=this.w
    const help=w.thief?'Watch for five seconds. Compare the hat, glasses, strap and shoes. Press a number to select.':
      w.square?'Follow the star balloon. Tag who led Min away with E. Then pick who stepped in and press E to bark. Tap the first tag to undo.':
      'Track the passenger who leaves the '+w.file.bag.word+' case. Keep watching as they walk away.'
    const actions=[['Resume',()=>this.resume()],['K9 menu',()=>this.menu()],['Story menu',()=>this.game.home()]]
    this.show('paused',w.file.place+' &nbsp; / &nbsp; '+w.file.alert,'Paused',
      help+'<br><br>Tap or use arrows to select. <b>F</b> shows scent. <b>R</b> rewinds once while the clock runs. <b>E</b> barks.'+
      (w.thief?'':' <b>Z</b> zooms. Drag to pan. <b>0</b> resets the view.'),actions,()=>this.resume())
  }
  resume(){
    this.screen='round'
    this.root.dataset.screen='round'
    this.sound.unlock();this.sound.pause(false)
    this.panel.hidden=true
    hide('tools',false);hide('pause',false)
    document.activeElement?.blur()
    this.draw()
  }
  command(name){
    if(this.screen!=='round')return
    const w=this.w
    if(name==='next'&&(w.phase==='brief'||w.phase==='proof'))w.next()
    if(name==='review')w.rewind()
    if(name==='scent'){
      w.toggle()
      if(w.scent)this.view.reset()
    }
    if(name==='bark')w.bark()
    if(name==='zoom')this.view.zoomBy(this.view.zoom<1.9?2.06:.01,w.selected)
  }
  key(key,shift){
    if(this.screen==='loading')return false
    if(this.screen!=='round'){
      if(key==='Escape'||(key==='KeyP'&&this.screen==='paused')){this.back?.();return true}
      let i=this.actions.indexOf(document.activeElement)
      if(key==='Enter'||key==='Space'){
        if(i<0 && document.activeElement===document.body){this.actions[0].click();return true}
        return false
      }
      if(directions[key] || key==='Tab'){
        const d=key==='Tab'?(shift?-1:1):directions[key][0]||directions[key][1]
        if(i===-1&&d<0)i=0
        this.actions[(i+d+this.actions.length)%this.actions.length]?.focus()
        return true
      }
      return false
    }
    const w=this.w
    if(key==='Escape'||key==='KeyP'){this.pause();return true}
    if(key==='Enter'&&w.phase!=='live'){this.command('next');return true}
    if(key==='KeyR'){this.command('review');return true}
    if(!w.active)return false
    if(directions[key])this.view.move(w,...directions[key])
    else if(key==='Tab')this.view.move(w,shift?-1:1,0,true)
    else if(['Space','KeyE','Enter'].includes(key))this.command('bark')
    else if(key==='KeyF')this.command('scent')
    else if(key==='KeyZ')this.command('zoom')
    else if(key==='Backspace'||key==='KeyX')w.clear()
    else if(key==='Digit0')this.view.reset()
    else if(['Minus','Equal'].includes(key))this.view.zoomBy(key==='Minus'?.78:1.28,w.selected)
    else if(/^Digit[1-6]$/.test(key)&&w.thief)w.lock(Number(key.at(-1))-1)
    else return false
    return true
  }
  draw(dt=0){
    const w=this.w,s=this.session,v=this.view
    if(this.screen==='round'||this.screen==='paused'){
      v.render(w,dt)
      this.hud.draw(w,v,s)
      if(this.screen==='paused')return
      const live=w.phase==='live', review=!!w.review, b=this.buttons
      this.bar.hidden=!live
      this.root.classList.toggle('liveCamera',live&&!w.thief||w.phase==='proof')
      b.next.hidden=!['brief','proof'].includes(w.phase)
      if(live){
        const label=(n,v)=>{
          const span=b[n].querySelector('span')
          if(span.textContent!==v)span.textContent=v
        }
        label('bark',w.square&&!w.two?'Tag':'Bark')
        label('review',review?'Return':'Rewind')
        label('zoom',v.zoom>1.03?v.zoom.toFixed(1)+'×':'Zoom')
        b.zoom.hidden=w.thief
        b.review.disabled=w.usedReview&&!review
        b.scent.disabled=b.zoom.disabled=b.bark.disabled=review
        b.scent.setAttribute('aria-pressed',String(w.scent))
        b.bark.classList.toggle('ready',!w.waiting&&w.selected>=0)
        b.bark.dataset.active=String(!w.waiting&&w.selected>=0)
      }
      const line=(w.two?'Who stepped in?':w.file.ask)+' '+(w.phase==='proof'?(w.success?'Solved':'Missed'):
        w.phase==='live'&&w.thief&&w.selected>=0?'Selected number '+(w.selected+1):w.phase)
      if($('watchLive').textContent!==line)$('watchLive').textContent=line
    }else{
      this.root.classList.remove('liveCamera')
      this.hud.draw()
      v.hero(this.game.options.reduced?1:this.clock,this.screen==='result')
    }
  }
  frame(dt){
    if(this.screen==='loading'||this.screen==='paused')return
    this.clock+=dt
    if(this.screen==='round'){
      monitor(dt)
      const w=this.w
      w.tick(dt)
      if(w.phase==='end'){this.finish();return}
      if(this.lastPhase!==w.phase){
        this.lastPhase=w.phase
        if(w.phase==='proof')this.game.score('quiet')
        if(w.phase==='sent')this.game.score('silence')
        this.view.hover=-1
      }
      const danger=w.phase==='live'?w.relaxed?.2:clamp(1-w.remaining/w.file.limit):.13
      this.game.ambience(dt,w.phase==='sent'&&!w.expired&&w.age>.35&&w.age<1.56?5:0,danger)
      this.music.play(danger)
    }else if(this.screen==='result')this.music.play(0)
    this.draw(dt)
  }
}
