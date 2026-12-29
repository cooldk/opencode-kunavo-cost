// Exact USD at the snapshot's 10^-8 scale. Inputs are two completed
// assistant steps, with separate fresh, read, write, output and reasoning counts.
import { pathToFileURL } from "node:url"

// Kunavo rates from the 2026-12-23 snapshot. Whole units per million
// tokens, in order: fresh input, cache read, standard write, generated.
const sol = read => ({
  context: 1_050_000, above: 272_000,
  base: [80_000_000n, read, 100_000_000n, 400_000_000n],
  high: [160_000_000n, read * 2n, 200_000_000n, 600_000_000n]
})
const cards = {
  "gpt-6-sol": sol(8_000_000n),
  "gpt-6-2-sol": sol(4_000_000n),
  "claude-haiku-5-5": {
    context: 1_000_000, above: 100_000,
    base: [7_000_000n, 700_000n, 8_750_000n, 35_000_000n],
    high: [35_000_000n, 3_500_000n, 43_750_000n, 175_000_000n]
  }
}
const names = ["fresh", "read", "write", "generated"]
const scale = 100_000_000n
const usd = value => {
  const n = value < 0n ? -value : value
  return (value < 0n ? "-" : "") + n / scale + "." + String(n % scale).padStart(8, "0")
}

function step(values, card) {
  if (!Array.isArray(values) || values.length !== 5 ||
      !Array.from(values).every(n => Number.isSafeInteger(n) && n >= 0)) {
    throw RangeError("Supply five non-negative integer counters per step")
  }
  const [fresh, read, write, output, reasoning] = values
  const prompt = fresh + read + write
  const generated = output + reasoning
  if (generated > 128_000 || prompt + generated > card.context) {
    throw RangeError("Step exceeds the snapshot's output or context limit")
  }
  return { counts: [fresh, read, write, generated], prompt, tier: prompt > card.above ? "high" : "base" }
}

// Round each complete bucket upward before taking differences.
function charge(counts, rates) {
  return counts.map((n, i) => (BigInt(n) * rates[i] + 999_999n) / 1_000_000n)
}
const sum = costs => costs.reduce((a, b) => a + b, 0n)
const changes = (from, to) => Object.fromEntries(names.map((name, i) => [name, usd(to[i] - from[i])]))

export function compare(model, before, after) {
  if (typeof model !== "string" || !Object.hasOwn(cards, model)) {
    throw RangeError("Choose gpt-6-sol, gpt-6-2-sol or claude-haiku-5-5")
  }
  const card = cards[model]
  const a = step(before, card)
  const b = step(after, card)
  const old = charge(a.counts, card[a.tier])
  const fixed = charge(b.counts, card[a.tier])
  const current = charge(b.counts, card[b.tier])
  return {
    model, snapshot: "2026-12-23", threshold: card.above,
    before: { prompt: a.prompt, tier: a.tier, usd: usd(sum(old)) },
    after: { prompt: b.prompt, tier: b.tier, usd: usd(sum(current)) },
    afterAtBeforeRatesUsd: usd(sum(fixed)),
    countChangeUsd: usd(sum(fixed) - sum(old)),
    tierChangeUsd: usd(sum(current) - sum(fixed)),
    netChangeUsd: usd(sum(current) - sum(old)),
    byBucketUsd: { counts: changes(old, fixed), tier: changes(fixed, current) }
  }
}

function parse(text) {
  if (!/^(?:0|[1-9]\d{0,6})(?:,(?:0|[1-9]\d{0,6})){4}$/.test(text)) {
    throw RangeError("Expected fresh,read,write,output,reasoning")
  }
  return text.split(",").map(Number)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 5) throw RangeError("Usage: node compare.mjs MODEL BEFORE AFTER")
    const [, , model, before, after] = process.argv
    console.log(JSON.stringify(compare(model, parse(before), parse(after)), null, 2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
