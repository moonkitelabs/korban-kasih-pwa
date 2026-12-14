import type { Booking, FeeAmount, FeeSettings, Organiser, Programme, Stream, Transaction } from '@/data/types';
import { round2 } from './money';

export interface Split {
  gross: number;
  gateway: number;
  platform: number;
  agent: number;
  /** Platform fee after it pays agent commission (when payer = platform) */
  platformNet: number;
  net: number;
  refunded: boolean;
}

export const ZERO_SPLIT: Split = { gross: 0, gateway: 0, platform: 0, agent: 0, platformNet: 0, net: 0, refunded: false };

function amountOf(rule: FeeAmount, gross: number, shares: number) {
  return rule.mode === 'pct' ? (gross * rule.value) / 100 : rule.value * shares;
}

/**
 * Core fee-split calculator. Every screen that shows money must go through this.
 *   gross - gateway fee - platform fee - agent commission (if organiser pays) = organiser net
 */
export function calcSplit(input: {
  gross: number;
  stream: Stream;
  method: Transaction['method'];
  shares: number;
  /** fraction of the booking total this payment represents (for instalments + per-share fixed fees) */
  fraction?: number;
  withAgent: boolean;
  fees: FeeSettings;
  organiserOverride?: FeeAmount | null;
  refunded?: boolean;
}): Split {
  const { gross, stream, method, shares, withAgent, fees } = input;
  const fraction = input.fraction ?? 1;
  if (input.refunded) return { ...ZERO_SPLIT, refunded: true };
  const gateway = method === 'card' ? (gross * fees.gateway.cardPct) / 100 : fees.gateway.fpxFixed;
  const rule = input.organiserOverride ?? fees.platform[stream];
  const platform = amountOf(rule, gross, shares * fraction);
  const agent = withAgent ? amountOf(fees.agent, gross, shares * fraction) : 0;
  const organiserPaysAgent = fees.agent.payer === 'organiser';
  const net = gross - gateway - platform - (organiserPaysAgent ? agent : 0);
  const platformNet = platform - (organiserPaysAgent ? 0 : agent);
  return {
    gross: round2(gross),
    gateway: round2(gateway),
    platform: round2(platform),
    agent: round2(agent),
    platformNet: round2(platformNet),
    net: round2(net),
    refunded: false,
  };
}

export function splitForTx(
  tx: Transaction,
  ctx: { booking?: Booking; programme?: Programme; organiser?: Organiser; fees: FeeSettings; agentCredited: boolean },
): Split {
  const { booking, programme, organiser, fees } = ctx;
  if (!booking || !programme) return ZERO_SPLIT;
  return calcSplit({
    gross: tx.gross,
    stream: programme.stream,
    method: tx.method,
    shares: booking.names.length,
    fraction: booking.total > 0 ? tx.gross / booking.total : 1,
    withAgent: ctx.agentCredited,
    fees,
    organiserOverride: organiser?.feeOverride,
    refunded: tx.refunded || booking.status === 'dipulangkan',
  });
}

export function sumSplits(list: Split[]): Split {
  return list.reduce<Split>(
    (a, s) => ({
      gross: a.gross + (s.refunded ? 0 : s.gross),
      gateway: a.gateway + s.gateway,
      platform: a.platform + s.platform,
      agent: a.agent + s.agent,
      platformNet: a.platformNet + s.platformNet,
      net: a.net + s.net,
      refunded: false,
    }),
    { ...ZERO_SPLIT },
  );
}

export function describeFee(f: FeeAmount) {
  return f.mode === 'pct' ? `${f.value}%` : `RM ${f.value.toFixed(2)} / bahagian`;
}

export const DEFAULT_FEES: FeeSettings = {
  platform: {
    luar_negara: { mode: 'pct', value: 3 },
    komuniti: { mode: 'pct', value: 3 },
    angkasa: { mode: 'pct', value: 2 },
  },
  agent: { mode: 'pct', value: 5, payer: 'organiser' },
  gateway: { fpxFixed: 1, cardPct: 1.5 },
};
