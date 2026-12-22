// SOL-anchored clean bot, hourly Solana paper benchmark.
// The brief centres on SOL/USDC, but the template trades seven symbols
// with a 25% cap per name, so a literal SOL-only book could only be a
// quarter invested and would forfeit every rising window. This bot
// anchors on the SOL complex -- SOL 24%, JITOSOL 24%, WETH 20%, RAY 14%
// -- with FARTCOIN/POPCAT/WIF as 5% satellites. Every sixth bar, any
// symbol down >3.5% over eight closes gains +8% weight (max 24%),
// funded from unspent cash. Mostly invested, low turnover, extra size
// only after a sharp washout. No clock/network/randomness: identical
// bar streams give identical replies.

import { createInterface } from 'node:readline';

type Info = { symbol: string; price_scale: number; qty_scale: number };

const ANCHOR: Record<string, number> = {
  SOL: 0.24, JITOSOL: 0.24, WETH: 0.20, RAY: 0.14,
  FARTCOIN: 0.05, POPCAT: 0.05, WIF: 0.05,
};

let infos: Info[] = [];
let quoteScale = 6;
let warmup = 0;
let ticket = 0;
const closesBySymbol = new Map<string, number[]>();
const closeNow = new Map<string, bigint>();

function worth(info: Info, qty: bigint): bigint {
  const px = closeNow.get(info.symbol);
  if (px === undefined) return 0n;
  return qty * px * 10n ** BigInt(quoteScale) /
    10n ** BigInt(info.qty_scale + info.price_scale);
}

function qtyFor(info: Info, value: bigint, heldQty: bigint): bigint {
  const px = closeNow.get(info.symbol);
  if (px === undefined || px === 0n) return 0n;
  const q = value * 10n ** BigInt(info.qty_scale + info.price_scale) /
    (px * 10n ** BigInt(quoteScale));
  return q > heldQty ? heldQty : q;
}

function washedOut(symbol: string): boolean {
  const rows = closesBySymbol.get(symbol) ?? [];
  if (rows.length <= 8) return false;
  return rows[rows.length - 1] / rows[rows.length - 9] - 1 < -0.035;
}

function plan(batch: any): unknown[] {
  const seq: number = batch.seq;
  if (seq < warmup || seq % 6 !== 0) return [];
  const equity = BigInt(batch.account.equity_quote_units);
  let cash = BigInt(batch.account.cash_quote_units);
  const held = new Map<string, bigint>();
  for (const p of batch.account.positions) held.set(p.symbol, BigInt(p.qty));
  const targetOf = (info: Info): bigint => {
    let w = ANCHOR[info.symbol] ?? 0.05;
    if (seq >= 8 && washedOut(info.symbol)) w = Math.min(0.24, w + 0.08);
    return equity * BigInt(Math.round(w * 10000)) / 10000n;
  };
  const orders: unknown[] = [];
  const band = equity / 400n;
  for (const info of infos) {
    const qty = held.get(info.symbol) ?? 0n;
    const excess = worth(info, qty) - targetOf(info);
    if (excess > band) {
      const q = qtyFor(info, excess, qty);
      if (q > 0n) orders.push({ side: 'sell', client_id: `s${++ticket}`,
        symbol: info.symbol, qty: q.toString(), max_slippage_bps: 300 });
    }
  }
  for (const info of infos) {
    if (!closeNow.has(info.symbol)) continue;
    let spend = targetOf(info) - worth(info, held.get(info.symbol) ?? 0n);
    if (spend > cash) spend = cash;
    if (spend > band && spend >= 1000000n) {
      orders.push({ side: 'buy', client_id: `s${++ticket}`, symbol: info.symbol,
        notional_quote_units: spend.toString(), max_slippage_bps: 300 });
      cash -= spend;
    }
  }
  return orders.slice(0, 16);
}

const input = createInterface({ input: process.stdin });
input.on('line', (raw) => {
  if (!raw.trim()) return;
  const msg = JSON.parse(raw);
  if (msg.type === 'hello') {
    infos = msg.symbols;
    quoteScale = msg.capital.quote_scale;
    warmup = msg.warmup_bars ?? 0;
    return;
  }
  if (msg.type !== 'batch') return;
  for (const bar of msg.bars) {
    closeNow.set(bar.symbol, BigInt(bar.c));
    const rows = closesBySymbol.get(bar.symbol) ?? [];
    rows.push(Number(BigInt(bar.c)));
    closesBySymbol.set(bar.symbol, rows);
  }
  process.stdout.write(JSON.stringify(
    { type: 'reply', seq: msg.seq, orders: plan(msg) }) + '\n');
});
