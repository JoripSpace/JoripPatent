// 실제 우산처럼 접히고 펴지는 3D 우산. 살 길이는 그대로 두고 각도만 바꿔, 받침살이 이음쇠를 밀고 당기는 위치까지 계산한다.
import * as THREE from 'three'

const RIBS=8,LENGTH=2.05,STEPS=16,ACROSS=8,JOINT=.5,STRETCHER=1.06
const HOT=0xea580c,NAVY=0x1e293b,PAPER=0xf8fafc
export const FIXED_STOP=-2.42
const lerp=(a,b,t)=>a+(b-a)*t
const UP=new THREE.Vector3(0,1,0)

// 꼭대기에서 끝까지 살의 옆모습. open 0은 접힘, 1은 펴짐.
export function profile(open){
 const x=[.03],y=[0],step=LENGTH/STEPS
 for(let i=0;i<STEPS;i++){
  const s=(i+.5)/STEPS,angle=lerp(1.5,.08+1.12*s**1.25,open)
  x.push(x[i]+Math.cos(angle)*step)
  y.push(y[i]-Math.sin(angle)*step)
 }
 return {x,y}
}
function sample({x,y},s){
 const at=Math.min(STEPS-.001,Math.max(0,s*STEPS)),i=Math.floor(at),t=at-i
 return [lerp(x[i],x[i+1],t),lerp(y[i],y[i+1],t)]
}

const PATTERN=`
vec3 cloth(vec2 p,float id){
 vec3 hot=vec3(.823,.098,.004),paper=vec3(.93,.94,.95),navy=vec3(.012,.022,.06),sun=vec3(1.,.42,.03);
 if(id<.5)return hot;
 if(id<1.5)return mix(hot,paper,step(.5,fract(p.y*4.)));
 if(id<2.5){vec2 g=vec2(p.x*32.,p.y*9.);g.x+=.5*mod(floor(g.y),2.);vec2 q=fract(g)-.5;q.x*=max(.25,p.y);return mix(navy,paper,1.-smoothstep(.16,.19,length(q)));}
 return mod(floor(p.x*8.),2.)<.5?sun:navy;
}`
function clothMaterial(uniforms){
 const material=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.72,clearcoat:.3,clearcoatRoughness:.22,side:THREE.DoubleSide,transparent:true,envMapIntensity:.55})
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 spot;varying vec2 vSpot;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSpot=spot;')
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vSpot;uniform float uFrom,uTo,uWipe;'+PATTERN)
   .replace('#include <color_fragment>','diffuseColor.rgb*=mix(cloth(vSpot,uFrom),cloth(vSpot,uTo),step(vSpot.y,uWipe*1.02));')
 }
 return material
}

function tagTexture(name){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=704
 const c=canvas.getContext('2d')
 c.beginPath();c.moveTo(8,8);c.lineTo(504,8);c.lineTo(504,696);c.lineTo(256,560);c.lineTo(8,696);c.closePath()
 c.fillStyle='#f8fafc';c.fill()
 c.lineWidth=10;c.strokeStyle='#ea580c';c.stroke()
 c.beginPath();c.arc(256,74,22,0,7);c.fillStyle='#0f172a';c.fill()
 c.fillStyle='#0f172a';c.textAlign='center';c.textBaseline='middle'
 let px=210;do{px-=6;c.font=`700 ${px}px "IBM Plex Sans KR",sans-serif`}while(c.measureText(name).width>400)
 c.fillText(name,256,320)
 const texture=new THREE.CanvasTexture(canvas)
 texture.colorSpace=THREE.SRGBColorSpace
 texture.anisotropy=8
 return texture
}

export function createUmbrella(name){
 const root=new THREE.Group()
 const pattern={uFrom:{value:0},uTo:{value:0},uWipe:{value:1}}
 const cloth=clothMaterial(pattern)
 const steel=new THREE.MeshStandardMaterial({color:0xcbd5e1,metalness:1,roughness:.24})
 const dark=new THREE.MeshStandardMaterial({color:NAVY,metalness:.35,roughness:.42})
 const rubber=new THREE.MeshPhysicalMaterial({color:0x111a2e,roughness:.62,clearcoat:.4,clearcoatRoughness:.35})
 const hot=new THREE.MeshStandardMaterial({color:HOT,roughness:.38,metalness:.1})
 const ink=new THREE.LineBasicMaterial({color:PAPER,transparent:true,opacity:0,depthWrite:false})

 const solid=(geometry,material,edge=28)=>{
  const mesh=new THREE.Mesh(geometry,material)
  if(edge)mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry,edge),ink))
  root.add(mesh)
  return mesh
 }
 // 천 여덟 폭
 const panels=Array.from({length:RIBS},(_,k)=>{
  const count=(STEPS+1)*(ACROSS+1),geometry=new THREE.BufferGeometry(),spot=new Float32Array(count*2),index=[]
  geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage))
  for(let i=0;i<=STEPS;i++)for(let j=0;j<=ACROSS;j++){
   const at=i*(ACROSS+1)+j
   spot[at*2]=(k+j/ACROSS)/RIBS;spot[at*2+1]=i/STEPS
   if(i<STEPS&&j<ACROSS)index.push(at,at+ACROSS+1,at+1,at+1,at+ACROSS+1,at+ACROSS+2)
  }
  geometry.setAttribute('spot',new THREE.BufferAttribute(spot,2))
  geometry.setIndex(index)
  const mesh=new THREE.Mesh(geometry,cloth)
  mesh.frustumCulled=false
  // 도면 선: 천의 바깥 테두리와 가로선 두 줄
  const lines=[]
  const at=(i,j)=>i*(ACROSS+1)+j
  for(let i=0;i<STEPS;i++)lines.push(at(i,0),at(i+1,0),at(i,ACROSS),at(i+1,ACROSS))
  for(const i of [6,11,STEPS])for(let j=0;j<ACROSS;j++)lines.push(at(i,j),at(i,j+1))
  const outline=new THREE.BufferGeometry()
  outline.setAttribute('position',geometry.attributes.position)
  outline.setIndex(lines)
  const line=new THREE.LineSegments(outline,ink)
  line.frustumCulled=false
  mesh.add(line)
  root.add(mesh)
  return mesh
 })
 // 살·받침살·관절
 const rod=new THREE.CylinderGeometry(1,1,1,7)
 const bars=new THREE.InstancedMesh(rod,steel,RIBS*(STEPS+1))
 const knobs=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,10),steel,RIBS*2)
 bars.frustumCulled=knobs.frustumCulled=false
 root.add(bars,knobs)

 const finial=solid(new THREE.LatheGeometry([[0,.46],[.022,.44],[.036,.2],[.05,.08],[.05,.05],[.11,.03],[.12,0],[0,0]].map(p=>new THREE.Vector2(...p)),24),steel)
 const notch=solid(new THREE.CylinderGeometry(.075,.06,.13,24),dark)
 const shaftTop=solid(new THREE.CylinderGeometry(.034,.034,1.5,20),steel)
 const shaftLow=solid(new THREE.CylinderGeometry(.044,.044,1.3,20),steel)
 const runner=solid(new THREE.LatheGeometry([[.05,.2],[.12,.2],[.13,.16],[.13,.1],[.085,.06],[.085,-.2],[.105,-.22],[.105,-.27],[.05,-.27]].map(p=>new THREE.Vector2(...p)),28),dark)
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.128,.016,10,36),hot)
 ring.rotation.x=Math.PI/2;ring.position.y=.13
 runner.add(ring)
 class Helix extends THREE.Curve{getPoint(t,out=new THREE.Vector3()){const a=t*Math.PI*2*11;return out.set(Math.cos(a)*.078,-t,Math.sin(a)*.078)}}
 const spring=new THREE.Mesh(new THREE.TubeGeometry(new Helix(),330,.0125,6),new THREE.MeshStandardMaterial({color:0xfdba74,metalness:.9,roughness:.28}))
 root.add(spring)
 const collar=solid(new THREE.CylinderGeometry(.088,.1,.3,28),dark)
 const button=solid(new THREE.CylinderGeometry(.045,.045,.06,24),hot)
 button.rotation.x=Math.PI/2

 class Hook extends THREE.Curve{getPoint(t,out=new THREE.Vector3()){
  const line=.5,r=.31,arc=Math.PI*r,tail=.14,d=t*(line+arc+tail)
  if(d<line)return out.set(0,-d,0)
  if(d<line+arc){const a=(d-line)/r;return out.set(-r+Math.cos(a)*r,-line-Math.sin(a)*r,0)}
  return out.set(-2*r,-line+(d-line-arc),0)}}
 const core=new THREE.Mesh(new THREE.TubeGeometry(new Hook(),90,.03,10),steel)
 const grip=new THREE.Group()
 grip.add(new THREE.Mesh(new THREE.TubeGeometry(new Hook(),90,.092,20),rubber))
 const hook=new Hook(),end=new THREE.Mesh(new THREE.SphereGeometry(.092,20,14),rubber)
 end.position.copy(hook.getPoint(1));grip.add(end)
 for(let i=0;i<7;i++){
  const groove=new THREE.Mesh(new THREE.TorusGeometry(.094,.0085,8,30),i%6?rubber:hot)
  groove.rotation.x=Math.PI/2;groove.position.y=-.07-i*.058;grip.add(groove)
 }
 // 손잡이 도면 선
 const side=[-.092,.092].map(shift=>new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:60},(_,i)=>{
  const t=i/59,p=hook.getPoint(t),q=hook.getTangent(t);return new THREE.Vector3(p.x-q.y*shift,p.y+q.x*shift,.0)})),ink))
 grip.add(...side)
 root.add(core,grip)

 // 상표 꼬리표
 const tag=new THREE.Group(),paper=tagTexture(name)
 const face=new THREE.MeshStandardMaterial({map:paper,alphaTest:.5,roughness:.75})
 const flat=new THREE.PlaneGeometry(.4,.55)
 const front=new THREE.Mesh(flat,face),back=new THREE.Mesh(flat,face)
 front.position.set(0,-.4,.003);back.position.set(0,-.4,-.003);back.rotation.y=Math.PI
 const cord=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.2,6),hot);cord.position.y=-.08
 tag.add(front,back,cord)
 root.add(tag)

 const m=new THREE.Matrix4(),q=new THREE.Quaternion(),a=new THREE.Vector3(),b=new THREE.Vector3(),mid=new THREE.Vector3(),dir=new THREE.Vector3(),scale=new THREE.Vector3()
 const bar=(i,from,to,r)=>{
  dir.subVectors(to,from);const size=dir.length()
  q.setFromUnitVectors(UP,dir.divideScalar(size||1))
  bars.setMatrixAt(i,m.compose(mid.addVectors(from,to).multiplyScalar(.5),q,scale.set(r,size,r)))
 }
 const knob=(i,p,r)=>knobs.setMatrixAt(i,m.compose(p,q.identity(),scale.setScalar(r)))
 const anchors=[0,1,2,3].map(()=>new THREE.Vector3()),tips=Array.from({length:RIBS},()=>new THREE.Vector3())

 function pose({open,burst,split,glass,line,press},time){
  const shape=profile(open),fold=Math.max(0,1-open),e=burst
  const [jx,jy]=sample(shape,JOINT)
  const slide=jy-Math.sqrt(Math.max(.01,STRETCHER**2-(jx-.1)**2))
  panels.forEach((mesh,k)=>{
   const from=k/RIBS*Math.PI*2,to=(k+1)/RIBS*Math.PI*2,center=(from+to)/2,p=mesh.geometry.attributes.position.array
   for(let i=0;i<=STEPS;i++)for(let j=0;j<=ACROSS;j++){
    const s=i/STEPS,v=j/ACROSS,belly=Math.sin(Math.PI*v),[x,y]=sample(shape,s*(1-.085*belly*s))
    const push=fold*.2*s*belly,turn=center+.9*fold,wave=Math.sin(time*2.6+k*1.7+v*3)*.012*s*s*belly
    const at=(i*(ACROSS+1)+j)*3
    p[at]=x*lerp(Math.cos(from),Math.cos(to),v)+Math.cos(turn)*push
    p[at+1]=y-open*.05*belly*s+wave+.018
    p[at+2]=x*lerp(Math.sin(from),Math.sin(to),v)+Math.sin(turn)*push
   }
   mesh.geometry.attributes.position.needsUpdate=true
   mesh.geometry.computeVertexNormals()
   const far=1.15*e,sway=Math.sin(time*.9+k*2.1)*.05*e
   mesh.position.set(Math.cos(center)*far,1.05*e+sway,Math.sin(center)*far)
  })
  let n=0
  for(let k=0;k<RIBS;k++){
   const angle=k/RIBS*Math.PI*2,c=Math.cos(angle),s=Math.sin(angle),out=.5*e,lift=.28*e
   const point=(v,i)=>v.set(c*(shape.x[i]+out),shape.y[i]+lift-.004,s*(shape.x[i]+out))
   for(let i=0;i<STEPS;i++)bar(n++,point(a,i),point(b,i+1),.0125)
   tips[k].copy(b)
   knob(k,b,.026)
   const low=.42*e
   a.set(c*(.1+low),slide+.14-.2*e,s*(.1+low));b.set(c*(jx+low),jy-.2*e,s*(jx+low))
   bar(n++,a,b,.0155)
   knob(RIBS+k,b,.028)
  }
  bars.instanceMatrix.needsUpdate=knobs.instanceMatrix.needsUpdate=true
  finial.position.y=.03+2*e
  notch.position.y=-.05+.75*e
  shaftTop.position.y=-.75+.1*e
  shaftLow.position.y=-2.1-.55*e
  runner.position.y=slide-.02-.35*e
  spring.position.y=runner.position.y-.28-.12*e
  spring.scale.y=Math.max(.16,slide-.3-FIXED_STOP)*(1-.35*e)
  const drop=-1.0*e
  collar.position.y=-2.72+drop+.28*split
  button.position.set(0,-2.7+drop+.28*split,.1-.028*press+.5*e+.34*split)
  core.position.y=-2.84+drop-.18*e
  grip.position.set(-.0,-2.84+drop-.5*e-.42*split,0)
  tag.position.copy(tips[2]).add(a.set(0,.0,.9*e))
  tag.rotation.set(Math.sin(time*1.3)*.07,0,Math.sin(time*1.7)*.09)
  cloth.opacity=glass;cloth.depthWrite=glass>.85
  ink.opacity=line;ink.visible=line>.01
  anchors[0].set(Math.cos(Math.PI*.875)*(1.15+1.15*e),-.3+1.05*e,Math.sin(Math.PI*.875)*(1.15+1.15*e))
  anchors[1].copy(runner.position)
  anchors[2].copy(grip.position).add(a.set(-.31,-.8,0))
  anchors[3].copy(tag.position).add(a.set(0,-.42,0))
 }
 return {root,pose,pattern,anchors,tips,panels}
}
