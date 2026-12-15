import { current, displayTime } from './refresh.mjs'
import { readFileSync, appendFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { strict as assert } from 'node:assert'

const root = fileURLToPath(new URL('.', import.meta.url))
const load = file => JSON.parse(readFileSync(join(root, file), 'utf8'))
const companies = load('companies.json')
const leads = load('leads.json')
const contacts = load('contacts.json').contacts
const ids = new Set(), names = new Set(), targets = new Set()
const today = new Date().toISOString().slice(0, 10)
function validDate(value) {
  return /^\d{4}-\d\d-\d\d$/.test(value) && value <= today &&
    !isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value)
}
function link(value) {
  const u = new URL(value)
  assert(u.protocol === 'https:' && u.hostname.includes('.') && !u.username && !u.password &&
    !/\s|\\|@|linkedin\.com\/in\/|[?&](token|key|email|signature|session)=/i.test(value), 'Use a public HTTPS link')
}
function fields(row, keys) {
  assert.deepEqual(Object.keys(row).sort(), keys.split(' ').sort())
  for (const [key, value] of Object.entries(row)) {
    if (key === 'checked' && value === null) continue
    assert(typeof value === 'string' && value.trim() && value.trim() === value &&
      !/[\x00-\x1f@]|\/Users\/|\/home\/|linkedin\.com\/in\//i.test(value), 'Invalid public field in ' + (row.id || row.company))
  }
}
assert(companies.length && leads.length)
for (const row of companies) {
  const discovered=row.source==='discovered'
  fields(row, 'id name sector source url roles checked'+(discovered?' addedAt evidence':''))
  if(discovered){
    link(row.evidence)
    assert(new URL(row.evidence).origin===new URL(row.url).origin)
    assert(new Date(row.addedAt).toISOString().replace('.000Z','Z')===row.addedAt)
  }
  assert(/^[a-z0-9-]+$/.test(row.id) && !ids.has(row.id), row.id)
  assert(!names.has(row.name.toLowerCase()), row.name)
  ids.add(row.id)
  names.add(row.name.toLowerCase())
  assert(['core-uk','trackr','online-specialist','community','discovered'].includes(row.source))
  assert(row.checked === null || validDate(row.checked))
  link(row.url)
}
for (const row of leads) {
  fields(row, 'company role addedAt')
  assert(new Date(row.addedAt).toISOString().replace('.000Z','Z') === row.addedAt)
  const key = row.company + '/' + row.role.toLowerCase()
  assert(ids.has(row.company) && !targets.has(key), key)
  targets.add(key)
}

const [command = 'help', ...args] = process.argv.slice(2)
const local = join(root, '.local')
const log = join(local, 'checks.jsonl')
const usage = `node jobs.mjs validate
node jobs.mjs contacts [words] [--json]
node jobs.mjs live [words] [--limit 10] [--json]
node jobs.mjs search [words] [--leads] [--limit 10] [--json]
node jobs.mjs next [words] [--leads] [--limit 10] [--json]
node jobs.mjs record COMPANY_ID open|none|uncertain PUBLIC_HTTPS_URL`
function run() {
  if (command === 'help') return console.log(usage)
  if (command === 'validate') return console.log(ids.size + ' companies, ' + targets.size + ' role leads valid')
  if (command === 'record') {
    const [id, result, url] = args
    assert(args.length === 3 && ids.has(id) && ['open','none','uncertain'].includes(result), usage)
    link(url)
    mkdirSync(local, { recursive:true, mode:0o700 })
    appendFileSync(log, JSON.stringify({id, result, url, date:today}) + '\n', {mode:0o600})
    return console.log('Saved locally for ' + id)
  }
  assert(['search','next','live','contacts'].includes(command), usage)
  const words = []
  let limit = 10, json = false, onlyLeads = false
  while (args.length) {
    const arg = args.shift()
    if (arg === '--limit') limit = Number(args.shift())
    else if (arg === '--leads') onlyLeads = true
    else if (arg === '--json') json = true
    else {
      assert(!arg.startsWith('--'), usage)
      words.push(...arg.toLowerCase().split(/\s+/))
    }
  }
  assert(Number.isSafeInteger(limit) && limit > 0, usage)
  if(command==='contacts'){
    const matches=contacts.map(c=>({...c,name:companies.find(x=>x.id===c.company)?.name}))
      .filter(c=>words.every(w=>[c.company,c.name,c.title].join(' ').toLowerCase().includes(w))).slice(0,limit)
    if(json) return console.log(JSON.stringify(matches,null,2))
    console.log('Check the linked advert before using a shared inbox.')
    for(const c of matches) console.log('Added', displayTime(c.addedAt), c.name, c.email, c.title, c.source)
    return
  }
  const snapshot = load('daily.json')
  const live = current(snapshot.feeds)
  if (command === 'live') {
    const matches = live.map(j => ({...j, name: companies.find(c=>c.id===j.company)?.name, asOf:snapshot.date, updatedAt:snapshot.updatedAt}))
      .filter(j => words.every(w => [j.company,j.name,j.location,j.title].join(' ').toLowerCase().includes(w)))
      .filter(j => !onlyLeads || leads.some(l=>l.company===j.company)).slice(0,limit)
    if (json) return console.log(JSON.stringify(matches,null,2))
    console.log('Updated', displayTime(snapshot.updatedAt), '· Verify leads with the employer.')
    for(const j of matches) console.log('Added', displayTime(j.addedAt), j.name, j.title, j.location, j.url)
    return
  }
  const history = new Map()
  if (existsSync(log)) {
    for (const line of readFileSync(log,'utf8').split('\n').filter(Boolean)) {
      const entry = JSON.parse(line)
      history.set(entry.id, entry)
    }
  }
  const rows = companies.map(c => ({
    ...c, leads:leads.filter(l => l.company === c.id).map(l => l.role),
    contacts:contacts.filter(l=>l.company===c.id),
    roleLeads:leads.filter(l => l.company === c.id),
    daily: {date:snapshot.date, updatedAt:snapshot.updatedAt, feeds:snapshot.feeds.filter(f=>f.company===c.id).map(f=>f.status),
      matches:live.filter(j=>j.company===c.id).length},
    lastCheck:history.get(c.id) || null
  })).filter(c => {
    const text = [c.id,c.name,c.roles,c.sector,c.source,...c.leads].join(' ').toLowerCase()
    return (!onlyLeads || c.leads.length) && words.every(w => text.includes(w))
  })
  if (command === 'next') {
    const date = c => c.lastCheck?.date || ''
    rows.sort((a,b) => date(a).localeCompare(date(b)))
  }
  const batch = rows.slice(0,limit)
  if (json) return console.log(JSON.stringify(batch,null,2))
  console.log('Showing ' + batch.length + ' of ' + rows.length)
  for (const c of batch) {
    console.log('\n' + c.name + ' (' + c.id + ') · ' + c.sector)
    console.log(c.roles + '\n' + c.source + ' · ' + c.url)
    for (const contact of c.contacts) console.log('Hiring enquiries',contact.email,contact.source)
    for (const l of c.roleLeads) console.log('Added', displayTime(l.addedAt), l.role)
    if (c.addedAt) console.log('Added',displayTime(c.addedAt),c.evidence)
    if (c.daily.feeds.length) console.log('Daily matches', c.daily.matches, displayTime(c.daily.updatedAt), c.daily.feeds.join(', '))
    if (c.lastCheck) console.log('Previous check ' + [c.lastCheck.date,c.lastCheck.result,c.lastCheck.url].join(' · '))
  }
}
try { run() } catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
