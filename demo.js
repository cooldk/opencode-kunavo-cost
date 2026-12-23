import { describe, summarize } from "./cost.js"

function turn(input) {
  return {
    type: "assistant", time: { completed: 1 },
    model: { id: "gpt-6-sol", providerID: "kunavo" },
    tokens: { input, output: 1900, reasoning: 100, cache: { read: 100000, write: 0 } }
  }
}
console.log(describe(summarize([turn(172000), turn(172001)])))
