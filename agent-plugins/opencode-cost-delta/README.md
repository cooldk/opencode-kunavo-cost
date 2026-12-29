# What made this OpenCode step more expensive?

This Agent Plugins 1.0 package contains one skill and a standalone Node.js calculator. It accepts the five counters from each of two assistant steps. It has no account setup, SDK dependency, network requests, log reader or MCP server. It does not install or change the OpenCode terminal plugin. The helper runs locally. If you use a hosted assistant, the counters you give it may still go to that service.

## A single extra cache read

From this package directory, with Node.js 22 or later, run the following example. You can run it without installing a skill.

```sh
node skills/opencode-cost-delta/scripts/compare.mjs gpt-6-sol 172000,100000,0,1900,100 172000,100001,0,1900,100
```

After the model, each argument contains fresh input, cache reads, standard cache writes, visible output and reasoning, in that order. The first argument describes the earlier step. All counters must be known and disjoint. Use one completed step at a time.

| Estimate | Prompt tokens | Rate tier | USD |
| --- | ---: | --- | ---: |
| Earlier step | 272,000 | Base | 0.15360000 |
| Later step at the old tier, for comparison | 272,001 | Base | 0.15360008 |
| Later step | 272,001 | Long context | 0.30320016 |

Of the USD 0.14960016 increase, USD 0.00000008 comes from the added read at the old rate. The other USD 0.14960008 comes from repricing the later step. Even the unchanged generated tokens cost USD 0.00400000 more. The intermediate row is a hypothetical calculation. It fixes the order in which the two effects are measured.

Try replacing one fresh token with a cache read instead. Change the second set of counters to `171999,100001,0,1900,100`. Total input stays at 272,000 and the estimate falls by USD 0.00000072. In the reverse direction, the net change always flips sign, but the two effects can differ because the starting tier changes.

## Preview the skill

The [skill instructions](skills/opencode-cost-delta/SKILL.md) live alongside the calculator. If you already use the community Agent Plugins CLI, you can preview this single skill from the package directory.

```sh
agentplugins skills add ./skills/opencode-cost-delta --target opencode --dry-run --format json
```

This checks a proposed installation without applying it. The installer can need downloads, including its scanner. I tested this preview with agentplugins 0.1.125 and OpenCode 2.7.0 in an isolated Linux environment. Whole-package installation has separate client requirements. No client activation or endorsement is implied.

## Scope and sources

Supported examples are [GPT-6 Sol](https://kunavo.com/models/gpt-6-sol), [GPT-6.2 Sol](https://kunavo.com/models/gpt-6-2-sol) and [Claude Haiku 5.5](https://kunavo.com/models/claude-haiku-5-5). The first two allow 1,050,000 tokens in context and change tier **above** 272,000 prompt tokens. Haiku allows 1,000,000 and changes tier **above** 100,000. All three examples allow up to 128,000 generated tokens. Generated tokens count toward the context and output limits, and do not select the tier.

The [frozen 2026-12-23 rates](https://github.com/cooldk/opencode-kunavo-cost/blob/3743f22e8894f5c2e0a3bb36413dbe8501122d23/rates.js) and [per-bucket rounding](https://github.com/cooldk/opencode-kunavo-cost/blob/3743f22e8894f5c2e0a3bb36413dbe8501122d23/cost.js) match the original terminal calculator. The skill bundles only these three examples. Check current prices separately before budgeting. [OpenCode 2.7.0 usage mapping](https://github.com/anomalyco/opencode/blob/0bca64a044e2313bc4120aabb9b7eef995dcee1c/packages/core/src/session/usage.ts#L11-L18) separates fresh input, cache, visible output and reasoning. A missing measurement can be normalized to zero upstream. The helper cannot recover those missing data.

Use this comparison for local estimates. It cannot establish actual charges or account eligibility. The operator of Kunavo prepared and tested it with Codex assistance. [MIT license](LICENSE).
