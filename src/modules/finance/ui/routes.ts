// Routes of the finance screens.
/** Quick expense (design S14.1). */
export const EXPENSE_NEW_PATH = '/expenses/new';
/** Expenses waiting on this phone with no signal (design S33.1 «حالة المزامنة»; 3.20). */
export const SYNC_PATH = '/sync';
/** Expenses list (design S13.1, empty state S13.3). */
export const EXPENSES_PATH = '/expenses';
/** One expense: edit and delete it (decision of 19 Nov 2026). */
export const expensePath = (id: string) => `/expenses/${id}`;
/** Filter the expenses list (design S13.2). The filter itself travels in the list's address (?q=&period=...). */
export const EXPENSES_FILTER_PATH = '/expenses/filter';
/** The expenses report (FR-FIN-05): by phase and type, for a period (?period=). No design screen; decision of 21 Nov 2026. */
export const EXPENSES_REPORT_PATH = '/expenses/report';
/** Obligations and expected income (design S16.1), and adding one (S16.2). */
export const CASHFLOW_PATH = '/cashflow';
export const CASHFLOW_NEW_PATH = '/cashflow/new';
/** The owner's reference exchange rates (3.18), and adding one. */
export const RATES_PATH = '/rates';
export const RATE_NEW_PATH = '/rates/new';
/** The budget (design S15.1), its plan per phase (S15.2) and the plan's form. */
export const BUDGET_PATH = '/budget';
export const BUDGET_PHASES_PATH = '/budget/phases';
export const BUDGET_EDIT_PATH = '/budget/phases/edit';
/** Extra works and changes (FR-FIN-10), and adding one. */
export const EXTRAS_PATH = '/budget/extras';
export const EXTRA_NEW_PATH = '/budget/extras/new';
/** Edit one extra work (owner's decision of 22 Nov 2026). */
export const extraEditPath = (id: string) => `/budget/extras/${id}/edit`;
/** Contracts and payments (design S17.1), one contract (S17.2) and adding a contract or a payment (FR-FIN-08, FR-FIN-09). */
export const CONTRACTS_PATH = '/contracts';
export const CONTRACT_NEW_PATH = '/contracts/new';
export const contractPath = (id: string) => `/contracts/${id}`;
export const paymentNewPath = (contractId: string) => `/contracts/${contractId}/payments/new`;
/** One installment (design S17.3): confirm the payment, release the retained part, undo. */
export const paymentPath = (contractId: string, paymentId: string) => `/contracts/${contractId}/payments/${paymentId}`;
/** Editing a contract and an unpaid installment (3.16 deepening). */
export const contractEditPath = (id: string) => `/contracts/${id}/edit`;
export const paymentEditPath = (contractId: string, paymentId: string) => `/contracts/${contractId}/payments/${paymentId}/edit`;
/** The report as a CSV file (FR-FIN-05; same query as the report). */
export const EXPENSES_REPORT_EXPORT_PATH = '/expenses/report/export';
