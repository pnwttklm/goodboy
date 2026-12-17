import { T,V,box,post,flat,sign,pavement,bake,node,add,PI,sin,cos,random,glow,canvasMap,shadow,ball } from '../stage.js'
import { master } from '../route/master.js'
import { nightStreet } from '../route/chinatown.js'
import { airport } from '../sets.js'
import { plant } from '../route/props.js'
import { vehicle } from '../vehicles.js'
import { wet,light,atmosphere,pool } from '../route/air.js'
import { backgroundCrowd,crowdArt } from '../search/crowd.js'

export const lighting=[
  {fog:0xb7cfe0,sky:0xd9efff,ground:0xaaa69d,ambient:1.7,key:0xffe8cb,strength:2.28,sunPos:[-9,17,-9], density:.0095},
  {...light.siam, fog:0xeacaac, sky:0xfffaf0, ambient:1.68, strength:2.64,key:0xffdeac, sunPos:[-13,14,-11]},
  {...light.yaowarat,density:.023, ambient:1.62, strength:2.31},
]

// The departures hall keeps the supplied master and its aircraft, flight
// boards and seating. A separate queue leaves the centre free for play.
function terminal(scene) {
  const hall=airport(scene)
  hall.userData.roof.visible=false
  const stat=node(scene)
  const sheen=wet(scene,32,35,0,.18)
  const blue=0x143557, white=flat(0xfffaf0)
  for(let side of [-1,1]){
    for(let i=0;i<4;i++){
      const x=(3.02+i*2)*side
      box(stat,blue,x,.51,-12.6,1.88,1,1.05)
      box(stat,0xdfe3e2,x,1.036,-12.6,1.92,.113,1.17)
      box(stat,0x3a5360,x,1.24,-12.77,.65,.37,.17)
      box(stat,white,x,1.06,-12.03,1.86,.055,.027)
      box(stat,blue,x,2.36,-12.82,1.89,.81,.1)
      sign(stat,'C '+(11+i+(side>0?4:0))+'    BKK', '#12447a','#edfcfe',x,2.34,-12.75,1.75,.43)
      post(stat,0x354048,x,1.52,-12.85,.039,1.02)
    }
    for(let i=0;i<5;i++) {
      const x=side*(2.02+i*1.98)
      for(let j=0;j<3;j++){
        post(stat,0x58687c,x,.46,-11.55+j*1.84,.033,.9)
        post(stat,0x1f2932,x,.054,-11.55+j*1.84,.17,.063)
        if(j<2)box(stat,0x264ca1,x,.81,-10.62+j*1.84,.021,.082,1.83)
      }
    }
    for(const z of [-5.2,3.3]) {
      const x=side*13.95
      post(stat,0xe5e3d7,x,.42,z,.75,.84)
      post(stat,0x54371f,x,.86,z,.66,.071)
      plant(stat,x,.9,z,.73,side+31,true)
    }
    pool(scene,0xffeac6,side*4,.022,-1,7,14,.135)
  }
  // Repeating pools of light cast by the glazed roof.
  const map=canvasMap(512,512,(g,w,h)=>{
    const fill=g.createLinearGradient(0,0,0,h)
    fill.addColorStop(0,'#fff7d800');fill.addColorStop(.5,'#fff7d8a0');fill.addColorStop(1,'#fff7d800')
    g.fillStyle=fill
    for(let j=-4;j<=10;j++) g.fillRect(61*j,0,53,h)
  })
  const wash=add(scene,new T.Mesh(new T.PlaneGeometry(30,31),new T.MeshBasicMaterial({
    map,transparent:true,opacity:.2,depthWrite:false,blending:T.AdditiveBlending
  })),0,.024,1)
  wash.rotation.set(-PI/2,0,.47)
  bake(stat)
  return ()=>sheen()
}

function plaza(view) {
  const {scene}=view,raw=master(scene,'siam')
  const sky=atmosphere(view,'siam')
  const g=node(scene)
  // Join the station apron to the original mall district.
  const floor=pavement(scene,27.8,23.5,-3.8,'#bdb5a7',1.04,'#7d867f')
  floor.position.y=.008
  raw.position.y=-.08
  const lane=pavement(scene,62,9,12.43,'#46515e',.9,'#333d48','road')
  lane.position.y=.004
  const brass=0xebb947
  for(const x of [-10.66,10.66]) {
    for(const k of [-1,1])box(g,0x817c6a,x+k*.18,.019,-2.8,.049,.015,21)
    box(g,brass,x,.019,-2.8,.264,.014,21)
  }
  const tile=canvasMap(1024,1024,(c,w,h)=>{
    c.translate(512,512)
    for(let i=0;i<32;i++){
      c.rotate(PI/16);c.fillStyle=i%2?'#948879':'#a29889'
      c.beginPath();c.moveTo(0,0);c.lineTo(-52,454);c.lineTo(52,454);c.fill()
    }
    for(let i=0;i<4;i++){
      c.strokeStyle=i%2?'#c0b294':'#817969';c.lineWidth=i===2?22:5
      c.beginPath();c.arc(0,0,[470,456,423,298][i],0,PI*2);c.stroke()
    }
    c.fillStyle='#ded2b3';c.textAlign='center';c.font='104px Head'
    c.fillText('S I A M',0,33)
  })
  const emblem=add(scene,new T.Mesh(new T.PlaneGeometry(8.6,8.6),new T.MeshStandardMaterial({
    map:tile, transparent:true,opacity:.86,depthWrite:false})),0,.026,-.38)
  emblem.rotation.x=-PI/2
  emblem.receiveShadow=true
  for(let z of [8.01,8.19])box(g,brass,0,.031,z,26,.037,.09)
  for(let j=-12;j<=12;j++)box(g,j%2?0xe9e0c1:0xc03523,j*1.08,.091,7.95,1.08,.17,.26)
  for(let i=-3;i<=3;i++) box(g,0xefebd8,i*.738,.018,11.81,.427,.022,6.12)
  for(let j=-5;j<=5;j++)if(j!==0)box(g,0xeac782,j*4.6,.019,12.22,2.54,.021,.083)
  for(const s of [-1,1]){
    for(const z of [-9.14,-2,5.64]){
      const x=s*12.47
      post(g,0xc5b497,x,.372,z,1.04,.754)
      post(g,0x75553d,x,.759,z,.98,.065)
      plant(g,x,.71,z,1.24,z*500,true)
      for(let j=0;j<9;j++)ball(g,j%2?0x528344:0x275739,x+.77*sin(j*4.2),.84,z+.77*cos(j*4.2),.267,.253,.343)
    }
    for(let j=0;j<7;j++){
      let x=s*(3.9+j*1.22)
      post(g,0x323841,x,.43,7.44,.076,.883)
      post(g,0xf6b642,x,.69,7.44,.078,.1)
    }
    const a=vehicle(scene,s===1?'taxi':'tuktuk')
    a.position.set(8.76*s,.03,9.76)
    a.rotation.y=PI/2
    shadow(scene,a.position.x,.046,a.position.z,6,2.34,.75)
    // Glazed station frontage and directional signs.
    for(let j=0;j<5;j++){
      const x=s*(3.99+j*2.35)
      box(g,0x3b5256,x,2.14,-13.1,2.34,4.28,.28)
      box(g,0x809591,x,2.23,-12.93,2.2,3.87,.06)
      box(g,0xc1cac2,x,2.99,-12.86,2.27,.071,.083)
      box(g,0x2f4353,x,1.56,-12.85,.061,3.15,.09)
      box(g,0xd9d7be,x,1.48,-12.8,2.21,.092,.042)
    }
    box(g,0x27394a,7.36*s,4.5,-12.82,9.5,1.57,1.17)
    sign(g,s===1?'ทางออก   EXIT  2   ↗':'สยาม    SIAM STATION',s===1?'#164c52':'#23334d','#fff6df',7.36*s,4.49,-12.21,8.24,.91)
  }
  for(let j=0;j<5;j++)box(g,0x979989,0,j*.176,-11.6-j*.46,5.84,.34,.49)
  box(g,0x445560,0,5.54,-13.6,30,.49,6)
  box(g,flat(0xffdf97),0,5.41,-10.56,30,.14,.04)
  sign(g,'SIAM   •   ปทุมวัน','#793f31','#fff1cc',0,4.43,-12.11,5.02,1.02)
  const car=vehicle(scene,'taxi')
  car.rotation.y=-PI/2
  bake(g)
  return t=>{
    sky(t,{x:0,z:-3},0)
    car.position.set(23-((t*6+18)%47),.008,13.82)
  }
}

function chinatown(view){
  const {scene}=view
  nightStreet(scene,true)
  const sky=atmosphere(view,'yaowarat')
  const sheen=wet(scene,17,72,0,.4)
  const tuk=vehicle(scene,'tuktuk')
  tuk.position.set(-4.66,.035,-6.65)
  tuk.rotation.y=.55
  const taxi=vehicle(scene,'taxi')
  taxi.position.set(4.85,.055,-10.44)
  taxi.rotation.y=-.26
  for(const [x,z] of [[-5.09,-5.47],[-3.94,-6.11],[4.96,-8.8],[3.6,-9.1]]){
    glow(scene,0xffdfaf,x,.54,z,1.36,1.36,.68)
    pool(scene,0xffbd73,x,.047,z+1,2.9,5,.38)
  }
  const rim=add(scene,new T.PointLight(0xf4795b,17,8,1.62),-1,2.8,-1.43)
  add(scene,new T.PointLight(0x80edff,12,7,1.4),2.3,2.65,2.1)
  return t=>{
    rim.intensity=17+.5*sin(17*t)
    sheen()
    sky(t,{x:0,z:0},0)
  }
}

export function city(view,kind){
  const {scene,sun}=view
  const tick=kind===0?terminal(scene):kind===1?plaza(view):chinatown(view)
  sun.shadow.mapSize.set(1536,1536)
  Object.assign(sun.shadow.camera,{left:-17,right:17,bottom:-17,top:17})
  sun.shadow.camera.updateProjectionMatrix()
  // Dense, non-intersecting queues and passers-by beyond the working area.
  const terminalView=kind===0, square=kind===1
  const r=random(473+kind)
  const back=crowdArt(scene,7800,true)
  const guests=backgroundCrowd(terminalView?148:square?76:24)
  const shirts=[0x294866,0x6f3457,0x3d7c75,0xd8a05a,0x9a616c,0xdbddd1,0x212d3f,0x717673,0x663733,0x68a8bd]
  for(const [i,p] of guests.entries()){
    p.shirt=r.pick(shirts)
    p.hat=r.int(11)
    p.pack=r.chance(.32)
    const side=i%2?1:-1, k=Math.floor(i/2)
    p.speed=0
    if(terminalView){
      if(k<32){
        p.x=side*(2.64+(k%8)*.974)+r(-.135,.135)
        p.z=-11.7+Math.floor(k/8)*1.074+r(-.13,.13)
        p.a=PI+r(-.34,.34)
      }else if(k<55) {
        p.x=side*(10.96+r(-.25,.25))
        p.z=-11+(k-32)*1.022
        p.a=r(-.5,.5)+PI*(i%3===0?1:0)
      }else{
        p.x=side*((k-55)*.61+.51)
        p.z=8.35+r(-.31,.39)
        p.a=r(-.6,.6)+PI*(i%4<2?1:0)
      }
    }else if(square){
      p.x=side*((k%11)*1.05+.58)+r(-.27,.24)
      p.z=-10.72+Math.floor(k/11)*.97+r(-.25,.23)
      p.a=r(0,2*PI)
    }else{
      p.x=side*(6.31+r(-.28,1.45))
      p.z=-11+k*1.28
      p.a=-side*1.42+r(-1,1)
    }
    p.cx=p.x
    p.cz=p.z
    p.bagColor=0x374556
  }
  let prev=-1
  return t=>{
    tick(t)
    // Idle animation is deliberately cheaper for the distant queues.
    if(Math.abs(t-prev)<.119)return
    prev=t
    back.start()
    for(const p of guests){
      p.z=p.cz+.091*sin(p.phase+t)
      p.x=p.cx+.054*cos(p.phase+t*.51)
      back.person(p,t,{bag:terminalView&&p.id%4===1})
    }
    back.finish()
  }
}
