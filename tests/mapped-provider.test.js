import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { summarize, usd } from '../cost.js'

const runs=JSON.parse(readFileSync(new URL('../examples/gomodel/observed.json',import.meta.url),'utf8'))
for (const {version,steps} of runs) {
  test('GoModel selectors are not first-party provider records in OpenCode '+version,()=>{
    assert.equal(steps.length,2)
    assert.deepEqual(steps.map(s=>s.model.providerID),['gomodel','gomodel'])
    assert.deepEqual(steps.map(s=>s.model.id),['quick','kunavo/claude-haiku-4-5'])
    const direct=summarize(steps)
    assert.equal(direct.steps,0)
    assert.equal(direct.omitted.provider,2)
    const scenario=summarize(steps,'claude-haiku-4-5')
    assert.equal(scenario.steps,2)
    assert.equal(usd(scenario.cost),'$0.0000238')
    assert.equal(summarize(steps).omitted.provider,2)
  })
}
test('a provider prefix in the model ID cannot establish the origin of a bill',()=>{
  const base=runs[0].steps[1]
  const custom={...base,model:{...base.model,providerID:'custom-proxy'}}
  const direct={...base,model:{providerID:'kunavo',id:'claude-haiku-4-5'}}
  const result=summarize([custom,direct])
  assert.equal(result.steps,1)
  assert.equal(result.omitted.provider,1)
  assert.equal(usd(result.cost),'$0.0000119')
})
