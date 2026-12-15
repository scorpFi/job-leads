import assert from 'node:assert/strict'
import {candidate,qualify} from './discover.mjs'
import {inbox,collect} from './contacts.mjs'
import companies from './companies.json' with {type:'json'}
import boards from './boards.json' with {type:'json'}
import snapshot from './daily.json' with {type:'json'}
import directory from './contacts.json' with {type:'json'}

const sample={name:'Sampleton Ltd',ats:'ashby',board:'sampleton',careers_url:'https://jobs.ashbyhq.com/sampleton'}
const c=candidate(sample,new Set())
assert(c)
assert(!candidate(sample,new Set(['sampleton'])))
assert(!candidate({...sample,board:'../other'},new Set()))
assert(!candidate({...sample,careers_url:'https://example.org'},new Set()))
const stamp='2026-12-15T06:18:00Z'
const j={title:'Graduate Analyst',url:c.url+'/123',location:'London, UK'}
assert(qualify(c,{jobs:[j]},stamp))
assert(!qualify(c,{jobs:[{...j,location:'New York'}]},stamp))
assert(!qualify(c,{jobs:[{...j,url:'https://jobs.ashbyhq.com/other/1'}]},stamp))
assert(!qualify(c,{jobs:[]},stamp))
const email='careers@sampleton.co.uk'
const ask='For questions, contact us at '
assert.equal(inbox(ask+email,'sampleton'),email)
for(const bad of ['alex.'+email,'alex@sampleton.co.uk','jobs@outside.com',email+' for technical support',email+' for adjustments']) assert(!inbox(ask+bad,'sampleton'))
assert(!inbox('To remove your CV contact '+email,'sampleton'))
const row={board:['sampleton'],result:{jobs:[j],contacts:[{email,title:j.title,source:j.url}]}}
const first=collect([row,row],[],stamp)
assert.equal(first.length,1)
assert.equal(collect([row],first,'2026-12-16T06:18:00Z')[0].addedAt,stamp)
assert.deepEqual(collect([],first,stamp),[])
for(const company of companies.filter(c=>c.source==='discovered')){
  assert(boards.some(b=>b[0]===company.id))
}
for(const contact of directory.contacts){
  assert.equal(contact.checkedAt,directory.updatedAt)
  assert(contact.addedAt<=contact.checkedAt)
  const feed=snapshot.feeds.find(f=>f.company===contact.company && f.status!=='unavailable' &&
    f.jobs.some(j=>j.url===contact.source && j.title===contact.title))
  assert(feed)
  assert.equal(inbox(ask+contact.email,feed.slug),contact.email)
}
console.log('Discovery, shared inboxes and evidence checks passed')
