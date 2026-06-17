import type { Instrument, InstrumentType } from '@/models/domain/instrument';

/** Per-asset "About" copy + per-type fallbacks (from the prototype). */
export const ABOUT: Record<string, string> = {
  btc: 'Bitcoin is the first decentralized digital currency, secured by a global network and capped at 21 million coins.',
  eth: 'Ethereum is a programmable blockchain powering smart contracts, DeFi and most on-chain applications.',
  sol: 'Solana is a high-throughput blockchain known for low fees and fast settlement across consumer and DeFi apps.',
  aapl: 'Apple Inc. designs consumer electronics, software and services, including iPhone, Mac and a growing services segment.',
  tsla: 'Tesla designs and manufactures electric vehicles, energy storage and solar products at global scale.',
  nvda: 'NVIDIA designs GPUs and accelerated-computing platforms powering AI, data centers and gaming worldwide.',
  msft: 'Microsoft builds software, cloud (Azure) and productivity platforms serving consumers and enterprises.',
  eurusd: 'EUR/USD is the most traded currency pair, reflecting the value of the euro against the US dollar.',
  xau: 'Gold is a precious-metal store of value, widely held as a hedge against inflation and uncertainty.',
};

export const ABOUT_FALLBACK: Record<InstrumentType, string> = {
  crypto: 'A digital asset traded on global cryptocurrency markets, available to trade around the clock.',
  stock: 'A publicly listed equity traded on major exchanges during regular market hours.',
  forex: 'A major foreign-exchange pair traded across global currency markets.',
  commodity: 'A globally traded commodity whose price reflects supply, demand and macro conditions.',
  index: 'A market index tracking the performance of a basket of leading companies.',
};

export function aboutFor(x: Pick<Instrument, 'id' | 'type'>): string {
  return ABOUT[x.id] ?? ABOUT_FALLBACK[x.type];
}
