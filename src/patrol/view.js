import { T, V, stage, mix, clamp, PI, sin, cos, ramp, add, canvasMap, node } from '../stage.js'
import { disposeScene } from '../surface.js'
import { at,updatePose } from './cases.js'
import { crowdArt } from '../search/crowd.js'
import { city,lighting } from './places.js'
import { suspect,star,keepsake,carryOn } from './props.js'

const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const home={x:0,z:5.54}
function contact(scene,count) {
  const map=canvasMap(64,64,g=>{
    const fill=g.createRadialGradient(32,32,1,32,32,32)
    fill.addColorStop(0,'#0c0b12c0');fill.addColorStop(.32,'#100e1690');fill.addColorStop(1,'#1b151900')
    g.fillStyle=fill;g.fillRect(0,0,64,64)
  })
  const marks=add(scene,new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,opacity:.79
  }),count))
  marks.frustumCulled=false
  marks.count=0
  const m=new T.Object3D()
  m.rotation.x=-PI/2
  return {
    reset(){marks.count=0},
    at(p,w=1.23,h=.93){
      m.position.set(p.x,.039,p.z)
      m.scale.set(w,h,1);m.updateMatrix()
      marks.setMatrixAt(marks.count++,m.matrix)
      marks.instanceMatrix.needsUpdate=true
    }
  }
}
function lens(view,eye,aim,height,width=0) {
  const {cam}=view
  cam.position.fromArray(eye)
  cam.lookAt(...aim)
  const dist=Math.hypot(...eye.map((v,i)=>v-aim[i]))
  cam.fov=360/PI*Math.atan(Math.max(height,width/cam.aspect)/(2*dist))
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}
function pathHides(p,from,to) {
  const x=to.x-from.x,z=to.z-from.z
  const k=clamp(((p.x-from.x)*x+(p.z-from.z)*z)/(x*x+z*z+.001))
  return Math.hypot(from.x+k*x-p.x,from.z+k*z-p.z)<.94
}
export class WatchView {
  constructor(kind,reduced=false) {
    this.kind=kind
    this.reduced=reduced
    const v=this.v=stage(lighting[kind])
    const {mochi,krit,scene}=v
    mochi.sample.visible=false
    krit.wrap.visible=false
    krit.radio.visible=true
    this.city=city(v,kind)
    this.art=crowdArt(scene,6600,true)
    this.contact=contact(scene,180)
    this.alarm=add(scene,new T.PointLight(0xff4226,0,14,1.26),2,4,4)
    this.targets=[]
    this.reset()
  }
  start(file) {
    this.reset()
    if(this.group){
      this.group.removeFromParent()
      disposeScene(this.group)
    }
    const group=this.group=node(this.v.scene)
    this.file=file
    this.bags=new Map()
    this.balloon=file.kind===1?star(group):null
    if(file.kind===0) for(const id of file.short)this.bags.set(id,carryOn(group,file.bag.color))
    if(file.kind===2) {
      this.line=file.crowd.map(p=>suspect(group,p))
      this.item=keepsake(group,file.item)
    }
    this.targets=[]
  }
  dispose() {disposeScene(this.v.scene)}
  reset() {this.zoom=1; this.cx=0; this.cz=0; this.follow=false;this.hover=-1}
  zoomBy(d,id,x=.5,y=.5) {
    if(this.kind===2)return
    const p=this.file.crowd[id]
    const q=p||this.v.groundAt(x,y)
    this.zoom=clamp(this.zoom*d,1,3.2)
    if(this.zoom<=1.02){this.reset();return}
    this.follow=!!p
    if(q){this.cx=clamp(q.x,-9,9);this.cz=clamp(q.z,-6,6)}
  }
  drag(dx,dy) {
    if(this.kind===2)return
    this.follow=false
    const scale=(this.span||18)/innerWidth
    this.cx=clamp(this.cx-dx*scale,-10,10);this.cz=clamp(this.cz-dy*scale*1.44,-7,7)
  }
  hit(x,y,scent=false) {
    let score=Infinity,id=-1
    for(let q of this.targets){
      if(q.behind||(scent&&!this.file.short.includes(q.id)))continue
      if(q.number && Math.abs(x*innerWidth-q.number.x)<q.number.e*.6 && Math.abs(y*innerHeight-q.number.y)<q.number.d*.65) return q.id
      const dx=(x-q.x)*innerWidth
      const dy=(y-q.y)*innerHeight
      const r=Math.max(15,q.h*.31)
      const dist=Math.hypot(dx/r,dy/Math.max(q.h*.64,17))
      if(dist<1.09 && dist<score){score=dist;id=q.id}
    }
    return id
  }
  move(w,dx,dy,cycle=false) {
    const choices=this.targets.filter(q=>q.id!==w.first&&(!w.scent||w.file.short.includes(q.id)))
    const focus=this.targets[w.selected]
    const visible=choices.filter(q=>q.x>.008&&q.x<.992&&q.y>.09&&q.y<.91)
    const list=visible.length?visible:choices
    if(!list.length)return
    let chosen
    if(cycle||w.thief) {
      const order=[...choices].sort((a,b)=>w.thief?a.id-b.id:a.x-b.x)
      let i=order.indexOf(focus)
      const step=dx||dy||1
      if(i<0&&step<0)i=0
      chosen=order[(i+step+order.length)%order.length]
    }else{
      let best=Infinity
      for(const q of list){
        if(q===focus)continue
        const a=(q.x-(focus?.x??.5))*innerWidth,b=(q.y-(focus?.y??.5))*innerHeight
        const along=a*dx+b*dy, cross=Math.abs(a*dy-b*dx)
        const cost=focus?(along>2?along+2*cross:innerWidth+along+2*cross):Math.hypot(a,b)
        if(cost<best){best=cost;chosen=q}
      }
    }
    if(chosen){
      w.lock(chosen.id)
      if(this.zoom>1)this.follow=true
      if(!w.thief&&!(chosen.x>.04&&chosen.x<.96&&chosen.y>.2&&chosen.y<.82)) {
        this.cx=chosen.p.x;this.cz=chosen.p.z
      }
    }
  }
  label(p,y) {
    const v=this.v,q=v.project(p,y??.89*p.size),f=v.project(p,.02),h=v.project(p,1.78*p.size)
    return {...q,id:p.id,p,foot:f.y,top:h.y,h:Math.max(1,(f.y-h.y)*innerHeight)}
  }
  // Two shots of Mochi give the patrol a face even before selecting a case.
  hero(t,closing=false) {
    const v=this.v,{mochi,krit,cam,render}=v
    const tall=cam.aspect<1
    const u=sin(t*.62)
    this.city(t)
    this.art.start();this.art.finish();this.contact.reset()
    this.alarm.intensity=0
    if(this.group)this.group.visible=false
    const z=this.kind===2?1.72:1.62
    const tx=tall?.02:-.68
    if(closing) {
      krit.place(t,.77,z-.22,-1.26,'pet')
      mochi.place(t,-.29,z,1.26,'wag',0,0,.03)
      const end=mochi.head.getWorldPosition(new V())
      end.y+=.075
      krit.touch(end,.93)
      lens(v,[-.68,1.09,z+2.73],[tall?.13:-.38,.757,z-.09],2.04,tall?2.68:3.1)
    }else{
      mochi.place(t,0,z,-.4,'listen',0,0,-.24+.28*sin(t*.84))
      krit.place(t,1.23,z-.97,-.59,'idle')
      const push=.043*cos(t*.58)
      lens(v,[.64+push,.68+.029*u,z+1.71+push],[tx,tall?.27:.52,z+.17],tall?2.2:1.63,tall?1.58:2.46)
    }
    v.scene.fog.density=.042
    render(!closing)
  }
  camera(w,t,dt){
    const v=this.v,c=w.file,tall=v.cam.aspect<1
    if(w.phase==='brief') {
      const h=this.reduced?1:w.age
      if(this.kind===2)lens(v,[1.27,1.3,5.68],[0,1.5,-5.71],5.9,5.25)
      else lens(v,[1.1,10.6,13.3-h*.52],[0,1.04,-2.6],11.6,13.95)
    }else if(w.phase==='proof'){
      let aim = at(c.crowd[c.answer],t)
      if(!this.kind){
        const k=clamp((t-c.event)*.31)
        aim={x:mix(c.focus.x,aim.x,.38+k*.36),z:mix(c.focus.z,aim.z,.38+k*.36)}
      }else {
        const kid=at(c.child,t)
        aim={x:mix(kid.x,aim.x,.32),z:mix(kid.z,aim.z,.32)}
        const ease=ramp(c.stop-.3,c.stop+.5,t)
        aim.x=mix(aim.x,kid.x+.58*c.dir,ease)
        aim.z=mix(aim.z,kid.z,ease)
      }
      const [x,z]=[aim.x,aim.z]
      lens(v,[x+(this.kind?-c.dir*.46:.82),5.46,z+5.96],[x,1.03,z],this.kind?5.6:4.86,5.32)
    }else{
      if(this.follow&&w.selected>=0&&this.zoom>1){
        const p=c.crowd[w.selected],k=1-Math.exp(-dt*9)
        this.cx=mix(this.cx,p.x,k);this.cz=mix(this.cz,p.z,k)
      }
      const x=this.cx,z=this.cz-(tall?.12:.57)
      const height=(this.kind===1?17.3:16.35)/this.zoom,width=(tall?16.93:19.4)/this.zoom
      lens(v,[x,17.5,z+17.8],[x,.62,z],height,width)
      this.span=Math.max(width,height*v.cam.aspect)
    }
  }
  people(w,t,chase) {
    const {art,contact,kind}=this
    const file=w.file, proof=w.phase==='proof'
    art.start();contact.reset()
    const focus=file.crowd[file.answer]
    const kid=file.child&&at(file.child,t)
    const selected=file.crowd[w.pick]
    const between=p=>pathHides(p,this.v.cam.position,this.v.mochi.root.position)||
      pathHides(p,this.v.cam.position,selected)
    for(const p of file.crowd){
      const featured=file.short.includes(p.id)
      let hide=false
      if(proof && p!==focus && p.id!==file.helper && [focus,kid,file.crowd[file.helper]].some(q=>
        q && p.z>q.z && p.z<q.z+3.4 && Math.abs(p.x-q.x)<.95))hide=true
      if(chase&&p.id!==w.pick){
        hide=pathHides(p,home,selected)||near(p,selected)<1.42||between(p)
      }
      if(p.drop&&t>=file.event-.44&&t<file.event+.22)p.a=Math.atan2(-p.side*4.6,.9)
      const hold=p.bag && (!p.drop||t<file.event)
      const bag=this.bags.get(p.id)
      if(bag){
        bag.visible=!hide
        if(p.drop && t>=file.event-.34){
          bag.position.set(file.spot.x,0,file.spot.z)
          bag.rotation.y=Math.atan2(-p.side*4.6,.9)
        }else{
          bag.position.set(p.x+.49*p.size*p.side*cos(p.a),0,p.z-.49*p.size*p.side*sin(p.a))
          bag.rotation.y=p.a
        }
        bag.scale.setScalar(p.size)
        if(bag.visible)contact.at(bag.position,.92,.62)
      }
      if(hide)continue
      let sleeve
      if(p.role==='lead'){
        const u=ramp(file.event-.27,file.event+.06,t)*ramp(file.stop+.21,file.stop-.06,t)
        if(t>file.event-.12&&t<file.stop+.13)p.a=Math.atan2(file.dir*5.14,.76)
        sleeve={side:-file.dir,amount:u,to:[-.412*file.dir,.763,-.298]}
      }
      if(p.role==='helper'){
        const u=ramp(file.stop-.6,file.stop,t)*ramp(file.stop+1.69,file.stop+.7,t)
        if(t>file.stop-.2&&t<file.stop+1.72)p.a=-file.dir*1.73
        sleeve={side:-file.dir,amount:u,to:[-.41*file.dir,1.53,.59]}
      }
      const dim=(w.scent&&!w.review&&w.phase==='live'&&!featured)||
        (proof && p.id!==file.answer&&p.id!==file.helper)
      art.person(p,t,{bag:hold,externalBag:!!bag,dim,sleeve,speak:p.role==='helper'?sleeve.amount:0})
      contact.at(p)
    }
    if(kind===1){
      const child=updatePose(file.child,t)
      if(t>file.event-.12&&t<file.stop+.13)child.a=Math.atan2(file.dir*5.14,.76)
      const amount=ramp(file.event-.22,file.event+.06,t)*ramp(file.stop+.21,file.stop-.06,t)
      art.person(child,t,{sleeve:{side:file.dir,amount,to:[.38*file.dir,1.211,.45]}})
      contact.at(child,.76,.58)
      this.balloon(child,t,file.dir)
    }
    art.finish()
  }
  chase(w) {
    const v=this.v,q=w.file.crowd[w.pick], age=w.age
    const start=w.thief?{x:0,z:3.92}:home
    const u=ramp(.24,1.79,age)
    const dx=q.x-start.x,dz=q.z-start.z
    const a=Math.atan2(dx,dz),len=Math.max(0,Math.hypot(dx,dz)-1.18)
    const x=start.x+u*len*sin(a),z=start.z+u*len*cos(a)
    const speed=age>.24&&u<.998?clamp(len*.94,1.8,6.6):0
    v.mochi.place(w.time,x,z,a,speed?'dash':w.success||age<1.75?'bark':'listen',speed)
    if(age<.46||this.reduced)return
    if(age<1.51){
      const qx=x+.67*sin(a),qz=z+.67*cos(a)
      lens(v,[x-2.69*sin(a)+1.11*cos(a),1.15,Math.min(7.56,z-2.69*cos(a)-1.11*sin(a))],[qx,.68,qz],2.25,2.06)
    }else{
      const tx=q.x-.51*sin(a),tz=q.z-.51*cos(a)
      lens(v,[tx+2.83*cos(a)-1.54*sin(a),1.06,tz-2.83*sin(a)-1.54*cos(a)],[tx,.77,tz],2.81,2.58)
    }
  }
  theft(w,t) {
    const v=this.v,c=w.file
    const a=this.line[c.answer], grab=ramp(.83,1.36,t),run=ramp(1.46,2.25,t)
    for(let i=0;i<this.line.length;i++) if(i!==c.answer)this.line[i].hide()
    v.krit.place(t,-.55,-.97,.11,t<1.46?'idle':'reach')
    v.mochi.place(t,-1.36,-.46,.84,t<1.14?'sniff':'listen')
    const z=-2.74+1.91*ramp(0,1.21,t)+Math.max(0,t-1.4)*1.94
    const x=.533-.18*grab+.16*run+.083*sin(t*2)
    a.place(t,x,z,-.23-.41*grab+.63*run,'idle',t<1.14?1.33:t<1.52?.2:2.24)
    const hand=a.arms[0]
    hand.arm.rotation.z-=.64*grab*(1-run)
    hand.arm.rotation.x-=.76*grab*(1-run)
    hand.fore.rotation.x=-.73-.29*run
    const prop=this.item
    prop.visible=true
    const pos=v.krit.hand.getWorldPosition(new V()),snatched=hand.palm.getWorldPosition(new V())
    prop.position.lerpVectors(pos,snatched,ramp(1.08,1.42,t))
    prop.position.y-=.103
    prop.position.z+=.086
    prop.rotation.set(-.031,.13*sin(t*5),-.1-.173*sin(t*6.12))
    if(t<1.53) {
      lens(v,[-.48,1.25,1.88],[-.149,1.07,-.63],2.31,1.89)
    }else{
      const f=ramp(2.08,3.64,t)*ramp(5,4.28,t)
      lens(v,[x+.57-.44*run,1.04+f*.37,z+3.07],[x,1.02+.29*f,z+.08],2.71-1.06*f,1.61-.56*f)
    }
  }
  lineup(w,t) {
    const v=this.v,c=w.file
    const n=c.crowd.length
    const gap=v.cam.aspect<.95?.804:1.066
    v.krit.hide();v.mochi.hide();this.item.visible=false
    for(let i=0;i<n;i++){
      const p=c.crowd[i]
      p.x=gap*(i-(n-1)*.5);p.z=0
      const a=this.line[i]
      a.place(t+i*.91,p.x,p.z,0,'idle')
      a.head.rotation.y=.079*sin(t*1.86+i*1.441)
      a.torso.rotation.y=.033*sin(t*1.7+i*.75)
    }
    const width=gap*n+.14
    lens(v,[.015,1.25,6.69],[0,.86,0],3.39,width)
    this.targets=c.crowd.map(p=>this.label({...p,size:.95},.84))
  }
  render(w,dt=0) {
    const v=this.v,c=w.file,t=w.footage
    const chase=w.phase==='sent'&&!w.expired,proof=w.phase==='proof'
    const witness=w.phase==='witness'||w.review||proof
    this.group.visible=true
    this.city(t)
    this.alarm.intensity=w.phase==='sent'&&!w.success?(this.reduced?30:(sin(w.age*8)+1)*32):0
    v.scene.fog.density=lighting[this.kind].density
    if(w.thief){
      if(witness||w.phase==='brief'){
        this.theft(w,w.phase==='brief'?0:t)
        if(w.phase==='brief')this.camera(w,t,dt)
      }else this.lineup(w,t)
      if(chase)this.chase(w)
    }else{
      for(const p of c.crowd)updatePose(p,t)
      v.krit.place(w.time,1.12,5.84,-2.86,w.phase==='sent'?'reach':'idle')
      if(!chase)v.mochi.place(w.time,0,5.54,PI,w.scent?'sniff':'listen')
      this.camera(w,t,dt)
      if(chase){
        this.chase(w)
        if(!this.reduced&&w.age>.46)v.krit.hide()
      }
      this.people(w,t,chase&&!this.reduced&&w.age>.46)
      this.targets=c.crowd.map(p=>this.label(p))
    }
    v.render(!w.thief&&!chase)
  }
}
