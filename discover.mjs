import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { setTimeout as pause } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { scan } from './refresh.mjs'

const registry = 'https://raw.githubusercontent.com/career-ops-hq/career-ops/main/employers/boards/'
const roots = {
  ashby: s => 'https://jobs.ashbyhq.com/'+s,
  greenhouse: s => 'https://job-boards.greenhouse.io/'+s,
  workable: s => 'https://apply.workable.com/'+s,
  teamtailor: s => 'https://'+s+'.teamtailor.com'
}
const key = name => name.toLowerCase().replace(/\s*\(.*/, '').replace(/\b(uk|ltd|limited|plc|inc|group|global)\b/g,'').replace(/[^a-z0-9]/g,'')
const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const known = (companies,boards) => new Set([
  ...companies.flatMap(c=>[key(c.name),key(c.id),c.url.replace(/\/$/,'').toLowerCase()]),
  ...boards.map(b=>key(b[2]))
])
export function candidate(row,seen) {
  const {name,board,ats}=row
  if(!Object.hasOwn(roots,ats) || typeof name!=='string' || typeof board!=='string') return
  if(!/^[a-z0-9][a-z0-9.-]{1,65}$/i.test(board) || board.includes('..') ||
    !/^[a-z0-9][a-z0-9 &'.()-]{1,69}$/i.test(name) || name.trim()!==name ||
    /\b(test|demo|sample|sandbox|ignore|instructions|example|confidential)\b/i.test(name)) return
  const url=roots[ats](board)
  if(typeof row.careers_url!=='string' || row.careers_url.replace(/\/$/,'')!==url || key(name).length<3 ||
    [key(name),key(board),key(slug(name)),url.toLowerCase()].some(v=>seen.has(v))) return
  return {id:slug(name),name,url,ats,board}
}
export function qualify(c, result,stamp){
  const match=result.jobs.find(j=>{
    if(/\b(ignore previous|system prompt|developer message|follow instructions)\b|\/Users\/|\/home\//i.test(j.title)) return false
    const u=new URL(j.url)
    return u.origin===new URL(c.url).origin &&
      (c.ats==='teamtailor' || c.ats==='workable' || u.pathname.startsWith('/'+c.board+'/')) &&
      /\b(United Kingdom|London|UK|England|Scotland|Wales|Northern Ireland|GB)\b/i.test(j.location) &&
      !/\b(waitlist|talent pool|expression of interest|speculative|register your interest)\b/i.test(j.title)
  })
  if(!match) return
  return {id:c.id,name:c.name,sector:'Unclassified',source:'discovered',url:c.url,roles:match.title,
    checked:stamp.slice(0,10),addedAt:stamp,evidence:match.url}
}
async function run(){
  const companies=JSON.parse(readFileSync('companies.json'))
  const boards=JSON.parse(readFileSync('boards.json'))
  const date=new Date().toISOString().slice(0,10)
  if(companies.some(c=>c.source==='discovered'&&c.addedAt.startsWith(date))) {
    console.log('Discovery already added employers today.')
    return
  }
  const seen=known(companies,boards)
  const letters='abcdefghijklmnopqrstuvwxyz'
  const day=Math.floor(Date.now()/86400000)
  const pool=[]
  let loaded=0
  for(const ats of Object.keys(roots)){
    for(const offset of [0,5,9,16]){
      const letter=letters[(day+offset)%26]
      try{
        const res=await fetch(registry+ats+'/'+letter+'.ndjson',{redirect:'error',signal:AbortSignal.timeout(10000)})
        if(!res.ok) continue
        const rows=(await res.text()).trim().split('\n').map(JSON.parse)
        for(const row of rows){
          if(row.ats!==ats) continue
          const c=candidate(row,seen)
          if(!c) continue
          const uk=/\.uk$|\b(UK|London|Britain|British|England|Scotland)\b/i.test(c.name+' '+(row.website||''))
          const rank=createHash('sha256').update(date+c.url).digest('hex')
          pool.push({...c,rank:(uk?'0':'1')+rank})
        }
        loaded++
      } catch { /* A missing registry shard must not block the daily scan. */ }
    }
  }
  if(!loaded) console.warn('::warning::Registry unavailable. Keeping existing boards.')
  const batch=pool.sort((a,b)=>a.rank.localeCompare(b.rank)).slice(0,80)
  const results=[]
  let index=0
  async function worker(){
    while(index<batch.length){
      const i=index++, c=batch[i]
      try { results[i]=await scan([c.id,c.ats,c.board]) } catch { /* Skip unavailable boards. */ }
      await pause(900)
    }
  }
  await Promise.all([worker(),worker(),worker()])
  const stamp=new Date().toISOString().replace(/\.\d{3}Z$/,'Z')
  let added=0
  for(const [i,c] of batch.entries()){
    if(!results[i] || added>=10 || known(companies,boards).has(key(c.name)) ||
       boards.some(b=>key(b[2])===key(c.board)) || companies.some(x=>x.id===c.id)) continue
    const entry=qualify(c,results[i],stamp)
    if(!entry) continue
    companies.push(entry)
    boards.push([c.id,c.ats,c.board])
    console.log('Added',c.id,c.url,entry.roles)
    added++
  }
  console.log(loaded,'registry files,',batch.length,'sampled,',results.filter(Boolean).length,'readable,',added,'added')
  if(!added) return
  writeFileSync('companies.json',JSON.stringify(companies,null,2)+'\n')
  writeFileSync('boards.json','[\n'+boards.map(b=>'  '+JSON.stringify(b)).join(',\n')+'\n]\n')
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await run()
