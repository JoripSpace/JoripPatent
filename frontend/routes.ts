import type {Hono} from 'hono'
import type {AppEnv} from '../src/types.ts'
import {PAGE,ASSETS} from './generated.ts'
import {createPageClient,type PageClient} from '../cms/extensions/page-client.ts'

type BoardItem={slug:string;title:string;excerpt:string;imageKey:string|null;imageAlt:string|null;fields:Record<string,string>}
type FormField={key:string;label:string;type:string;required:boolean;options?:string[]}
type FormData={id:string;version:number;title:string;description:string;consentText:string;state:string;fields:FormField[]}
type SiteData={boards:Record<string,BoardItem[]>;form:FormData|null}

const BOARD_SLUGS=['info','rights','steps','notices'] as const
const esc=(v:string)=>String(v||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const safeJson=(v:unknown)=>JSON.stringify(v).replace(/</g,'\\u003c')

async function loadSiteData(cms:PageClient):Promise<SiteData>{
 const {boards,form}=await cms({boards:Object.fromEntries(BOARD_SLUGS.map(slug=>[slug,24])),form:'consultation'})
 return {
  boards:Object.fromEntries(BOARD_SLUGS.map(slug=>[slug,(boards[slug]||[]).map(({slug,title,excerpt,imageKey,imageAlt,fields})=>({slug,title,excerpt,imageKey:imageKey||null,imageAlt,fields}))])),
  form:form&&{id:form.slug,version:form.version,title:form.title,description:form.description||'',consentText:form.consentText||'',state:form.state,fields:form.fields},
 }
}

function renderSsrHtml(origin:string,data:SiteData):string{
 const info=data.boards.info?.[0]
 const f=info?.fields||{}
 const name=info?.title||'조립특허사무소'
 const phone=f.phone||'02-000-0000'
 const tel=phone.replace(/[^\d+]/g,'')
 const address=f.address||''
 const hours=f.hours||''
 const business=f.business||''
 const noticesInfo=(f.notice||'').split('\n').map(s=>s.trim()).filter(Boolean)
 const rights=data.boards.rights||[]
 const steps=data.boards.steps||[]
 const notices=data.boards.notices||[]
 const firstRight=rights[0]
 const ogAsset=ASSETS['/og.webp']
 const ogImage=`${origin}/og.webp${ogAsset?'?v='+ogAsset.version:''}`
 const canonical=`${origin}/`

 const jsonLd={
  '@context':'https://schema.org',
  '@type':'LegalService',
  name,
  url:canonical,
  image:ogImage,
  description:'특허, 실용신안, 디자인, 상표가 각각 무엇을 지키는지 도면으로 확인하고, 출원 순서와 비용을 살펴보세요.',
  telephone:phone,
  ...(address?{address:{'@type':'PostalAddress',streetAddress:address,addressCountry:'KR'}}:{}),
  ...(hours?{openingHours:hours}:{}),
 }

 const seoTags=[
  `<link rel="canonical" href="${esc(canonical)}">`,
  `<meta property="og:type" content="website">`,
  `<meta property="og:site_name" content="${esc(name)}">`,
  `<meta property="og:locale" content="ko_KR">`,
  `<meta property="og:url" content="${esc(canonical)}">`,
  `<meta name="twitter:card" content="summary_large_image">`,
  `<script type="application/ld+json">${safeJson(jsonLd)}</script>`,
 ].join('\n')

 let html=PAGE
  .replace(/<meta property="og:image" content="[^"]*">/,`<meta property="og:image" content="${esc(ogImage)}">`)
  .replace('</head>',`${seoTags}\n</head>`)

 const claimSsr=firstRight?`<span class="fig-code">FIG. 10</span><p class="right">${esc(firstRight.title)}</p><p class="what">${esc(firstRight.fields.part||'')}</p><p>${esc(firstRight.excerpt)}</p>`:''
 const specSsr=rights.map((r,i)=>`<article class="spec-row"><div class="spec-id">FIG. ${(i+1)*10}</div><div class="spec-name"><h3>${esc(r.title)}</h3><p>${esc(r.fields.part||'')}</p></div><div class="spec-term"><span>보호 기간</span><strong>${esc(r.fields.term||'-')}</strong></div><div class="spec-fee"><span>출원</span><strong>${esc(r.fields.apply_price||'-')}</strong></div><div class="spec-fee"><span>등록</span><strong>${esc(r.fields.register_price||'-')}</strong></div></article>`).join('')
 const stepsSsr=steps.map((s,i)=>`<li class="${s.fields.mark==='강조'?'go':''}"><span class="st-code">STEP 0${i+1}</span>${s.fields.when?`<em>${esc(s.fields.when)}</em>`:''}<h3>${esc(s.title)}</h3><p>${esc(s.excerpt)}</p></li>`).join('')
 const noticesSsr=notices.map((n,i)=>`<article><span class="w-code">NOTICE 0${i+1}</span><h3>${esc(n.title)}</h3><p>${esc(n.excerpt)}</p></article>`).join('')
 const infoNoticeSsr=noticesInfo.map(l=>`<li>${esc(l)}</li>`).join('')

 html=html
  .replace('<!--SSR_CLAIM-->',claimSsr)
  .replace('<!--SSR_SPEC-->',specSsr)
  .replace('<!--SSR_STEPS-->',stepsSsr)
  .replace('<!--SSR_NOTICES-->',noticesSsr)
  .replace('<!--SSR_FORM_DESC-->',esc(data.form?.description||''))
  .replaceAll('<!--SSR_PHONE-->',esc(phone))
  .replaceAll('<!--SSR_TEL-->',esc(tel))
  .replaceAll('<!--SSR_ADDRESS-->',esc(address))
  .replaceAll('<!--SSR_HOURS-->',esc(hours))
  .replace('<!--SSR_INFO_NOTICES-->',infoNoticeSsr)
  .replace('<!--SSR_BUSINESS-->',esc(business))
  .replace('</body>',`<script id="__INITIAL_DATA__" type="application/json">${safeJson(data)}</script>\n</body>`)

 return html
}

export function registerFrontend(app:Hono<AppEnv>){
 app.get('/',async c=>{
  const origin=new URL(c.req.url).origin
  let data:SiteData={boards:{},form:null}
  try{data=await loadSiteData(createPageClient(app,c))}catch(error){console.error('홈페이지 글을 읽지 못했습니다',error)}
  return c.html(renderSsrHtml(origin,data),200,{'Cache-Control':'max-age=0, must-revalidate'})
 })
 app.get('/sitemap.xml',c=>{
  const origin=new URL(c.req.url).origin
  const xml=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n <url><loc>${esc(origin)}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n`
  return c.body(xml,200,{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=3600'})
 })
 app.get('/robots.txt',c=>{
  const origin=new URL(c.req.url).origin
  const txt=`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`
  return c.text(txt,200,{'Cache-Control':'public, max-age=3600'})
 })
 app.get('*',(c,next)=>{
  if(!Object.hasOwn(ASSETS,c.req.path))return next()
  const asset=ASSETS[c.req.path]
  const etag='"'+asset.version+'"'
  c.header('Cache-Control',c.req.query('v')===asset.version?'public, max-age=31536000, immutable':'no-cache')
  c.header('ETag',etag)
  if(c.req.header('If-None-Match')===etag)return c.body(null,304)
  c.header('Content-Type',asset.type)
  return c.body(Uint8Array.from(atob(asset.data),ch=>ch.charCodeAt(0)))
 })
}
