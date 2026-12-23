import test from "node:test"
import assert from "node:assert/strict"
import { setup } from "../commands.js"

function harness(type = "session") {
  const seen = { route: {type,sessionID:"s"},out:[],reads:0 }
  const dialog = {
    async alert(data){seen.out.push(data)},
    async select({options}) { assert.equal(options.length,23);return seen.selection }
  }
  const ui = {dialog, router:{current:()=>seen.route}}
  const message = {list(id) {
    seen.reads++
    assert.equal(id,"s")
    return [{type:"assistant",model:{id:"gpt-6-sol",providerID:"kunavo"},time:{completed:1},
      tokens:{input:172001,output:1900,reasoning:100,cache:{read:100000,write:0}}}]
  }}
  setup({ui,keymap:{layer(get) {
    const layer=get()
    assert.equal(layer.mode,"global")
    for (const item of layer.commands) {
      assert.equal(item.palette,true)
      seen[item.slash.name]=item.run
    }
  }},data:{session:{message}}})
  return seen
}

test("cost command reads the active session once", async () => {
  const f=harness()
  await f["kunavo-cost"]()
  assert.equal(f.reads,1)
  assert.match(f.out[0].message,/Estimate  \$0\.3032016/)
})

test("no session means no read", async () => {
  const f=harness("home")
  await f["kunavo-quote"]()
  assert.equal(f.reads,0)
  assert.match(f.out[0].message,/Open a session/)
})

test("cancel or switch to another session without reading data",async () => {
  const f=harness()
  await f["kunavo-quote"]()
  f.selection="gpt-6-sol"
  const wait=f["kunavo-quote"]()
  f.route={type:"session",sessionID:"next"}
  await wait
  assert.equal(f.reads,0)
  assert.deepEqual(f.out,[])
})

test("quote explicitly applies a different rate card",async () => {
  const f=harness()
  f.selection="gpt-6-luna"
  await f["kunavo-quote"]()
  assert.match(f.out[0].message,/What if • gpt-6-luna/)
  assert.match(f.out[0].message,/\$0\.01516008/)
})
