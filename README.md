# Kunavo Cost for OpenCode

See when a long prompt changes the price of a whole model call. Two local commands in the OpenCode terminal show how much each token class contributes and let you try a second rate card on the same token counts.

[Try three synthetic requests in your browser](https://cooldk.github.io/kunavo-examples/opencode/cache/) · [简体中文](README.zh-CN.md) · [How the calculation works](#how-the-calculation-works) · [Local verification](#local-verification)

```text
Kunavo • step costs
Provider ID • kunavo
Estimate  $0.3032016  /  1 step
Long context  1  /  1

Fresh input    172001   $0.2752016
Cache R/W      100000 / 0   $0.016
Output incl. reasoning  2000   $0.012

Loaded assistant steps • standard writes
Excludes compaction and background calls
Local rates 2026-12-23 • estimate only
```

[Explain a change between two steps](agent-plugins/opencode-cost-delta/README.md) with a separate offline calculator. It splits the USD difference into token-count changes and whole-step repricing. No installation or key is required when running the example with Node.js 22 or later.

## Does a quote mean I can run that model?

A quote replays recorded token counts against a local price. On December 28, 2026, 22 of the 23 bundled rate cards matched the [public chat catalog](https://kunavo.com/pricing.json), including the input, output, cache and long-context rates and token limits. The extra card was [GPT-6 Luna](https://kunavo.com/models/gpt-6-luna), which Kunavo listed as paused. It stays in v0.1.0 for historical comparisons. Check the live catalog before choosing a model for a new session.

A funded wallet can still have a paused key. [Try the $0 key example](https://cooldk.github.io/kunavo-examples/balance/?lang=en&example=paused#claudebar) before topping up. For a worked example of how cache reads affect one step, see the [OSSDrop walkthrough](https://ossdrop.com/blog/opencode-cache-read-cost-estimate) by Kunavo.

## Install

Tested in OpenCode 2.6.7 on macOS ARM64. This is a TUI-only plugin. The CLI provides the plugin SDK. You do not need an API key to inspect existing messages.

1. Review the code and clone this release into the global config directory. The command below assumes a POSIX shell.

   ```sh
   git clone --branch v0.1.0 --depth 1 https://github.com/cooldk/opencode-kunavo-cost.git \
     "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/opencode-kunavo-cost"
   ```

2. Add the relative path to the `plugins` array of `cli.json` in the same config directory. Keep your existing entries and settings.

   ```json
   {
     "plugins": ["./opencode-kunavo-cost"]
   }
   ```

3. Restart the terminal UI and open a session. Wait for startup to finish. Open the command palette and search for **Kunavo**. If the commands are missing, check the directory and [CLI plugin configuration](https://opencode.ai/docs/cli/plugins) before proceeding. Sending an unrecognized slash command as a prompt can start a paid request.

To uninstall, remove the entry, restart OpenCode and remove the cloned directory. No install script or package manager is required.

## A successful GoModel request shows zero matching steps

Run `node examples/gomodel/compare.js` from this checkout. In [two local CLI replays](examples/gomodel/), both the short alias and the fully qualified model used provider ID `gomodel`. The default calculation skipped both. The model name alone cannot identify the service that billed you. [Check the upstream model and gateway prefix](https://kunavo.com/docs/integrations/gomodel?utm_source=github.com&utm_medium=referral&utm_campaign=oc_gm_compare_1839&utm_content=en) before comparing a quote.

## Which command should I use?

| Command | Scope |
| --- | --- |
| `/kunavo-cost` | Counts completed assistant steps with provider ID `kunavo` and an exact catalog model ID. Unknown names and provider aliases are skipped. |
| `/kunavo-quote` | Choose one of 23 models to simulate its rates across the loaded steps, including steps from other providers. It keeps the recorded counts and never switches the active model. |

The plugin reads only the current TUI's loaded message list on demand. It does not access message text, tool arguments, credentials or your environment. It makes no HTTP requests, writes no session data and sends no prompt. OpenCode itself and other plugins have their own behavior.

## How the calculation works

The [bundled price snapshot](rates.js) comes from the [public Kunavo catalog](https://kunavo.com/pricing.json) on 2026-12-23. Prices are fixed in this version.

- OpenCode 2 reports separate buckets. Each assistant step's full input is fresh input plus cache reads plus cache writes. Generated tokens include output and reasoning.
- Compare the full input of **each step** to the model's threshold. At exactly 272,000 input tokens, GPT-6 Sol uses its base rates. At 272,001 it applies the higher rates to the whole step, including cache and output. Combining short calls before selecting a tier can overstate the cost.
- Multiply each billable bucket by its USD rate per million tokens and round up to the next 0.00000001 USD before summing. Calculations use integer arithmetic.
- Use the standard write rate. The counters do not identify cache TTL. A quote with a different model assumes the same tokenizer results and cache behavior. Actual bills can differ with prices, discounts, cache retention or account settings.

Only completed assistant steps with usable counts are eligible. Errors, retries, incomplete messages, unknown models and steps above the selected limits are shown as skipped. Compactions, background title calls, other sessions and anything outside the current loaded history are excluded. Use the provider's usage records for reconciliation.

## What if a cache hit crosses the threshold?

With 172,000 fresh tokens and 100,000 cached reads, add one more cached read. Now replace a fresh token instead. These changes affect total input differently. The [offline experiment](https://github.com/cooldk/kunavo-examples/tree/1038d873ce3416652116e73e2793244d7ed8fefb/docs/opencode/cache) uses this release’s calculator and exports the three estimates as CSV. Its tests pin the source files by their hashes. Unlike a live run, you can vary the counters without relying on a particular tokenizer or cache block size.

## Local verification

Run these commands in the checkout with Node.js 22 or later. Both work offline.

```sh
node --test tests/*.test.js
node demo.js
```

The demo compares two synthetic steps with 100,000 cached reads each. Only the second step crosses the threshold. The combined estimate is **$0.4568016**. The tests also cover missing counts, cache writes, cancellation and sessions that change while the picker is open.

In a sandboxed OpenCode 2.6.7 terminal, a local mock returned a single step with 272,001 prompt tokens, 100,000 cache reads and 2,000 generated tokens including 100 reasoning tokens. Both commands showed the example estimate above when using GPT-6 Sol. The mock saw one model request to create the fixture and zero additional requests while inspecting it.

## About

Maintained by the operator of Kunavo with Codex assistance. The plugin is MIT licensed. Kunavo model calls are paid. For actual gateway configuration, see [Connect OpenCode to Kunavo](https://kunavo.com/docs/integrations/opencode?utm_source=github&utm_medium=referral&utm_campaign=oc_cost_2044). This optional documentation link includes campaign parameters. The plugin never opens it.
