// Public API of the trades module. Other code imports ONLY from "@/modules/trades".
// See docs/system_architecture.md section 4 for the tables and features this module owns.
// Built so far: trade packs, slice 1 (3.22; FR-TRD-01, FR-TRD-02, FR-TRD-03; design S29.1, S29.2; 29 Nov 2026), behind the flag 'trades'.
// L3: it reads quality's trade lists through quality's public query and applies a pack through its own apply_trade_pack (0045).

export { TradePacksScreen } from './ui/TradePacksScreen';
export { TradePackScreen } from './ui/TradePackScreen';
export { getAppliedPackCount, getPacks, getPhasePacksView, getPhasePlansView } from './ui/queries';
export type { PackRecord } from './application/packs';
export { planTextAr, tradesTextAr } from './ui/messages.ar';
export { tradePackPath, tradesPath } from './ui/routes';
export { isTradeKey, type TradeKey } from './domain/packs';
