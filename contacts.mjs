import {readFileSync,writeFileSync,existsSync} from 'node:fs'

const alias=/(?<![\w.+%'-])(?:careers|jobs|talent|earlycareers|graduates|recruitment|recruiting|hiring|talentacquisition)@([a-z0-9-]+)\.(?:com|org|co\.uk|org\.uk|uk|io|ai|net|co)(?![\w-]|\.[a-z])/gi
const restricted=/adjustment|disabilit|accessibility|accommodation|privacy|delete|remov|fraud|scam|impersonat|unsubscribe|security|complaint|no (?:cv|application)|do not|don.t|cannot|can.t|not accept|only for|technical (?:issues|support)/i
export function inbox(text,brand){
  const plain=String(text??'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<[^>]*>/g,' ')
    .replace(/&(?:amp;)?nbsp;/g,' ').replace(/\s+/g,' ')
  const key=brand.toLowerCase().replace(/[^a-z0-9]/g,'')
  for(const match of plain.matchAll(alias)){
    const domain=match[1].toLowerCase().replaceAll('-','')
    if(domain.length<4 || key.replace(/\d+$/, '')!==domain && key!==domain) continue
    const before=plain.slice(Math.max(0,match.index-155),match.index)
    const around=plain.slice(Math.max(0,match.index-240),match.index+match[0].length+105)
    if(restricted.test(around) || !/\b(questions?|queries|enquiries|inquiries|further information)\b/i.test(before) ||
      !/\b(contact|email|reach out|write to|get in touch)\b/i.test(before)) continue
    return match[0].toLowerCase()
  }
}
export function collect(results,previous,stamp){
  const entries=new Map()
  for(const {board:[company],result} of results){
    for(const {email,source,title} of result?.contacts??[]){
      if(!result.jobs.some(j=>j.url===source && j.title===title)) continue
      const key=company+'/'+email
      if(entries.has(key)) continue
      const old=previous.find(c=>c.email===email && c.company===company)
      entries.set(key,{company,email,source,title,addedAt:old?.addedAt??stamp,checkedAt:stamp})
    }
  }
  return [...entries.values()].sort((a,b)=>a.company.localeCompare(b.company))
}
export function writeContacts(results,companies,stamp,displayTime,escape){
  const old=existsSync('contacts.json')?JSON.parse(readFileSync('contacts.json','utf8')).contacts:[]
  const contacts=collect(results,old,stamp)
  const lines=['# Hiring teams','','**Updated '+displayTime(stamp)+'** · '+contacts.length+' shared inboxes','',
    'Check the linked advert before using an inbox. It may only cover that role.','',
    '| Added (UTC) | Employer | Hiring enquiries | Source |','| --- | --- | --- | --- |']
  for(const c of contacts) lines.push('| '+displayTime(c.addedAt).slice(0,16)+' | '+escape(companies.get(c.company).name)+' | '+c.email+' | ['+escape(c.title)+'](<'+c.source+'>) |')
  lines.push('','[Jobs](JOBS.md) · [JSON](contacts.json)')
  writeFileSync('contacts.json',JSON.stringify({updatedAt:stamp,contacts},null,2)+'\n')
  writeFileSync('CONTACTS.md',lines.join('\n')+'\n')
}
