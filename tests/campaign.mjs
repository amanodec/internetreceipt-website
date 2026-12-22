// Run with Node 24 from the repository root. The collector runs in memory.
import assert from 'node:assert/strict'
import { build } from 'vite'
import { readCampaign, entryPoint } from '../src/campaign.ts'

const campaign = { utm_source: 'instagram', utm_medium: 'organic_social', utm_campaign: 'night_owl_reel' }
const query = new URLSearchParams(campaign)
assert.deepEqual(readCampaign(query), campaign)
for (const key of Object.keys(campaign)) {
  for (const value of ['', '5551234567', 'id999', 'name@example.org', 'example.org/path', 'x'.repeat(512), 'launch\n', '%40', '🔒', '__proto__']) {
    const invalid = new URLSearchParams(query)
    invalid.set(key, value)
    assert.equal(readCampaign(invalid), undefined)
  }
  const missing = new URLSearchParams(query)
  missing.delete(key)
  assert.equal(readCampaign(missing), undefined)
  assert.equal(readCampaign(new URLSearchParams(query + '&' + key + '=' + campaign[key])), undefined)
}
assert.equal(entryPoint(new URLSearchParams('src=handoff')), 'handoff')
for (const input of ['src=name%40example.org', 'src=handoff&src=direct', 'src=123456', 'src=quiz_owl']) {
  assert.equal(entryPoint(new URLSearchParams(input)), 'direct')
}

const { output } = await build({
  configFile: false, logLevel: 'silent', build: { ssr: 'functions/api/e.ts', write: false },
})
export const { onRequestPost } = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'))
const rows = []
const env = { VITE_ENABLE_METRICS: '1', ANALYTICS: { writeDataPoint: row => rows.push(row) } }
const event = { e: 'page_view', r: '/get', d: 'ig_ios', s: 'handoff', campaign }
async function submit(body, settings = env, origin = 'https://site.test') {
  const request = new Request('https://site.test/api/e', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify(body),
  })
  return (await onRequestPost({ request, env: settings })).status
}
assert.equal(await submit(event, {}), 404)
assert.equal(await submit(event, { VITE_ENABLE_METRICS: '1' }), 503)
assert.equal(await submit(event, env, 'https://other.test'), 400)
for (const change of [
  { answers: [1, 2] }, { g: 'owl' }, { s: 'from_owl' }, { r: '/get?guess=owl' },
  { d: 'name@example.org' }, { s: '5551234567' }, { campaign: { ...campaign, uid: 'id' } },
  { campaign: { ...campaign, utm_source: ['instagram'] } }, { campaign: { ...campaign, utm_campaign: 'name@example.org' } },
]) assert.equal(await submit({ ...event, ...change }), 400)
assert.equal(rows.length, 0)
assert.equal(await submit(event), 204)
assert.deepEqual(rows[0].blobs, ['page_view', '/get', 'ig_ios', '', 'handoff', ...Object.values(campaign)])
assert.equal(await submit({ ...event, campaign: undefined }), 204)
assert.deepEqual(rows[1].blobs.slice(5), ['', '', ''])
console.log('Campaign validation and Pages collector passed')
