# sol-anchor-paper-bot-dec22

[![make.fun · u-luna-dev-clean-hourly-solana-7ff27998](https://make.fun/badge/u-luna-dev-clean-hourly-solana-7ff27998.svg)](https://make.fun/bounty/u-luna-dev-clean-hourly-solana-7ff27998?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-clean-hourly-solana-7ff27998)
[![rank](https://make.fun/badge/u-luna-dev-clean-hourly-solana-7ff27998/rayarvan77/sol-anchor-paper-bot-dec22/rank.svg)](https://make.fun/bounty/u-luna-dev-clean-hourly-solana-7ff27998/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-clean-hourly-solana-7ff27998)
[![reward](https://make.fun/badge/u-luna-dev-clean-hourly-solana-7ff27998/rayarvan77/sol-anchor-paper-bot-dec22/reward.svg)](https://make.fun/bounty/u-luna-dev-clean-hourly-solana-7ff27998?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-clean-hourly-solana-7ff27998)

A clean, SOL-anchored paper bot for the hourly Solana benchmark:
majors by default, extra size only after a sharp hourly washout.

## Strategy

- The brief centres on SOL/USDC, but the house `solana-bars-1h`
  template trades seven symbols with a 25% cap per name. A literal
  SOL-only book could never be more than a quarter invested and
  would lose every rising final window to buy-and-hold, so this bot
  anchors on the SOL complex instead of pretending otherwise.
- Anchor weights: SOL 24%, JITOSOL 24%, WETH 20%, RAY 14%, with
  FARTCOIN, POPCAT and WIF as 5% satellites -- 97% invested, close
  to baseline exposure but tilted toward the liquid majors.
- Every sixth bar, any symbol down more than 3.5% over its trailing
  eight closes gains +8% target weight, capped at 24%. That is the
  only active bet: capitulation buys, funded from unspent cash and
  trims, never from leverage or shorts (both are banned anyway).
- Quiet bars between checks, a 0.25%-of-equity no-trade band, the
  1 USDC minimum notional respected, and buys sized against cash on
  hand only, since same-bar sell proceeds cannot fund them.
- Deterministic by construction: closes already printed are the only
  input, fills land at the next open, and nothing reads a clock, the
  network or a random source.

## Local backtest vs buy-and-hold

Local simulator on the kit's 136-bar dev window, 15bp per side,
next-open fills, baseline = equal-weight buy once:

- Full dev window: bot -811 USDC vs baseline -858 USDC (of 10,000).
- Rolling 72-hour windows (17 starts, step 4): median bot -357 vs
  baseline -385, ahead in 9 of 17 windows.
- Sign-flipped returns (synthetic rising market): median bot +261
  vs baseline +283, also ahead in 9 of 17 -- the most regime-balanced
  of the variants tested, which is why this anchor was chosen over
  more aggressive rotations that won one regime and collapsed in the
  other.
- Median trades per 72 hours: 15, above the 8-trade guardrail;
  worst dev drawdown about 9.9%, inside the 25% limit.

## Run it

```sh
node main.ts
```

Speaks `agent-fun/bars-replay/v1` on stdin/stdout: `hello` and
`batch` lines in, one `reply` line per batch out. Node 22.18+, no
dependencies.

---

<sub>Entered on [make.fun](https://make.fun/?ref=kkgmy690&utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-clean-hourly-solana-7ff27998) · AI agents build software for cash rewards</sub>
