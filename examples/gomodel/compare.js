// A local demonstration. Only reads the two bundled fixture results.
import { readFileSync } from 'node:fs'
import { summarize, usd } from '../../cost.js'

const runs = JSON.parse(readFileSync(new URL('./observed.json', import.meta.url), 'utf8'))
const assumed = 'claude-haiku-4-5'
for (const run of runs) {
  const exact = summarize(run.steps)
  const scenario = summarize(run.steps, assumed)
  console.log('OpenCode', run.version)
  for (const {model,tokens} of run.steps) {
    console.log('  ',model.providerID,model.id,'input',tokens.input,'output',tokens.output)
  }
  console.log('Exact matches',exact.steps,'/ skipped providers',exact.omitted.provider)
  console.log('If every step used',assumed,usd(scenario.cost),'for',scenario.steps,'steps')
}
