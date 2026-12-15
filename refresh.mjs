import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'
import {pathToFileURL} from 'node:url'

const load = file => JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'))
const companies = new Map(load('companies.json').map(c=>[c.id,c]))
const boards = load('boards.json')
const day = new Date().toISOString().slice(0,10)
const clean = s => String(s??'').replace(/\u2014/g,'-').replace(/,\s*,/g,',').replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim()
const early = /\b(grad(uates?)?|interns?|internships?|apprentice(s|ships?)?|trainees?|junior|entry[ -]level|early careers?|placement|analysts?|research (assistant|executive)|assistant|associate|new grad|school leaver)\b/i
const senior = /\b(senior|sr|lead|principal|director|manager|head|vp|staff|experienced|associate director|iii|iv)\b/i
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
    list=raw.split('<item>').slice(1).map(item=>({title:tag(item,'title'),url:tag(item,'link'),location:tag(item,'tt:name')}))
  }else{
    data=JSON.parse(raw)
    list=({workday:data.jobPostings,smartrecruiters:data.content,lever:data,'lever-eu':data,recruitee:data.offers})[type]??data.jobs
    total=data.totalFound??data.total
  }
  assert(Array.isArray(list))
  const jobs=[]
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
  }
  return {jobs,sampled:list.length,partial:total>list.length}
}
async function scan([,type,s]){
  const options=type==='workday'?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({limit:20,offset:0,appliedFacets:{},searchText:''})}:{}
  const response=await fetch(sources[type](s),{...options,signal:AbortSignal.timeout(18000),redirect:'error'})
  if(!response.ok) throw Error('HTTP '+response.status)
  return parse(type,s,await response.text())
}
export function update(board,previous,result,date){
  const [company,type,slug]=board
  const base={company,type,slug}
  if(!result || (result.sampled===0 && previous?.jobs.length)){
    return {...base,status:'unavailable',lastSuccess:previous?.lastSuccess??null,jobs:previous?.jobs??[]}
  }
  const prior=new Map(previous?.jobs.map(j=>[j.url,j.firstSeen]))
  const jobs=result.jobs.map(j=>({...j,firstSeen:prior.get(j.url)??date})).sort((a,b)=>a.url.localeCompare(b.url))
  return {...base,status:result.partial?'partial':'ok',lastSuccess:date,sampled:result.sampled,jobs}
}
const priority = j => /\b(grad(uates?)?|interns?|internships?|apprentice\w*|trainees?|placement|entry[ -]level|early careers?|school leaver)\b/i.test(j.title)?0:1
export function current(rows){
  const active=rows.filter(r=>r.status!=='unavailable').flatMap(r=>r.jobs.map(j=>({...j,company:r.company})))
  return [...new Map(active.map(j=>[j.url,j])).values()].sort((a,b)=>b.firstSeen.localeCompare(a.firstSeen)||priority(a)-priority(b)||a.company.localeCompare(b.company))
}
const escape = t=>t.replace(/[<>&|\[\]*_`~\\#]/g,c=>'&#'+c.charCodeAt(0)+';')
export function publish(rows,initial) {
  const good=rows.filter(r=>r.status!=='unavailable')
  const count=new Set(good.map(r=>r.company)).size
  const configured=new Set(rows.map(r=>r.company)).size
  assert(good.length>=rows.length/4,'Too few working sources. Keeping previous snapshot.')
  const jobs=current(rows)
  const lines=['# UK job leads · '+day,'',
    '**'+jobs.length+' possible matches** from '+count+' employers with a readable feed. '+configured+' of '+companies.size+' employers configured.',
    '',good.length+' of '+rows.length+' feeds responded with usable data, including '+good.filter(r=>r.status==='partial').length+' limited results. Failed feeds are excluded below. [Coverage and limitations](README.md#daily-coverage).','',
    initial?'First scan. These listings may already have been open for some time.':'First seen is the date this project found a listing, not the publication date. Check the employer page before applying.','',
    '| First seen | Employer | Opportunity | Location |','| --- | --- | --- | --- |']
  for(const j of jobs) lines.push('| '+j.firstSeen+' | '+escape(companies.get(j.company).name)+' | ['+escape(j.title)+'](<'+j.url+'>) | '+escape(j.location)+' |')
  lines.push('','## Unavailable feeds','','Past matches from these feeds are retained separately in daily.json. A failure does not mean a role has closed.','')
  for(const r of rows.filter(r=>r.status==='unavailable')) lines.push('- '+escape(companies.get(r.company).name)+' ('+r.type+'), last successful check '+(r.lastSuccess??'unknown'))
  writeFileSync('JOBS.md',lines.join('\n')+'\n')
  writeFileSync('daily.json',JSON.stringify({date:day,feeds:rows},null,2)+'\n')
  console.log(lines[2],lines[4])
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
      rows[i]=update(board,previous,result,day)
      await sleep(700)
    }
  }
  await Promise.all(Array.from({length:5},worker))
  publish(rows,!old.length)
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await run()
