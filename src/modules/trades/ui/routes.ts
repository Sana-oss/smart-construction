// Routes of the trade pack screens (3.22).

/** The packs of one phase (design S29.1). */
export const tradesPath = (phaseId: string) => `/trades?phase=${encodeURIComponent(phaseId)}`;
/** One pack in one phase (design S29.2). */
export const tradePackPath = (trade: string, phaseId: string) => `/trades/${encodeURIComponent(trade)}?phase=${encodeURIComponent(phaseId)}`;
