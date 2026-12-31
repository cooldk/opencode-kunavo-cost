# Why a successful gateway request may count as zero steps

I operate Kunavo and used Codex to test the difference between a client selector and the model behind a gateway. From a checkout of the repository containing this example, run:

```sh
node examples/gomodel/compare.js
```

The demo reads only the bundled [synthetic records](observed.json). It does not open your sessions, read a key or call a service.

## Follow the name at each layer

| OpenCode selector | Provider saved by OpenCode | Model saved by OpenCode | Local upstream received |
| --- | --- | --- | --- |
| `gomodel/quick` | gomodel | quick | claude-haiku-4-5 |
| `gomodel/kunavo/claude-haiku-4-5` | gomodel | kunavo/claude-haiku-4-5 | claude-haiku-4-5 |

Both requests succeeded. Neither is recorded under provider ID `kunavo`, so the default estimate skips both. **Skipped means unpriced by the plugin. It does not establish a free call.** The first name is an alias. Even the second name cannot prove the provider that ultimately served a request.

Each simulated response reported seven input and two output tokens. For a what-if comparison only, applying Haiku 4.5 rates to both gives (14 × 0.70 + 4 × 3.50) / 1,000,000 = $0.0000238. On a supported TUI version, the quote command applies one rate card to **all** eligible loaded steps. A mixed session needs separate analysis. Inspect your gateway's routing and billing records before reconciling charges. Do not rename the provider to force an estimate.

## Scope

The official Linux arm64 CLIs for OpenCode 2.6.7 and 2.7.0 each made the two requests in an isolated container without external networking. A new GoModel 0.2.16 process with a two-ID allowlist sent them to a [loopback fixture](https://github.com/cooldk/kunavo-examples/tree/b509c2f5e16fc97c80414972f0ab440d5846abd9/gomodel/native) using temporary synthetic credentials. Both client selectors were mapped to the same gateway ID in this experiment. We checked the recorded selector, model ID and counters, then kept just the fields needed for the local calculation with normalized completion times. The records come from separate example requests.

This checks the pricing functions using recorded message fields. It does not certify the TUI plugin on OpenCode 2.7.0 or change the declared peer range. For a practical setup see [GoModel settings and the DeepChat model list](https://cooldk.github.io/kunavo-examples/gomodel/#deepchat).
