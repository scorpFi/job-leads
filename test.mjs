import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

function run(...args) {
  const r = spawnSync(process.execPath, ['jobs.mjs', ...args], { encoding:'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout
}
console.log(run('validate').trim())
const companies = JSON.parse(readFileSync('companies.json'))
const leads = JSON.parse(readFileSync('leads.json'))
const first = leads[0]
const matches = JSON.parse(run('search', first.company, '--leads', '--json', '--limit', String(companies.length)))
assert(matches.some(c => c.id === first.company && c.leads.includes(first.role)))
assert(matches.every(c => c.leads.length))
assert.equal(JSON.parse(run('next','--limit','1','--json')).length, 1)
assert.deepEqual(JSON.parse(run('search','__missing__','--json')), [])
console.log('Search, leads and queue passed')
