---
name: opencode-cost-delta
description: Explain a cost increase or decrease between two completed OpenCode assistant steps on the same supported model. Separate changed token counts from crossing a long-context threshold with frozen Kunavo rates.
---

## Get comparable inputs

Use only counters supplied for this comparison. Ask for the model ID and these five disjoint non-negative integer counts for each step, in order.

1. Fresh input, excluding cache reads and writes
2. Cache read
3. Cache write, priced as a standard write
4. Visible output, excluding reasoning
5. Reasoning

Use the OpenCode step fields `input`, `cache.read`, `cache.write`, `output`, `reasoning`. A raw provider's prompt or completion counter can include other buckets. Ask which counts overlap before converting such data. Keep a missing value unknown. Accept an explicit zero when the measurement is known.

Compare one finished, successful step with another. For a session total or a model switch, ask for a like-for-like pair first. Skip retries and errors. Never request prompts, API keys, sessions or logs. No account lookup or network access is needed.

## Run the local calculation

The three exact model IDs are `gpt-6-sol`, `gpt-6-2-sol` and `claude-haiku-5-5`. With Node.js 22 or later, run the [calculator](scripts/compare.mjs) from this skill folder. Pass a listed ID and two sets of five comma-separated decimal integers. Build the arguments from validated counts only. Keep extra text and shell syntax out of the command.

```sh
node scripts/compare.mjs gpt-6-sol 172000,100000,0,1900,100 172000,100001,0,1900,100
```

If the request exceeds a limit, report the limitation. If Node or the helper is absent, offer a qualitative threshold check without presenting a computed dollar result.

## Explain what changed

Report both prompt totals and tiers, both estimates, the change due to counts, the change due to repricing, and the signed net difference. Use the exact USD strings in the output. Name the 2026-12-23 rate snapshot and flag any assumptions about cache writes. Actual charges can reflect different rates, discounts or write durations.

The threshold uses fresh input plus both cache buckets for each step. A total exactly at the threshold uses base rates. Above 272,000 on either Sol example, or 100,000 on Haiku, the entire step changes tier, including output and reasoning.

First reprice the second step at the first tier. The change from the first estimate to this intermediate figure is the count effect. The remainder is the tier effect. This order matters. Use `byBucketUsd` to show which buckets moved. The calculation rounds each full bucket upward to USD 0.00000001 before subtracting. Explain potential savings only for explicit hypothetical counts, without promising an identical answer or cache hit.
