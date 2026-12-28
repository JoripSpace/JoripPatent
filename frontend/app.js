const $=(s,root=document)=>root.querySelector(s)
const $$=(s,root=document)=>[...root.querySelectorAll(s)]
const api='/api/cms/v1/'
// 3D 화면을 쓸 수 있는 기기에서만 켠다. 그 밖에는 번호를 누르는 우산 도면이 그대로 보인다.
const hero=$('#hero')
if('WebGL2RenderingContext' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches)hero.classList.add('live')
$('script[src^="/scene.js"]')?.addEventListener('error',()=>hero.classList.remove('live'))
const initial=(()=>{try{return JSON.parse($('#__INITIAL_DATA__')?.textContent||'null')}catch{return null}})()

function el(tag,props={},...children){
 const node=document.createElement(tag)
 for(const [key,value] of Object.entries(props)){
  if(key in node)node[key]=value
  else node.setAttribute(key,value)
 }
 node.append(...children.filter(child=>child!=null))
 return node
}

async function read(path){
 const res=await fetch(api+path)
 if(!res.ok)throw Error(path+' '+res.status)
 return (await res.json()).data
}

async function board(key,render){
 const target=$(`[data-board="${key}"]`)
 if(!target)return
 try{
  const items=initial?.boards?.[key]??await read('boards/'+key+'/posts?pageSize=24')
  if(!items.length){(target.closest('section')||target).hidden=true;return}
  render(items,target)
 }catch(error){
  console.error(error)
  const place=target.dataset.fail?$(target.dataset.fail):target
  place.replaceChildren(el('p',{className:'fail',textContent:'지금은 내용을 불러올 수 없습니다. 잠시 후 새로고침해 주세요.'}))
 }
}

async function info(){
 try{
  const [item]=initial?.boards?.info??await read('boards/info/posts?pageSize=1')
  if(!item)return
  const {fields}=item
  if(fields.phone)$$('a[href^="tel:"]').forEach(a=>{a.href='tel:'+fields.phone.replace(/[^\d+]/g,'')})
  $$('[data-info]').forEach(node=>{const value=fields[node.dataset.info];node.textContent=value||'';node.hidden=!value})
  $$('[data-lines]').forEach(list=>list.replaceChildren(...(fields[list.dataset.lines]||'').split('\n').filter(line=>line.trim()).map(line=>el('li',{textContent:line.trim()}))))
 }catch(error){console.error(error)}
}

async function application(){
 const form=$('#form'),notice=$('#notice'),result=$('#result')
 let data
 try{
  data=initial?.form??await read('forms/consultation')
  if(!data||data.state!=='open')throw Error('closed')
 }catch{
  notice.textContent='지금은 온라인 신청을 받지 않습니다. 전화로 문의해 주세요.'
  return
 }
 notice.textContent=data.description
 const selectFields=data.fields.filter(f=>f.type==='select')
 const textFields=data.fields.filter(f=>f.type!=='select')
 const nodes=[]

 selectFields.forEach(field=>{
  const hidden=el('input',{type:'hidden',name:field.key,value:''})
  const buttons=field.options.map(opt=>{
   const btn=el('button',{type:'button',className:'pchip','aria-pressed':'false',textContent:opt})
   btn.addEventListener('click',()=>{
    const on=btn.getAttribute('aria-pressed')==='true'
    hidden.value=on?'':opt
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn&&!on)))
    form.dispatchEvent(new Event('input',{bubbles:true}))
   })
   return btn
  })
  nodes.push(el('div',{className:'pchip-field'},
   el('span',{className:'plabel',textContent:field.label+(field.required?'':' (선택)')}),
   el('div',{className:'pchip-list',role:'group','aria-label':field.label},...buttons),
   hidden))
 })

 const inputWrap=el('div',{className:'pinputs'})
 textFields.forEach(field=>{
  const input=el(field.type==='textarea'?'textarea':'input',{name:field.key,required:field.required})
  if(input.tagName==='INPUT')input.type=field.type
  else input.rows=3
  inputWrap.append(el('label',{className:field.type==='textarea'?'wide':''},el('span',{textContent:field.label+(field.required?'':' (선택)')}),input))
 })
 nodes.push(inputWrap)

 $('#fields').replaceChildren(...nodes)
 $('#consent+span').textContent=data.consentText
 form.hidden=false

 let key=crypto.randomUUID()
 form.addEventListener('input',()=>{key=crypto.randomUUID();result.textContent=''})
 form.addEventListener('submit',async event=>{
  event.preventDefault()
  const values=Object.fromEntries(new FormData(form))
  const missing=selectFields.find(f=>f.required&&!values[f.key])
  if(missing){
   result.textContent=`'${missing.label}' 항목을 선택해 주세요.`
   return
  }
  const button=$('button[type="submit"]',form)
  button.disabled=true
  result.textContent='요청을 보내는 중입니다.'
  try{
   const res=await fetch(api+'forms/consultation/submissions',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({version:data.version,consent:$('#consent').checked,values})})
   if(!res.ok||!(await res.json()).ok)throw Error('submit '+res.status)
   form.reset()
   $$('.pchip',form).forEach(b=>b.setAttribute('aria-pressed','false'))
   $$('input[type="hidden"]',form).forEach(i=>{i.value=''})
   key=crypto.randomUUID()
   result.textContent='출원 상담 요청이 접수되었습니다. 변리사가 검토 후 연락드리겠습니다.'
  }catch(error){
   console.error(error)
   result.textContent='접수 여부를 확인하지 못했습니다. 입력한 내용을 확인하고 다시 보내 주세요.'
  }finally{button.disabled=false}
 })
}

info()
application()

board('rights',(items,target)=>{
 const marks=$$('.fig g[data-i]')
 const longest=Math.max(...items.map(item=>Number(item.fields.years)||0),1)
 const show=index=>{
  const item=items[index]
  if(!item)return
  target.replaceChildren(
   el('span',{className:'fig-code',textContent:`FIG. ${(index+1)*10}`}),
   el('p',{className:'right',textContent:item.title}),
   el('p',{className:'what',textContent:item.fields.part||''}),
   el('p',{className:'why',textContent:item.excerpt}),
   el('dl',{},...[['보호 기간',item.fields.term],['출원 비용',item.fields.apply_price]].filter(([,value])=>value).map(([name,value])=>el('div',{},el('dt',{textContent:name}),el('dd',{textContent:value})))))
  marks.forEach(mark=>mark.setAttribute('aria-pressed',String(Number(mark.dataset.i)===index)))
 }
 marks.forEach(mark=>{
  const index=Number(mark.dataset.i),item=items[index]
  if(!item){mark.style.pointerEvents='none';mark.removeAttribute('tabindex');return}
  mark.setAttribute('aria-label',[item.title,item.fields.part].filter(Boolean).join(', '))
  mark.addEventListener('click',()=>show(index))
  mark.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();show(index)}})
 })

 const renderSpecs=filter=>{
  const rows=filter==='ALL'?items.map((item,i)=>({item,i})):items.map((item,i)=>({item,i})).filter(({item})=>item.title===filter)
  $('#spec-sheet').replaceChildren(...rows.map(({item,i})=>{
   const renew=item.fields.renew==='계속 갱신'
   const width=renew?100:(Number(item.fields.years)||0)/longest*100
   return el('article',{className:'spec-row'},
    el('div',{className:'spec-id',textContent:`FIG. ${(i+1)*10}`}),
    el('div',{className:'spec-name'},el('h3',{textContent:item.title}),el('p',{textContent:item.fields.part||''})),
    el('div',{className:'spec-term'},
     el('span',{textContent:'보호 기간'}),
     el('strong',{textContent:item.fields.term||'-'}),
     el('div',{className:'term-meter'+(renew?' renew':'')},el('i',{style:`--w:${width}%`}))),
    el('div',{className:'spec-fee'},el('span',{textContent:'출원 비용'}),el('strong',{textContent:item.fields.apply_price||'-'})),
    el('div',{className:'spec-fee'},el('span',{textContent:'등록 비용'}),el('strong',{textContent:item.fields.register_price||'-'})))
  }))
  $$('#spec-tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===filter)))
 }
 const tabs=[{id:'ALL',label:'ALL 전체 비교'},...items.map((item,i)=>({id:item.title,label:`${(i+1)*10} ${item.title}`}))]
 $('#spec-tabs').replaceChildren(...tabs.map(t=>el('button',{type:'button',role:'tab','data-tab':t.id,'aria-selected':String(t.id==='ALL'),textContent:t.label,onclick:()=>renderSpecs(t.id)})))
 renderSpecs('ALL')
 show(0)
 addEventListener('right',event=>show(event.detail))
 items.slice(0,4).forEach((item,i)=>{
  const text=`${(i+1)*10} ${item.title}`
  $$('#marks button')[i].textContent=text
  $$('#rail button')[i+2].textContent=text
 })
})

board('steps',(items,target)=>target.replaceChildren(...items.map((item,i)=>el('li',{className:item.fields.mark==='강조'?'go':''},
 el('span',{className:'st-code',textContent:`STEP 0${i+1}`}),
 item.fields.when?el('em',{textContent:item.fields.when}):null,
 el('h3',{textContent:item.title}),
 el('p',{textContent:item.excerpt})))))

board('notices',(items,target)=>target.replaceChildren(...items.map((item,i)=>el('article',{},
 el('span',{className:'w-code',textContent:`NOTICE 0${i+1}`}),
 el('h3',{textContent:item.title}),
 el('p',{textContent:item.excerpt})))))
