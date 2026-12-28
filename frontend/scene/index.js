// 특허사무소 메인 화면: 스크롤로 우산을 분해하고, 끌어서 돌린다. 문구와 비용은 app.js가 게시판 글로 채운다.
import * as THREE from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {createUmbrella,profile} from './umbrella.js'
import {createRain} from './rain.js'

const MAX_PIXELS=1.7e6
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const SEGMENT=.9 // 장면 하나를 넘기는 스크롤 거리(화면 높이 기준)
const KEYS=['open','burst','split','glass','line','yaw','tilt','dist','look','tag','rain','side','grid']
// 처음, 분해, 10 겉모양, 20 펴지는 구조, 30 손잡이, 40 이름
const STOPS=[
 {open:1,burst:0,split:0,glass:1,line:0,yaw:.35,tilt:.1,dist:10.8,look:-1.5,tag:0,rain:1,side:1,grid:0},
 {open:1,burst:1,split:0,glass:.94,line:.75,yaw:.5,tilt:.2,dist:16.6,look:-1.35,tag:0,rain:.012,side:.8,grid:1},
 {open:1,burst:0,split:0,glass:1,line:0,yaw:.1,tilt:.82,dist:8.2,look:-.55,tag:0,rain:.7,side:1,grid:0},
 {open:1,burst:0,split:0,glass:.07,line:.8,yaw:.2,tilt:.02,dist:10,look:-1.6,tag:0,rain:.012,side:1,grid:1},
 {open:1,burst:0,split:1,glass:1,line:.35,yaw:.42,tilt:.12,dist:4.9,look:-3.3,tag:0,rain:.25,side:1,grid:.6},
 {open:1,burst:0,split:0,glass:1,line:0,yaw:.22,tilt:.03,dist:3.3,look:-1.4,tag:1,rain:.6,side:1,grid:0}]
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),smooth=t=>t*t*(3-2*t)

async function start(){
 const hero=$('#hero'),stage=$('#stage'),canvas=$('#scene'),pause=$('#pause')
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
 renderer.toneMapping=THREE.NeutralToneMapping
 renderer.toneMappingExposure=1.0
 const name=hero.dataset.mark||'조립'
 await Promise.race([document.fonts.load('700 100px "IBM Plex Sans KR"',name),new Promise(done=>setTimeout(done,1500))]).catch(()=>{})

 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.1,60)
 const mist=new THREE.PMREMGenerator(renderer)
 scene.environment=mist.fromScene(new RoomEnvironment(),.04).texture
 scene.environmentIntensity=.42
 mist.dispose()
 const light=(color,power,x,y,z)=>{const l=new THREE.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)}
 light(0xfff1e0,1.7,-4,6,5)
 light(0x7db4ff,3.4,5,2,-6)
 light(0xff8a4c,.9,-3,-4,2)
 const umbrella=createUmbrella(name),swing=new THREE.Group()
 swing.add(umbrella.root);scene.add(swing)
 const phone=innerWidth<821,wet=createRain(phone?1000:2400)
 scene.add(wet.rain,wet.fling);swing.add(wet.splash)

 let size={w:1,h:1},detail=1,ratio=1,seen=true,last=0,clock=0,born=0,stop=-1,halted=false
 let state={...STOPS[0]},turn=0,spin=.12,nod=0,nodGoal=0,drag=null,frames=[],drip=0,wipe=0
 const target=new THREE.Vector3(),spot=new THREE.Vector3(),tagAt=new THREE.Vector3()
 const marks=$$('#marks button'),leads=$$('#marks path')
 const LABELS=[[-.2,-.13],[-.17,.0],[.13,.06],[.15,-.1]]

 function measure(){
  size={w:stage.clientWidth,h:stage.clientHeight}
  // 큰 화면에서도 그리는 점의 수를 묶어 내장그래픽에서 끊기지 않게 한다.
  ratio=Math.min(devicePixelRatio,2,Math.sqrt(MAX_PIXELS/(size.w*size.h)))*detail
  renderer.setPixelRatio(ratio)
  renderer.setSize(size.w,size.h,false)
  camera.aspect=size.w/size.h
  wet.uniforms.uScale.value=size.h*ratio*1.87
 }
 const progress=()=>clamp((scrollY-hero.offsetTop)/(innerHeight*SEGMENT),0,STOPS.length-1)
 function aim(){
  const p=progress(),i=Math.min(STOPS.length-2,Math.floor(p)),k=smooth(clamp((p-i-.16)/.68,0,1))
  const goal=Object.fromEntries(KEYS.map(key=>[key,lerp(STOPS[i][key],STOPS[i+1][key],k)]))
  return {goal,at:k>.5?i+1:i}
 }
 function arrive(at){
  if(at===stop)return
  stop=at
  hero.dataset.stop=at
  const rail=$('#rail'),tabs=[...rail.children]
  tabs.forEach((b,i)=>b.setAttribute('aria-current',String(i===at)))
  rail.scrollTo({left:tabs[at].offsetLeft-rail.offsetLeft-40,behavior:'smooth'})
  if(at>1)dispatchEvent(new CustomEvent('right',{detail:at-2}))
 }
 // 무늬를 꼭대기부터 물들이듯 바꾼다.
 function paint(step){
  const {uFrom,uTo,uWipe}=umbrella.pattern
  if(uWipe.value<1){uWipe.value=Math.min(1,uWipe.value+step*1.15);return}
  uFrom.value=uTo.value
  wipe+=step
  const want=stop===2?(wipe>1.5?(uTo.value+1)%4:uTo.value):0
  if(want===uTo.value)return
  uTo.value=want;uWipe.value=0;wipe=0
 }
 function label(){
  const show=stop===1?clamp((state.burst-.6)/.35,0,1):0
  marks.forEach((mark,i)=>{
   mark.style.opacity=show;mark.style.visibility=show?'visible':'hidden';leads[i].style.opacity=show
   if(!show)return
   spot.copy(umbrella.anchors[i]).applyMatrix4(umbrella.root.matrixWorld).project(camera)
   const x=(spot.x+1)/2*size.w,y=(1-spot.y)/2*size.h,unit=Math.min(size.w,size.h*1.1)
   const lx=clamp(x+LABELS[i][0]*unit,58,size.w-66),ly=clamp(y+LABELS[i][1]*unit,96,size.h-110)
   mark.style.transform=`translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px) translate(-50%,-50%)`
   leads[i].setAttribute('d',`M${x.toFixed(1)} ${y.toFixed(1)}Q${((x+lx)/2).toFixed(1)} ${(ly-14).toFixed(1)} ${lx.toFixed(1)} ${ly.toFixed(1)}`)
  })
 }
 function frame(now){
  if(!seen)return
  requestAnimationFrame(frame)
  const step=Math.min(.05,(now-last)/1000||.016);last=now
  tune(step)
  const {goal,at}=aim(),ease=ms=>1-Math.exp(-step*1000/ms)
  arrive(at)
  state=Object.fromEntries(KEYS.map(key=>[key,lerp(state[key],goal[key],ease(130))]))
  clock+=step;born+=step
  // 처음 열 때 우산이 튕기며 펴진다.
  const t=clamp((born-.35)/1.25,0,1),pop=1-Math.exp(-5.4*t)*Math.cos(t*9.5)*(1-t)
  const mech=clamp((state.line-.35)/.45,0,1)*clamp((.5-state.glass)/.4,0,1)
  const cycle=.56+.44*Math.cos(clock*1.25)
  const open=lerp(0,lerp(state.open,cycle,mech),pop),press=Math.max(clamp(1-Math.abs(born-.3)*4,0,1),mech*clamp(Math.sin(clock*1.25)*-1.4,0,1))

  if(!drag){
   const cruise=stop<3?.14:0
   spin+=(cruise-spin)*ease(stop<3?1300:420)
   // 가까이 보는 장면에서는 손을 떼면 정면으로 돌아온다.
   if(stop>=3){const home=Math.round(turn/(Math.PI*2))*Math.PI*2;turn+=(home-turn)*ease(650)}
   nodGoal*=1-ease(1600)
  }
  turn+=spin*step
  nod+=(nodGoal-nod)*ease(120)
  umbrella.root.rotation.y=state.yaw+turn
  wet.splash.rotation.y=0
  swing.rotation.set(nod+Math.sin(clock*.7)*.018*(1-state.tag),0,Math.sin(clock*.9)*.028*(1-state.tag)-.07*(1-state.burst)*(1-mech)*(1-state.tag)*(1-state.split))
  umbrella.pose({open,burst:state.burst,split:state.split,glass:state.glass,line:state.line,press},clock)
  paint(step)
  swing.updateMatrixWorld(true)

  const rate=halted?0:state.rain,u=wet.uniforms
  u.uTime.value+=step*rate
  u.uLength.value=.07+.5*rate
  u.uAlpha.value=.62+.25*(1-rate)
  u.uOpen.value=clamp(open,0,1)*(1-state.burst)
  u.uReach.value=profile(open).x.at(-1)
  u.uWet.value=(1-state.burst)*clamp(state.glass*1.2-.2,0,1)
  shed(step,rate,open)
  wet.flow(step*Math.max(rate,.015))

  const narrow=camera.aspect<.9,fit=narrow?clamp(.92/camera.aspect,1,1.75):1
  tagAt.copy(umbrella.anchors[3]).applyMatrix4(umbrella.root.matrixWorld)
  target.set(0,state.look,0).lerp(tagAt,smooth(clamp(state.tag,0,1)))
  const far=state.dist*(state.tag>.5||state.split>.5?lerp(1,fit,.5):fit)
  camera.position.set(target.x,target.y+Math.sin(state.tilt)*far,target.z+Math.cos(state.tilt)*far)
  camera.lookAt(target)
  // 글이 놓이는 쪽을 비워 둔다. 넓은 화면은 오른쪽, 휴대폰은 위아래로 옮긴다.
  const sx=narrow?0:-.205*state.side*size.w,sy=narrow?(stop<2?-.13:.15)*size.h:0
  shiftY+=(sy-shiftY)*ease(220)
  camera.setViewOffset(size.w,size.h,sx,shiftY,size.w,size.h)
  stage.style.setProperty('--grid',state.grid.toFixed(3))
  renderer.render(scene,camera)
  label()
 }
 let shiftY=innerWidth<innerHeight?-.13*innerHeight:0
 // 빠르게 돌리면 끝에 맺힌 물이 접선 방향으로 튕긴다.
 function shed(step,rate,open){
  if(state.burst>.2||rate<.05||open<.5)return
  const fast=Math.abs(spin)>1.4,amount=fast?Math.min(14,Math.abs(spin)*1.6):0
  drip+=step*(fast?0:9*rate)
  const drops=Math.floor(drip);drip-=drops
  for(let i=0;i<amount+drops;i++){
   const p=spot.copy(umbrella.tips[Math.floor(Math.random()*8)]).applyMatrix4(umbrella.root.matrixWorld)
   const pull=fast?clamp(spin,-9,9)*(.55+Math.random()*.5):0
   wet.spill(p,p.z*pull,fast?Math.random()*1.6:0,-p.x*pull)
  }
 }
 // 느린 기기에서는 해상도와 빗줄기 수를 낮춘다.
 function tune(step){
  if(!frames)return
  frames.push(step)
  if(frames.length<70)return
  const usual=frames.slice(20).sort((a,b)=>a-b)[(frames.length-20)>>1]
  if(usual<.024){frames=null;return}
  if(detail===1){detail=.7;measure();frames=[];return}
  wet.rain.geometry.setDrawRange(0,wet.rain.geometry.attributes.position.count>>1)
  frames=null
 }

 stage.addEventListener('pointerdown',event=>{
  if(event.button||!event.isPrimary||event.target.closest('a,button'))return
  drag={x:event.clientX,y:event.clientY,at:event.timeStamp}
  spin=0
  stage.setPointerCapture(event.pointerId)
  stage.classList.add('held')
 })
 stage.addEventListener('pointermove',event=>{
  if(!drag)return
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y,ms=Math.max(1,event.timeStamp-drag.at)
  turn+=dx*.0085
  spin=lerp(spin,dx*8.5/ms,.35)
  nodGoal=clamp(nodGoal+dy*.004,-.7,.7)
  drag={x:event.clientX,y:event.clientY,at:event.timeStamp}
 })
 const release=()=>{drag=null;stage.classList.remove('held')}
 stage.addEventListener('pointerup',release)
 stage.addEventListener('pointercancel',release)
 const go=at=>scrollTo({top:hero.offsetTop+at*innerHeight*SEGMENT,behavior:'smooth'})
 $$('#rail button').forEach((b,i)=>b.addEventListener('click',()=>go(i)))
 marks.forEach((b,i)=>b.addEventListener('click',()=>go(i+2)))
 pause.addEventListener('click',()=>{halted=!halted;pause.textContent=halted?'비 내리기':'비 멈추기'})
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();seen=false;hero.classList.remove('live','ready')})

 new ResizeObserver(measure).observe(stage)
 new IntersectionObserver(([entry])=>{
  const was=seen;seen=entry.isIntersecting
  if(seen&&!was){last=performance.now();requestAnimationFrame(frame)}
 }).observe(stage)
 measure()
 hero.classList.add('ready')
 last=performance.now()
 requestAnimationFrame(frame)
}

if($('#hero').classList.contains('live'))start().catch(error=>{console.error(error);$('#hero').classList.remove('live','ready')})
