import { T,V,node,box,actor,ball,post,glow,bake,flat,beam,add,PI,cos,sin } from '../stage.js'

const ink=0x161a24, cream=0xfff3cf, brass=0xf1aa3a, coral=0xe43c29
function finish(group) {
  bake(group)
  group.traverse(o=>{if(o.isMesh)o.castShadow=true})
  return group
}
export function carryOn(scene,colour) {
  const g=node(scene)
  box(g,colour,0,.392,0,.485,.622,.334)
  box(g,colour,0,.385,0,.459,.657,.325)
  box(g,ink,0,.39,.036,.491,.624,.019)
  for(const s of [-1,1]) {
    box(g,0x495361,.118*s,.84,0,.026,.29,.026)
    for(const side of [-1,1]){
      ball(g,ink,s*.162,.068,side*.114,.039,.063,.057)
      for(let i=-2;i<=2;i++)box(g,colour,i*.077,.388,side*.168,.033,.495,.025)
      for(const y of [.113,.666]) box(g,ink,s*.195,y,side*.148,.077,.063,.059)
    }
    box(g,cream,.073,.613,.189*s,.11,.14,.017)
    box(g,0x293141,.073,.594,.2*s,.078,.021,.008)
  }
  box(g,ink,0,.972,0,.281,.043,.053)
  return finish(g)
}
export function star(scene,colour=0xffd51d) {
  const g=node(scene),shape = new T.Shape()
  for(let i=0;i<10;i++) {
    const a=i*PI/5,r=i%2?.238:.447
    shape[i?'lineTo':'moveTo'](sin(a)*r,cos(a)*r)
  }
  shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth:.094,steps:1,bevelThickness:.12,bevelSize:.04,bevelSegments:4})
  const object=add(g,new T.Mesh(geo,new T.MeshStandardMaterial({color:colour,emissive:colour,emissiveIntensity:.56,roughness:.29})),0,0,-.05)
  const twinkle=ball(g,flat(0xfffce2),-.095,.115,.16,.066,.029,.021)
  twinkle.rotation.z=.42
  post(g,brass,0,-.318,0,.036,.14)
  glow(g,colour,0,0,.09,1.7,1.7,.35)
  const thread=post(scene,0x745037,0,0,0,.014,1)
  const a=new V(),b=new V(),up=new V(0,1,0)
  return (kid,t,dir) => {
    object.rotation.y=.23*sin(t*2.8)
    a.set(kid.x-.084*dir,kid.size*.86,kid.z+.144)
    b.set(kid.x-.48*dir+.107*sin(t*1.83),2.18+.076*cos(3.4*t),kid.z+.19)
    g.scale.setScalar(.83)
    g.position.copy(b);g.rotation.z=.09*cos(t*2)
    b.y-=.26
    thread.position.lerpVectors(a,b,.5)
    thread.scale.y=b.distanceTo(a)
    thread.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
  }
}

// Accessories are parented to the same animated joints in the street and
// in the lineup. A replay can never substitute a different silhouette.
export function suspect(scene,p) {
  const a=actor(scene,'thief',p)
  const cap=node(a.head)
  if(p.hat) {
    ball(cap,0xae452b,0,.207,0,.115,.107,.124)
    post(cap,0xb8462a,0,.181,.004,.126,.068)
    for(let i=0;i<30;i++) {
      const u=i*PI/15
      post(cap,0xc2512a,sin(u)*.122,.183,cos(u)*.122+.004,.006,.06)
    }
    box(cap,cream,0,.18,.134,.051,.029,.009)
  } else {
    ball(cap,0xc6502b,0,.189,.001,.111,.089,.126)
    ball(cap,0xe85427,0,.161,.112,.117,.012,.114,-.047)
    ball(cap,0x902c19,0,.277,0,.016,.01,.014)
    box(cap,cream,0,.207,.125,.043,.025,.009)
  }
  if(p.glasses) {
    for(let s of [-1,1]){
      ball(cap,ink,s*.047,.098,.111,.045,.036,.013)
      ball(cap,0x68a4ae,s*.05,.112,.121,.026,.003,.003,.08)
      box(cap,ink,s*.087,.103,.058,.011,.011,.115)
    }
    box(cap,ink,0,.102,.11,.049,.012,.021)
  }
  finish(cap)
  const jacket=node(a.torso)
  for(const s of [-1,1]){
    box(jacket,0x19222b,s*.115,.094,.133,.092,.021,.021).rotation.z=s*.29
    const arm=node(a.arms[s===1?1:0].arm)
    for(const y of [-.12,-.16]) post(arm,0xd8d7ba,0,y,0,.092,.022)
    finish(arm)
  }
  if(p.strap) {
    box(jacket,brass,0,.253,.168,.073,.618,.051).rotation.z=-.53
    box(jacket,0x54351e,0,.25,.196,.052,.6,.016).rotation.z=-.53
    box(jacket,0x633722,-.142,.071,.178,.238,.167,.087)
    box(jacket,0x9c5828,-.142,.108,.229,.25,.091,.031)
    box(jacket,brass,-.142,.075,.251,.036,.04,.01)
  }else{
    box(jacket,cream,0,.25,.163,.036,.532,.016)
    box(jacket,brass,0,.42,.181,.04,.063,.022)
  }
  finish(jacket)
  return a
}

export function keepsake(scene,item) {
  const g=node(scene)
  if(item==='camera'){
    box(g,0xa99c84,0,0,0,.31,.203,.142)
    box(g,ink,0,-.009,0,.32,.147,.155)
    box(g,coral,0,.104,0,.313,.025,.141)
    box(g,ink,.032,.123,0,.125,.055,.118)
    box(g,cream,.032,.122,.06,.081,.033,.018)
    post(g,brass,-.099,.122,0,.025,.032)
    for (const [z,r,c] of [[.106,.086,0x212735],[.16,.077,0xd7d7c6],[.173,.066,0x131a22],[.18,.047,0x183550]])
      post(g,c,0,0,z,r,z===.106?.093:.016).rotation.x=PI/2
    ball(g,flat(0x91e3f2),-.023,.022,.192,.014,.012,.01)
  }else if(item==='satchel'){
    box(g,0x81301d,0,-.025,0,.381,.256,.112)
    box(g,0xc96031,0,.045,.058,.395,.134,.049)
    box(g,brass,0,-.011,.087,.076,.056,.02)
    for(const d of [-1,1])beam(g,ink,new V(d*.151,.072,0),new V(d*.046,.218,0),.019)
    box(g,ink,0,.218,0,.098,.035,.03)
  }else{
    box(g,coral,0,0,0,.143,.258,.043)
    box(g,0x192936,0,0,.022,.126,.241,.012)
    box(g,flat(0x95deef),0,0,.03,.116,.206,.006)
    for(let j=-1;j<=1;j++)box(g,flat(0xf4fdff),0,.032*j,.035,.078,.019,.003)
  }
  g.scale.setScalar(1.14)
  return finish(g)
}
