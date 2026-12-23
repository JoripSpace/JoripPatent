const $=(s,root=document)=>root.querySelector(s)
const $$=(s,root=document)=>[...root.querySelectorAll(s)]
const api='/api/cms/v1/'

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

const mediaUrl=key=>'/media/'+key.split('/').map(encodeURIComponent).join('/')

/** 게시판 글을 읽어 그린다. 글이 없으면 구역을 숨기고, 읽지 못하면 안내를 남긴다. */
async function board(key,render){
 const target=$(`[data-board="${key}"]`)
 try{
  const items=await read('boards/'+key+'/posts?pageSize=24')
  if(!items.length){(target.closest('section')||target).hidden=true;return}
  render(items,target)
 }catch(error){
  console.error(error)
  const place=target.dataset.fail?$(target.dataset.fail):target
  place.replaceChildren(el('p',{className:'fail',textContent:'지금은 내용을 불러올 수 없습니다. 잠시 후 새로고침해 주세요.'}))
 }
}

/** 기본 정보 게시판의 첫 글을 전화번호·주소·안내 문구에 반영한다. */
async function info(){
 try{
  const [item]=await read('boards/info/posts?pageSize=1')
  if(!item)return
  const {fields}=item
  if(fields.phone)$$('a[href^="tel:"]').forEach(a=>{a.href='tel:'+fields.phone.replace(/[^\d+]/g,'')})
  $$('[data-info]').forEach(node=>{const value=fields[node.dataset.info];node.textContent=value||'';node.hidden=!value})
  $$('[data-mail]').forEach(a=>{a.textContent=fields.email||'';a.href='mailto:'+(fields.email||'');a.hidden=!fields.email})
  $$('[data-lines]').forEach(list=>list.replaceChildren(...(fields[list.dataset.lines]||'').split('\n').filter(line=>line.trim()).map(line=>el('li',{textContent:line.trim()}))))
 }catch(error){console.error(error)}
}

async function application(){
 const form=$('#form'),notice=$('#notice'),result=$('#result')
 let data
 try{
  data=await read('forms/consultation')
  if(data.state!=='open')throw Error('closed')
 }catch{
  notice.textContent='지금은 온라인 신청을 받지 않습니다. 전화로 문의해 주세요.'
  return
 }
 notice.textContent=data.description
 $('#fields').replaceChildren(...data.fields.map(field=>{
  const input=el(field.type==='select'?'select':field.type==='textarea'?'textarea':'input',{name:field.key,required:field.required})
  if(field.type==='select'){
   input.add(new Option('선택해 주세요',''))
   field.options.forEach(value=>input.add(new Option(value,value)))
  }else if(input.tagName==='INPUT')input.type=field.type
  else input.rows=4
  return el('label',{className:field.type==='textarea'?'wide':''},el('span',{textContent:field.label+(field.required?'':' (선택)')}),input)
 }))
 $('#consent+span').textContent=data.consentText
 form.hidden=false
 let key=crypto.randomUUID()
 form.addEventListener('input',()=>{key=crypto.randomUUID();result.textContent=''})
 form.addEventListener('submit',async event=>{
  event.preventDefault()
  const button=$('button',form)
  button.disabled=true
  result.textContent='보내는 중입니다.'
  try{
   const res=await fetch(api+'forms/consultation/submissions',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({version:data.version,consent:$('#consent').checked,values:Object.fromEntries(new FormData(form))})})
   if(!res.ok||!(await res.json()).ok)throw Error('submit '+res.status)
   form.reset()
   key=crypto.randomUUID()
   result.textContent='신청이 접수되었습니다.'
  }catch(error){
   console.error(error)
   result.textContent='접수 여부를 확인하지 못했습니다. 입력한 내용을 확인하고 다시 보내 주세요.'
  }finally{button.disabled=false}
 })
}

info()
application()

// 도면 번호 10, 20, 30, 40에 권리 게시판의 앞 4개 글이 차례로 연결된다.
board('rights',(items,target)=>{
 const marks=$$('.fig g[data-i]')
 const show=index=>{
  const item=items[index]
  target.replaceChildren(el('p',{className:'right',textContent:item.title}),el('p',{className:'what',textContent:item.fields.part||''}),el('p',{textContent:item.excerpt}))
  marks.forEach(mark=>mark.setAttribute('aria-pressed',String(Number(mark.dataset.i)===index)))
 }
 marks.forEach(mark=>{
  const index=Number(mark.dataset.i),item=items[index]
  if(!item){mark.style.pointerEvents='none';mark.removeAttribute('tabindex');return}
  mark.setAttribute('aria-label',[item.title,item.fields.part].filter(Boolean).join(', '))
  mark.addEventListener('click',()=>show(index))
  mark.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();show(index)}})
 })
 const longest=Math.max(...items.map(item=>Number(item.fields.years)||0),1)
 $('#years').replaceChildren(...items.filter(item=>item.fields.term).map(item=>{
  const renew=item.fields.renew==='계속 갱신'
  return el('li',{className:renew?'more':''},el('b',{textContent:item.title}),el('span',{style:`--w:${renew?100:(Number(item.fields.years)||0)/longest*100}%`,textContent:item.fields.term}))
 }))
 $('#prices').replaceChildren(...items.map(item=>el('tr',{},el('td',{textContent:item.title}),el('td',{textContent:item.fields.apply_price||'-'}),el('td',{textContent:item.fields.register_price||'-'}))))
 show(0)
})
board('steps',(items,target)=>{
 target.style.setProperty('--n',Math.min(items.length,5))
 target.replaceChildren(...items.map(item=>el('li',{className:item.fields.mark==='강조'?'go':''},item.fields.when?el('em',{textContent:item.fields.when}):null,el('h3',{textContent:item.title}),el('p',{textContent:item.excerpt}))))
})
board('notices',(items,target)=>target.replaceChildren(...items.map(item=>el('article',{},el('h3',{textContent:item.title}),el('p',{textContent:item.excerpt})))))
