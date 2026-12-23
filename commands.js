import { cards } from "./rates.js"
import { describe, summarize } from "./cost.js"

export function setup({ data, keymap, ui }) {
  const alert = message => ui.dialog.alert({ title: "Kunavo • step costs", message })
  async function show(compare) {
    const route = ui.router.current()
    if (route.type !== "session") return alert("Open a session to inspect its usage.")
    const id = route.sessionID
    let selected
    if (compare) {
      selected = await ui.dialog.select({
        title: "Reprice this session at one model's rates",
        placeholder: "Search models",
        options: Object.keys(cards).sort().map(value => ({ title: value, value }))
      })
      if (selected === undefined || ui.router.current().sessionID !== id) return
    }
    // The existing TUI store supplies the data. Never fetch, serialize or log a transcript.
    const rows = data.session.message.list(id)
    if (!Array.isArray(rows)) return alert("No session data available yet.")
    return alert(describe(summarize(rows, selected), selected))
  }
  keymap.layer(() => ({
    mode: "global",
    commands: [
      { id: "kunavo.cost", title: "Estimate Kunavo step costs", group: "Session", palette: true,
        slash: { name: "kunavo-cost" }, run: () => show(false) },
      { id: "kunavo.quote", title: "Reprice loaded steps with one Kunavo model", group: "Session", palette: true,
        slash: { name: "kunavo-quote" }, run: () => show(true) }
    ]
  }))
}
