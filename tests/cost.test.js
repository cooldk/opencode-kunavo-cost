import test from "node:test"
import assert from "node:assert/strict"
import { price, summarize, describe, usd } from "../cost.js"
import { cards } from "../rates.js"

function usage(input = 1, read = 0, write = 0, output = 1, reasoning = 0) {
  return { input, output, reasoning, cache: { read, write } }
}
const model = "gpt-6-sol"
function step(tokens = usage()) {
  return { type: "assistant", time: { completed: 123 }, model: { providerID: "kunavo", id: model }, tokens }
}

test("a per-step tier includes both cache classes with a strict lower bound", () => {
  const base = price(model, usage(172000, 90000, 10000, 1900, 100))
  const high = price(model, usage(172001, 90000, 10000, 1900, 100))
  assert.equal(base.high, false)
  assert.equal(high.high, true)
  assert.equal(usd(base.cost), "$0.1628")
  assert.equal(usd(high.cost), "$0.3216016")
  assert.equal(high.generated, 2000)
  assert.equal(high.prompt, 272001)
})

test("two shorter prompts do not make a long request", () => {
  const report = summarize([step(usage(172000)), step(usage(172000))])
  assert.equal(report.steps, 2)
  assert.equal(report.high, 0)
  assert.equal(usd(report.cost), "$0.275208")
})

test("a separate 100k context tier is applied to the whole request", () => {
  const id = "claude-haiku-5-5"
  assert.equal(price(id, usage(75000, 25000)).high, false)
  assert.equal(price(id, usage(75000, 25000, 1)).high, true)
  assert.equal(price(id, usage(0, 0, 1, 0)).cost, 9n)
})

test("per-bucket fractional charges round up to the next 1e-8 USD", () => {
  assert.equal(usd(1n), "$0.00000001")
  assert.equal(usd(12345678900000000n), "$123456789.00")
  assert.equal(usd(123450000n), "$1.2345")
  assert.equal(usd(0n), "$0.00")
  assert.equal(price("gpt-6-luna", usage(1,1,1,1)).cost, 4n+1n+5n+20n)
})

test("never use the price for a different route implicitly", () => {
  const other = { ...step(), model: { id: model, providerID: "other" } }
  const unknown = { ...step(), model: { id: "gpt-6.sol", providerID: "kunavo" } }
  const r = summarize([other,unknown])
  assert.equal(r.steps,0)
  assert.equal(r.omitted.provider,1)
  assert.equal(r.omitted.model,1)
  const quoted = summarize([other,unknown],model)
  assert.equal(quoted.steps,2)
  assert.match(describe(quoted,model),/What if/)
  assert.throws(() => summarize([other],"__proto__"),RangeError)
  assert.equal(price("constructor", usage()).skip,"model")
})

test("insufficient data, failures and impossible counts remain visible", () => {
  const rows = [null,{type:"user"},{type:"compaction"},step(null),step({}),
    ...[-1, 0.01, "2", Infinity, NaN, null, undefined, Number.MAX_SAFE_INTEGER+1]
     .map(v=>step({...usage(),input:v})),
    step(usage(cards[model].context)),step(usage(1,1,1,cards[model].output+1)),
    {...step(), finish:"error"},{...step(), error:{}},{...step(),retry:{}},{...step(),time:{}}]
  const r = summarize(rows)
  assert.deepEqual(r.omitted,{ model:0, provider:0, tokens:10, limit:2, unfinished:4 })
  assert.equal(r.steps,0)
  assert.doesNotMatch(describe(r),/Estimate/)
})

test("inspect only usage metadata, ignore conversation content and stored credentials", () => {
  const msg=step()
  for(const name of ["content","credentialID","metadata","native"]) {
    Object.defineProperty(msg,name,{ get() { throw new Error("unexpected access") } })
  }
  assert.equal(summarize([msg]).steps,1)
})

test("catalog totals reconcile and each tier changes at exactly the stated boundary", () => {
  assert.equal(Object.keys(cards).length,23)
  for (const [id,card] of Object.entries(cards)) {
    for(const delta of [-1,0,1]) {
      const prompt=(card.above ?? 42000)+delta
      const q=price(id,usage(prompt-70,50,20,8,2))
      assert.equal(q.high,Boolean(card.high && delta===1))
      assert.equal(q.cost,q.regular+q.cached+q.generatedCost)
      assert.equal(q.prompt,prompt)
    }
  }
})
