// 비, 천에 튀는 물, 우산 끝에서 떨어지고 튕겨 나가는 물방울
import * as THREE from 'three'

const SHELTER=`
uniform float uOpen,uReach;
float roof(float r){return .02-.1*r-.31*r*r;}
float dry(vec3 p){float r=length(p.xz);return uOpen*step(r,uReach)*step(p.y,roof(r));}`

export function createRain(count){
 const uniforms={uTime:{value:0},uLength:{value:.5},uOpen:{value:0},uReach:{value:1.6},uAlpha:{value:1},uWet:{value:1},uScale:{value:600}}
 const place=new Float32Array(count*6),end=new Float32Array(count*2),speed=new Float32Array(count*2)
 for(let i=0;i<count;i++){
  const x=(Math.random()-.5)*13,y=Math.random()*11,z=(Math.random()-.62)*11,v=7+Math.random()*4
  place.set([x,y,z,x,y,z],i*6);end[i*2+1]=1;speed[i*2]=speed[i*2+1]=v
 }
 const streaks=new THREE.BufferGeometry()
 streaks.setAttribute('position',new THREE.BufferAttribute(place,3))
 streaks.setAttribute('end',new THREE.BufferAttribute(end,1))
 streaks.setAttribute('speed',new THREE.BufferAttribute(speed,1))
 const rain=new THREE.LineSegments(streaks,new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`attribute float end,speed;uniform float uTime,uLength;varying float vShow;${SHELTER}
   void main(){vec3 p=position;p.y=mod(p.y-uTime*speed,11.)-6.2;float hide=dry(p);p.y+=end*uLength*(speed/9.);
   vec4 eye=modelViewMatrix*vec4(p,1.);vShow=(1.-hide)*mix(.75,.12,end)*smoothstep(26.,7.,-eye.z);gl_Position=projectionMatrix*eye;}`,
  fragmentShader:`uniform float uAlpha;varying float vShow;void main(){gl_FragColor=vec4(.62,.78,.96,vShow*uAlpha);}`}))
 rain.frustumCulled=false

 const hits=Math.round(count*.32),seed=new Float32Array(hits*3)
 for(let i=0;i<hits*3;i++)seed[i]=Math.random()
 const spray=new THREE.BufferGeometry()
 spray.setAttribute('position',new THREE.BufferAttribute(seed,3))
 const splash=new THREE.Points(spray,new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`uniform float uTime,uWet,uScale;varying float vShow;${SHELTER}
   void main(){float t=uTime*(1.4+position.z)+position.x*7.,life=fract(t),turn=floor(t);
   float a=6.2832*fract(position.x+turn*.618),r=uReach*.97*sqrt(fract(position.y+turn*.382)),b=6.2832*fract(position.z*9.+turn*.27);
   vec3 p=vec3(cos(a)*r,roof(r)+.05,sin(a)*r);p.xz+=vec2(cos(a),sin(a))*life*.12+vec2(cos(b),sin(b))*life*.09;p.y+=life*.34-life*life*.4;
   vec4 eye=modelViewMatrix*vec4(p,1.);vShow=(1.-life)*uWet*uOpen;gl_Position=projectionMatrix*eye;gl_PointSize=uScale*.017/-eye.z*(1.-life*.5);}`,
  fragmentShader:`varying float vShow;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.8,.9,1.,smoothstep(.5,.15,d)*vShow*.85);}`}))
 splash.frustumCulled=false

 // 우산 끝에서 떨어지는 물방울은 개수가 적어 직접 계산한다.
 const max=360,at=new Float32Array(max*3).fill(-99),move=new Float32Array(max*3),drops=new THREE.BufferGeometry()
 drops.setAttribute('position',new THREE.BufferAttribute(at,3).setUsage(THREE.DynamicDrawUsage))
 const fling=new THREE.Points(drops,new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`uniform float uScale;void main(){vec4 eye=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*eye;gl_PointSize=uScale*.034/-eye.z;}`,
  fragmentShader:`void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.78,.9,1.,smoothstep(.5,.1,d)*.95);}`}))
 fling.frustumCulled=false
 let next=0
 const spill=(p,vx,vy,vz)=>{at.set([p.x,p.y,p.z],next*3);move.set([vx,vy,vz],next*3);next=(next+1)%max}
 const flow=step=>{
  for(let i=0;i<max;i++){
   const n=i*3
   if(at[n+1]<-8)continue
   move[n+1]-=7.5*step
   at[n]+=move[n]*step;at[n+1]+=move[n+1]*step;at[n+2]+=move[n+2]*step
  }
  drops.attributes.position.needsUpdate=true
 }
 return {rain,splash,fling,uniforms,spill,flow}
}
