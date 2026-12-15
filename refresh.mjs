import {inbox,writeContacts} from './contacts.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'
import {pathToFileURL} from 'node:url'

const load = file => JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'))
const companies = new Map(load('companies.json').map(c=>[c.id,c]))
const boards = load('boards.json')
const now = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
export const displayTime = stamp => stamp.slice(0,16).replace('T',' ') + ' UTC'
const clean = s => String(s??'').replace(/\u2014/g,'-').replace(/,\s*,/g,',').replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim()
const early = /\b(grad(uates?)?|interns?|internships?|apprentice(s|ships?)?|trainees?|junior|entry[ -]level|early careers?|placement|analysts?|research (assistant|executive)|assistant|associate|new grad|school leaver)\b/i
const senior = /\b(senior|sr|lead|principal|director|manager|head|vp|vice president|staff|experienced|associate director|iii|iv)\b/i
const uk = /\b(UK|GB|GBR|United Kingdom|Great Britain|England|Scotland|Wales|Northern Ireland|London|Manchester|Edinburgh|Birmingham|Bristol|Glasgow|Cardiff|Belfast|Leeds|Cambridge|Oxford|Reading|Liverpool|Bournemouth|Nottingham|Sheffield|Southampton|Leicester|Aberdeen|Newcastle|Brighton|Milton Keynes|Swindon|York|Coventry|Exeter|Basingstoke|Guildford|Bath|Berkshire|Surrey|Hampshire|Leamington Spa|Cheltenham|Derby|Belfast|Norwich|Birmingham)\b/i
export function relevant(title,location) {
  return early.test(title) && !senior.test(title) && uk.test(location) &&
    !/\b(New York|United States|USA|Canada|Ontario|Massachusetts|Pennsylvania|Alabama|Michigan|US|MA|ON|NY|PA|CT|AL|Australia|India|South Africa)\b/i.test(location)
}
const sources = {
  ashby:s=>'https://api.ashbyhq.com/posting-api/job-board/'+s,
  greenhouse:s=>'https://boards-api.greenhouse.io/v1/boards/'+s+'/jobs',
  lever:s=>'https://api.lever.co/v0/postings/'+s+'?mode=json',
  'lever-eu':s=>'https://api.eu.lever.co/v0/postings/'+s+'?mode=json',
  smartrecruiters:s=>'https://api.smartrecruiters.com/v1/companies/'+s+'/postings?limit=100',
  workable:s=>'https://apply.workable.com/api/v1/widget/accounts/'+s,
  recruitee:s=>'https://'+s+'.recruitee.com/api/offers/',
  teamtailor:s=>'https://'+s+'.teamtailor.com/jobs.rss',
  workday:s=>{
    const [tenant,cluster,site]=s.split('/')
    return 'https://'+tenant+'.'+cluster+'.myworkdayjobs.com/wday/cxs/'+tenant+'/'+site+'/jobs'
  }
}
assert.equal(new Set(boards.map(b=>b.slice(1).join('/'))).size,boards.length)
for(const [id,type,s] of boards) {
  assert(companies.has(id) && Object.hasOwn(sources,type))
  assert(type==='workday'?/^[\w-]+\/wd\d+\/[\w-]+$/.test(s):/^[a-zA-Z0-9][\w.-]*$/.test(s),s)
}
const tag = (s,t) => s.split('<'+t+'>')[1]?.split('</'+t+'>')[0]?.replace(/&amp;/g,'&')
export function parse(type,s,raw) {
  let data, list, total
  if(type==='teamtailor'){
    assert(raw.includes('<rss ') && raw.includes('</rss>'))
    list=raw.split('<item>').slice(1).map(item=>({title:tag(item,'title'),url:tag(item,'link'),location:tag(item,'tt:name'),description:tag(item,'description')}))
  }else{
    data=JSON.parse(raw)
    list=({workday:data.jobPostings,smartrecruiters:data.content,lever:data,'lever-eu':data,recruitee:data.offers})[type]??data.jobs
    total=data.totalFound??data.total
  }
  assert(Array.isArray(list))
  const jobs=[], contacts=[]
  for(const j of list){
    if(j.isListed===false) continue
    const title=clean(j.title??j.name??j.text)
    assert(title)
    const location=clean(j.locationsText??j.location?.fullLocation??j.location?.name??j.categories?.location??
      (typeof j.location==='string'?j.location:[j.city,j.country].filter(Boolean).join(', ')))
    if(!relevant(title,location) || [title,location].some(t=>t.length>200||/@|https?:|www\./i.test(t))) continue
    let url=j.jobUrl??j.absolute_url??j.hostedUrl??j.careers_url??j.url
    if(type==='workday') url=new URL(sources.workday(s)).origin+'/'+s.split('/')[2]+j.externalPath
    if(type==='smartrecruiters') url='https://jobs.smartrecruiters.com/'+s+'/'+j.id
    if(type==='greenhouse' && !/^https:\/\/(job-boards|boards)(\.eu)?\.greenhouse\.io\//.test(url))
      url='https://job-boards.greenhouse.io/'+s+'/jobs/'+j.id
    const u=new URL(url)
    assert(u.protocol==='https:' && !u.username && !u.password && !u.port &&
      /\.(ashbyhq\.com|greenhouse\.io|lever\.co|smartrecruiters\.com|workable\.com|recruitee\.com|teamtailor\.com|myworkdayjobs\.com)$/.test(u.hostname))
    u.hash=''; u.search=''
    assert(!/%0[ad]|[|@]/i.test(u.href))
    jobs.push({title,location,url:u.href})
    const email=inbox(j.descriptionPlain??j.content??j.description,s)
    if(email) contacts.push({email,source:u.href,title})
  }
  return {jobs,contacts,sampled:list.length,partial:total>list.length}
}
export async function scan([,type,s]){
  const options=type==='workday'?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({limit:20,offset:0,appliedFacets:{},searchText:''})}:{}
  const response=await fetch(sources[type](s)+(type==='greenhouse'?'?content=true':''),{...options,signal:AbortSignal.timeout(18000),redirect:'error'})
  if(!response.ok) throw Error('HTTP '+response.status)
  return parse(type,s,await response.text())
}
export function update(board,previous,result,stamp){
  const date=stamp.slice(0,10)
  const [company,type,slug]=board
  const base={company,type,slug}
  if(!result || (result.sampled===0 && previous?.jobs.length)){
    return {...base,status:'unavailable',lastSuccess:previous?.lastSuccess??null,jobs:previous?.jobs??[]}
  }
  const prior=new Map(previous?.jobs.map(j=>[j.url,j]))
  const jobs=result.jobs.map(j=>({...j,firstSeen:prior.get(j.url)?.firstSeen??date,addedAt:prior.get(j.url)?.addedAt??stamp})).sort((a,b)=>a.url.localeCompare(b.url))
  return {...base,status:result.partial?'partial':'ok',lastSuccess:date,sampled:result.sampled,jobs}
}
const priority = j => /\b(grad(uates?)?|interns?|internships?|apprentice\w*|trainees?|placement|entry[ -]level|early careers?|school leaver)\b/i.test(j.title)?0:1
export function current(rows){
  const active=rows.filter(r=>r.status!=='unavailable').flatMap(r=>r.jobs.map(j=>({...j,company:r.company})))
  return [...new Map(active.map(j=>[j.url,j])).values()].sort((a,b)=>b.addedAt.localeCompare(a.addedAt)||priority(a)-priority(b)||a.company.localeCompare(b.company))
}
const escape = t=>t.replace(/[<>&|\[\]*_`~\\#]/g,c=>'&#'+c.charCodeAt(0)+';')
export function publish(rows,updatedAt) {
  const good=rows.filter(r=>r.status!=='unavailable')
  const count=new Set(good.map(r=>r.company)).size
  const configured=new Set(rows.map(r=>r.company)).size
  assert(good.length>=rows.length/4,'Too few working sources. Keeping previous snapshot.')
  const jobs=current(rows)
  const lines=['# UK job leads','',
    '**Updated '+displayTime(updatedAt)+'** · '+jobs.length+' leads · '+count+' of '+configured+' configured employers reached','',
    '> Leads may be wrong or expired. Check the employer’s website. Added shows when a lead entered this list.','',
    '| Added (UTC) | Employer | Role | Location |','| --- | --- | --- | --- |']
  for(const j of jobs) lines.push('| '+displayTime(j.addedAt).slice(0,16)+' | '+escape(companies.get(j.company).name)+' | ['+escape(j.title)+'](<'+j.url+'>) | '+escape(j.location)+' |')
  lines.push('','[Hiring teams](CONTACTS.md) · [Feed status](daily.json) · '+good.filter(r=>r.status==='partial').length+' partial · '+(rows.length-good.length)+' unavailable')
  writeFileSync('JOBS.md',lines.join('\n')+'\n')
  writeFileSync('daily.json',JSON.stringify({date:updatedAt.slice(0,10),updatedAt,feeds:rows},null,2)+'\n')
  console.log(lines[2])
}
async function run(){
  const old=existsSync('daily.json')?load('daily.json').feeds:[]
  const rows=[]
  let cursor=0
  async function worker(){
    while(cursor<boards.length){
      const i=cursor++, board=boards[i]
      const previous=old.find(r=>r.company===board[0]&&r.type===board[1]&&r.slug===board[2])
      let result
      try{result=await scan(board)}catch(e){
        console.log(board[0],board[1],/^HTTP \d+$/.test(e.message)?e.message:e.name)
      }
      rows[i]={board,previous,result}
      await sleep(700)
    }
  }
  await Promise.all(Array.from({length:5},worker))
  const stamp=now()
  publish(rows.map(({board,previous,result})=>update(board,previous,result,stamp)),stamp)
  writeContacts(rows,companies,stamp,displayTime,escape)
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await run()
