// Public API of the materials module. Other code imports ONLY from "@/modules/materials".
// See docs/system_architecture.md section 4 for the tables and features this module owns.
// Built so far: the owner's price log and supplier quotes (design S24; FR-MAT-08; slice 2 of 3.7, 19 Nov 2026), and the
// quantity calculators (design S20.1, S22, S23; FR-MAT-04, FR-MAT-05; slice 1 of 3.3, 20 Nov 2026).

// Domain (pure): quote states, for the continue-or-pause comparison (3.7, FR-DEC-03)
export { quoteStatus, QUOTE_WARNING_DAYS, STALE_PRICE_DAYS, type PriceRecord, type PriceWarnings, type QuoteStatus } from './domain/price';

// Price log screens (S24.1, S24.2, S24.3), their reads and routes
export { PriceLog } from './ui/PriceLog';
export { PriceHistory } from './ui/PriceHistory';
export { PriceForm } from './ui/PriceForm';
export { getProjectPriceHistory, getProjectPriceLog, getProjectPriceWarnings } from './ui/queries';
export { PRICE_NEW_PATH, PRICES_PATH, priceHistoryPath } from './ui/routes';
export { priceTextAr } from './ui/messages.ar';

// Quantity calculators (S20.1 home, S22 rebar, S23 others): nothing is saved; the inputs travel in the address
export { formFieldNames, isGeometricKind, MAX_ROWS, runGeometricCalculator, GEOMETRIC_FIELDS, type GeometricKind } from './application/calculators';
export { MaterialsHome } from './ui/MaterialsHome';
export { RebarCalculator, REBAR_PARAMS } from './ui/RebarCalculator';
export { OtherCalculators } from './ui/OtherCalculators';
export { GeometricCalculator } from './ui/GeometricCalculator';
export { getGeometricCalculatorView, getRebarCalculatorView } from './ui/queries';
export { calcTextAr } from './ui/messages.ar';
export { CALCULATORS_PATH, calculatorPath, MATERIALS_PATH, REBAR_PATH } from './ui/routes';

// Domain (pure): where a quantity line stands (for the share report S06, composed in src/app)
export { itemProgress, type ItemProgress } from './domain/quantities';

// Quantity table and purchases (S20.1 «بنود المواد», S20.2 «تفاصيل بند», S21.1 «تسجيل شراء»; FR-MAT-01..03, 3.3 slice 2)
export { getItemDetailView, getQuantityTableView } from './ui/queries';
export { proposePurchaseFromRecordingAction, proposePurchaseFromSpeechAction } from './ui/purchase-voice-actions';
export { ItemForm } from './ui/ItemForm';
export { ItemDetailScreen, type ItemNotice } from './ui/ItemDetailScreen';
export { PurchaseForm, type PurchaseFormState } from './ui/PurchaseForm';
export { getPendingPurchaseEvent, linkPurchaseExpense, recordProjectPurchase } from './ui/purchase-service';
export { qtyErrorsAr, qtyFailedAr, qtyTextAr } from './ui/messages.ar';
export { ITEM_NEW_PATH, ITEM_PREFILL_FIELDS, itemPath, newItemPath, purchasePath } from './ui/routes';

// Stock count «جرد المتبقي» (design S25.1; FR-MAT-07; 3.23 slice 1). Behind the feature flag 'handover' (the app checks it).
export { getStockItemView, getStockOverviewView, getUncountedLinesOfPhaseAr } from './ui/queries';
export { StockScreen } from './ui/StockScreen';
export { StockItemScreen, type StockNotice } from './ui/StockItemScreen';
export { stockTextAr } from './ui/messages.ar';
export { STOCK_PATH, stockItemPath } from './ui/routes';

// Market materials and market prices (FR-MAT-11, FR-MAT-12, FR-MAT-14; slice 2 of docs/forecast_plan.md; 0052). Behind the
// feature flag 'forecast' (the app checks it). Global tables of this module: market_materials, market_material_prices,
// market_price_suggestions, market_reviewers.
export { getItemMarketView, getMarketMaterialsView, getMarketReviewView } from './ui/queries';
export { MarketReviewScreen, type MarketReviewNotice } from './ui/MarketReviewScreen';
export { marketTextAr } from './ui/messages.ar';
export { MARKET_REVIEW_PATH } from './ui/routes';

// What is still to buy and its last known price (FR-DEC-07; slice 3 of docs/forecast_plan.md): read by decisions' completion forecast
export { getRemainingMaterials } from './ui/queries';
export type { PriceSource, RemainingLine } from './domain/remaining';

// The weekly price agent (FR-MAT-13; slice 4 of docs/forecast_plan.md; 0054): reads the allowed bulletin pages and adds suggestions to
// the review queue as market_writer. Run by the cron route src/app/api/cron/market-prices. SERVER ONLY.
export { suggestMarketPrices, BULLETIN_PAGES, type SuggestPricesResult } from './application/suggest-market-prices';
export { bulletinPageSource } from './infra/bulletin-page-source';
export { marketAgentStore } from './infra/market-agent-store';
