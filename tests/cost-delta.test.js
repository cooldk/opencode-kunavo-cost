import test from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { price } from "../cost.js"
import { cards } from "../rates.js"
import { compare } from "../agent-plugins/opencode-cost-delta/skills/opencode-cost-delta/scripts/compare.mjs"

const sol = "gpt-6-sol"
const haiku = "claude-haiku-5-5"
const before = [172000, 100000, 0, 1900, 100]
const after = [172000, 100001, 0, 1900, 100]
const empty = [0, 0, 0, 0, 0]
const units = value => BigInt(value.replace(".", ""))
const total = items => Object.values(items).reduce((s, v) => s + units(v), 0n)

function original(model, [input, read, write, output, reasoning]) {
  return price(model, { input, output, reasoning, cache: { read, write } })
}

test("one extra cached input reprices all buckets, including output", () => {
  const x = compare(sol, before, after)
  assert.deepEqual(x.before, { prompt: 272000, tier: "base", usd: "0.15360000" })
  assert.deepEqual(x.after, { prompt: 272001, tier: "high", usd: "0.30320016" })
  assert.equal(x.countChangeUsd, "0.00000008")
  assert.equal(x.tierChangeUsd, "0.14960008")
  assert.equal(x.netChangeUsd, "0.14960016")
  assert.equal(x.byBucketUsd.tier.generated, "0.00400000")
  const reverse = compare(sol, after, before)
  assert.equal(reverse.netChangeUsd, "-0.14960016")
  assert.equal(reverse.countChangeUsd, "-0.00000016")
  assert.equal(reverse.tierChangeUsd, "-0.14960000")
})

test("replacing fresh input and moving reasoning between output buckets keeps the base tier", () => {
  const x = compare(sol, before, [171999, 100001, 0, 1250, 750])
  assert.equal(x.after.tier, "base")
  assert.equal(x.byBucketUsd.counts.generated, "0.00000000")
  assert.equal(x.tierChangeUsd, "0.00000000")
  assert.equal(x.netChangeUsd, "-0.00000072")
})

test("ceil rounding is per bucket and takes place before subtraction", () => {
  const a = [0, 1, 1, 0, 0]
  assert.equal(compare(haiku, empty, a).netChangeUsd, "0.00000010")
  assert.equal(compare(haiku, a, [0, 1, 2, 0, 0]).netChangeUsd, "0.00000009")
  assert.equal(compare(haiku, empty, empty).netChangeUsd, "0.00000000")
  assert.equal(compare(haiku, [0, 3, 0, 0, 0], [0, 4, 0, 0, 0]).countChangeUsd, "0.00000000")
})

test("all three rate cards agree with the original step calculator at boundaries and in both directions", () => {
  for (const model of [sol, "gpt-6-2-sol", haiku]) {
    const { above, context, output } = cards[model]
    const cases = [empty, [1,1,1,1,1], [above,0,0,2,1], [0,above,0,9,3], [0,0,above,1,0],
      [above,0,1,1,1], [1,above,0,1,9], [0,0,above+1,0,1], [context-output,0,0,0,output],
      [0,context-output-25,25,output,0], [0,0,context,0,0]]
    for (const a of cases) for (const b of cases) {
      const x = compare(model, a, b)
      const old = original(model, a)
      const next = original(model, b)
      assert.equal(units(x.before.usd), old.cost)
      assert.equal(units(x.after.usd), next.cost)
      assert.equal(x.before.tier === "high", old.high)
      assert.equal(x.after.tier === "high", next.high)
      assert.equal(units(x.netChangeUsd), next.cost - old.cost)
      assert.equal(total(x.byBucketUsd.counts), units(x.countChangeUsd))
      assert.equal(total(x.byBucketUsd.tier), units(x.tierChangeUsd))
      assert.equal(units(x.countChangeUsd) + units(x.tierChangeUsd), units(x.netChangeUsd))
      assert.equal(units(x.afterAtBeforeRatesUsd) - old.cost, units(x.countChangeUsd))
    }
  }
})

test("unknown IDs, absent counters, over-limit steps and malformed counts are refused", () => {
  for (const name of ["constructor", "__proto__", "gpt-6-luna", "kunavo/gpt-6-sol", null])
    assert.throws(() => compare(name, before, after), RangeError)
  for (const bad of [[1,,0,1,3], [0], null, [1,1,1,1,1,1], [undefined,0,0,0,0],
    [null,1,1,1,1], [1,"2",3,4,5], [1,1,1,-1,0], [1,0.1,1,1,1], [1,1,1,128000,1],
    [1050000,0,0,0,1], [0,0,Number.MAX_SAFE_INTEGER+1,1,0], [0,0,Infinity,0,0]]) {
    assert.throws(() => compare(sol, bad, after), RangeError)
    assert.throws(() => compare(sol, before, bad), RangeError)
  }
})

test("the CLI accepts an explicit zero and never echoes rejected input", () => {
  const cli = fileURLToPath(new URL("../agent-plugins/opencode-cost-delta/skills/opencode-cost-delta/scripts/compare.mjs", import.meta.url))
  const run = args => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", env: {} })
  const ok = run([sol, before.join(), after.join()])
  assert.equal(ok.status, 0)
  assert.equal(JSON.parse(ok.stdout).netChangeUsd, "0.14960016")
  for (const args of [[sol, "1,2,3,4", empty.join()], [sol, " 0,0,0,0,0", empty.join()], [sol, "0,0,0,0,0"],
    [sol, "sample-private-text", empty.join()], ["sample-private-text", before.join(), after.join()]]) {
    const bad = run(args)
    assert.equal(bad.status, 1)
    assert.equal(bad.stdout, "")
    assert.ok(!bad.stderr.includes("sample-private-text"))
  }
})
