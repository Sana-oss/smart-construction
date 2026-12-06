'use client';

// Quick expense (FR-FIN-02, UC-07). Design: S14.1 «مصروف سريع» and S14.2 «تم حفظ المصروف».
// Six fields, as in the design: name, amount, type, phase, supplier or beneficiary, date. The owner types
// three (name, amount, type); the phase starts on the current phase, the date on today, the supplier is optional.
// The saved screen's main button opens the expenses list (S13.1), as in the design.
// Optional receipt photo (UC-07; not in the design's S14.1, change register 18 Nov): after the six fields, so the
// three required answers stay first. It is compressed in the browser, uploaded with a one-time token
// (prepareReceiptUploadAction), and checked by the server with the expense; with no photo, nothing changes.
// The form posts to createExpenseAction (a Server Action); all rules are checked again on the server.
// With no signal (3.20, while the feature flag 'offline' is on): the expense is checked with the same rules and kept on the phone
// with its client_op_id, then sent by the sync when the signal returns (OfflineSync). Slice 2: the receipt photo is kept with it
// and uploaded just before it is sent; if the phone has no room for the photo, the expense is kept without it and the screen says so.
// Voice fill-in (27 Nov 2026): «قل المصروف» proposes values for the fields the owner has not touched; the form is rebuilt with them
// (the same way as after a refusal), says which it filled, and the owner reviews and saves. Nothing is saved by the voice.

import Link from 'next/link';
import { startTransition, useActionState, useEffect, useRef, useState } from 'react';
import { waitingOnDevice } from '@/platform/offline/device-store';
import { checkPickedImage, formatAmount } from '@/shared-kernel';
import { compressImage } from '@/platform/images/compress-image';
import { createBrowserSupabase } from '@/platform/supabase/browser';
import { PROJECT_FILES_BUCKET } from '@/platform/supabase/storage';
import type { SavedExpense } from '../application/create-expense';
import { validateNewExpense, type ExpenseError } from '../domain/expense';
import { queueExpense, type QueuedExpense } from '../domain/offline-expense';
import { fillUntouched, VOICE_FIELDS, type VoiceField } from '../domain/voice-fill';
import { deviceExpenseQueue } from '../infra/device-expense-queue';
import { createExpenseAction, prepareReceiptUploadAction, type ExpenseFormState } from './actions';
import { EXPENSE_VALUE_FIELDS, type ExpenseValueField } from './expense-form-values';
import { announceChange, OFFLINE_CHANGED_EVENT } from './offline-sync';
import type { StartRates } from '../domain/currency';
import { ExpenseFields } from './ExpenseFields';
import { BackIcon } from './icons';
import { ForeignNote } from './ForeignNote';
import { currencyTextAr, expenseErrorsAr, expenseFailedAr, expenseTextAr as t, expenseTypeAr, offlineTextAr, voiceTextAr, type ExpenseFieldErrors } from './messages.ar';
import { VoiceFill, type VoiceOutcome } from './VoiceFill';
import type { ExpenseFormValues } from './expense-form-values';
import { EXPENSES_PATH, SYNC_PATH } from './routes';
import styles from './expense.module.css';

export interface ExpensePhaseOption {
  id: string;
  name: string;
  /** True for the phase the project is in now: the form starts on it. */
  current: boolean;
}

interface Props {
  phases: ExpensePhaseOption[];
  /** Today's date in Libya, "YYYY-MM-DD", from the server. */
  today: string;
  /** Where the back button goes. */
  homeHref: string;
  /** What the rate field starts with (getStartRates): the dollar's market rate. */
  rates: StartRates;
  /** 3.20: with the feature flag 'offline' on, who is typing and for which project (a waiting expense keeps both). */
  offline?: { userId: string; projectId: string } | null;
  /** Voice fill-in, when a model is configured (and whether the server has the speech-to-text backup); null = no button. */
  voice?: { backup: boolean } | null;
}

/** The form's state: the server's answer, or (3.20) the expense kept on the phone. */
type FormState = ExpenseFormState & { queued?: QueuedExpense; receiptNotKept?: boolean };
const initialState: FormState = {};

/** The same Arabic messages as the server's (createExpenseAction), for an expense checked on the phone. */
function fieldErrorsOf(errors: ExpenseError[]): ExpenseFieldErrors {
  const out: ExpenseFieldErrors = {};
  for (const e of errors) out[e.field] ??= e.field === 'rate' && e.code === 'invalid_number' ? currencyTextAr.rateInvalid : expenseErrorsAr[e.code];
  return out;
}
const readValues = (form: FormData) =>
  Object.fromEntries(EXPENSE_VALUE_FIELDS.map((k) => [k, String(form.get(k) ?? '')])) as Record<ExpenseValueField, string>;
const FORM_ID = 'quick-expense-form';

/** "2026-11-09" -> "9 نوفمبر 2026". Noon UTC keeps the day the same in every time zone. */
const dateAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(
    new Date(`${iso}T12:00:00Z`),
  );

/**
 * One "round" = one expense. Pressing «إضافة مصروف آخر» starts a new round: React builds a fresh form (the
 * `key` changes), with an empty state and a NEW client_op_id.
 */
export function QuickExpenseForm(props: Props) {
  const [round, setRound] = useState(0);
  return <ExpenseRound key={round} {...props} onAnother={() => setRound((r) => r + 1)} />;
}

function ExpenseRound({ phases, today, homeHref, rates, offline = null, voice = null, onAnother }: Props & { onAnother: () => void }) {
  /** Slice 2: the receipt photo to keep on the phone with the expense (set by send() when it cannot be uploaded now). */
  const photoForPhone = useRef<Blob | null>(null);

  /** 3.20: keep the expense on the phone (checked with the same rules as the server), with its receipt photo if any. */
  async function keepOnPhone(form: FormData): Promise<FormState> {
    const values = readValues(form);
    const photo = photoForPhone.current;
    const clientOpId = String(form.get('clientOpId') ?? '');
    const r = queueExpense({ values, clientOpId, userId: offline!.userId, projectId: offline!.projectId, hasReceipt: photo !== null }, new Date());
    if (!r.ok) {
      const fieldErrors = fieldErrorsOf(r.errors);
      return { fieldErrors, formError: fieldErrors.clientOpId ? expenseFailedAr.rejected : undefined, values };
    }
    let entry = r.entry;
    let receiptNotKept = false;
    if (photo) {
      // No room on the phone for the photo: keep the expense without it, and say so (owner's decision of 23 Nov 2026).
      try {
        await deviceExpenseQueue.saveReceipt(entry.clientOpId, photo);
      } catch {
        entry = { ...entry, hasReceipt: false };
        receiptNotKept = true;
      }
    }
    await deviceExpenseQueue.save(entry);
    announceChange(offline!.userId, await deviceExpenseQueue.list());
    return { queued: entry, receiptNotKept };
  }
  /** Online: the Server Action as before. No signal (or the request itself failed) with the flag on: kept on the phone. */
  async function saveOrKeep(prev: FormState, form: FormData): Promise<FormState> {
    if (offline && (!navigator.onLine || form.get('keepOnPhone') === 'yes')) return keepOnPhone(form);
    try {
      return await createExpenseAction(prev, form);
    } catch {
      if (offline) return keepOnPhone(form);
      return { formError: expenseFailedAr.unavailable, values: readValues(form) };
    }
  }
  const [state, formAction, pending] = useActionState(saveOrKeep, initialState);

  // What the form is rebuilt with: the server's values after a refusal, or (voice) the current values plus the proposal.
  const [shown, setShown] = useState<ExpenseFormValues | undefined>(undefined);
  useEffect(() => {
    if (state.values) setShown(state.values);
  }, [state.values]);
  const formRef = useRef<HTMLFormElement>(null);
  /** Fields the owner typed in or changed: the voice never changes them. */
  const touched = useRef(new Set<string>());
  const [voiceNote, setVoiceNote] = useState<{ lines: string[]; error: boolean } | null>(null);
  const markTouched = (e: { target: EventTarget }) => {
    const name = e.target instanceof Element ? e.target.getAttribute('name') : null;
    if (name) touched.current.add(name);
  };

  function applyVoice(result: VoiceOutcome) {
    if (!result.ok) {
      setVoiceNote({ lines: [voiceTextAr.failed[result.reason]], error: true });
      return;
    }
    const current = formRef.current ? readValues(new FormData(formRef.current)) : ({} as Record<string, string>);
    const fill = fillUntouched({ values: result.values, dropped: result.dropped }, VOICE_FIELDS.filter((f) => touched.current.has(f)));
    const next: ExpenseFormValues = { ...current, ...fill };
    // A currency chosen by voice starts the rate as choosing it by hand does (never a rate from the model).
    if (fill.currency && !current.rate) next.rate = rates[fill.currency as keyof typeof rates]?.lydPerUnit.replace(/\.?0+$/, '') ?? '';
    const filled = (Object.keys(fill) as VoiceField[]).map((f) => voiceTextAr.fields[f]);
    const dropped = result.dropped.map((f) => voiceTextAr.fields[f]);
    setShown(next);
    setVoiceNote({
      error: false,
      lines: [
        voiceTextAr.heard(result.heard),
        filled.length > 0 ? voiceTextAr.filled(filled.join('، ')) : voiceTextAr.nothingFilled,
        ...(dropped.length > 0 ? [voiceTextAr.notUnderstood(dropped.join('، '))] : []),
        ...(result.futureDate ? [voiceTextAr.futureDate(result.futureDate)] : []),
        ...(result.source === 'local' ? [voiceTextAr.localNote] : []),
      ],
    });
  }

  // 3.20: how many expenses wait on this phone (shown as a hint above the form).
  const [waiting, setWaiting] = useState(0);
  useEffect(() => {
    if (!offline) return;
    const read = () => setWaiting(waitingOnDevice());
    read();
    window.addEventListener(OFFLINE_CHANGED_EVENT, read);
    return () => window.removeEventListener(OFFLINE_CHANGED_EVENT, read);
  }, [offline]);

  // client_op_id: made ONCE per expense, in the browser. Every retry of this form (double tap, weak connection)
  // sends the same id, so the server stores the expense once (NFR-REL-01). Made after the page loads, because
  // the server's HTML and the browser's must be identical on first render.
  const [clientOpId, setClientOpId] = useState('');
  useEffect(() => {
    setClientOpId(crypto.randomUUID());
  }, []);

  // Receipt photo (optional): compressed when picked, uploaded only when the expense is sent.
  const [receipt, setReceipt] = useState<{ blob: Blob; url: string } | null>(null);
  const [receiptStep, setReceiptStep] = useState<'idle' | 'preparing' | 'converting' | 'uploading'>('idle');
  const [receiptError, setReceiptError] = useState<string | null>(null);
  useEffect(() => () => void (receipt && URL.revokeObjectURL(receipt.url)), [receipt]);

  async function pickReceipt(file: File | undefined) {
    setReceiptError(null);
    if (!file) return;
    const problem = checkPickedImage(file);
    if (problem) {
      setReceiptError(problem === 'too_large' ? t.form.receiptTooLarge : t.form.receiptNotImage);
      return;
    }
    setReceiptStep('preparing');
    const result = await compressImage(file, () => setReceiptStep('converting'));
    setReceiptStep('idle');
    if (!result.ok) {
      setReceiptError(result.reason === 'heicFailed' ? t.form.receiptHeicFailed : t.form.receiptUnreadable);
      return;
    }
    setReceipt({ blob: result.photo.blob, url: URL.createObjectURL(result.photo.blob) });
  }

  /**
   * With a receipt: check the expense in the browser first (nothing is uploaded for a form the server will refuse),
   * then upload the photo and send its path with the expense. Without one: exactly as before.
   */
  async function send(form: FormData) {
    setReceiptError(null);
    const read = (k: string) => String(form.get(k) ?? '');
    const checked = validateNewExpense(
      {
        title: read('title'),
        amount: read('amount'),
        expenseType: read('expenseType'),
        phaseId: read('phaseId'),
        payee: read('payee'),
        paidOn: read('paidOn'),
        currency: read('currency'),
        originalAmount: read('originalAmount'),
        rate: read('rate'),
        clientOpId: read('clientOpId'),
      },
      today,
    );
    photoForPhone.current = null;
    if (receipt && checked.ok) {
      // 3.20 slice 2: no signal (or the upload cannot reach the server): the photo is kept on the phone with the expense.
      const keepWithPhoto = () => {
        photoForPhone.current = receipt.blob;
        form.set('keepOnPhone', 'yes');
        startTransition(() => formAction(form));
      };
      if (offline && !navigator.onLine) return keepWithPhoto();
      setReceiptStep('uploading');
      const ticket = await prepareReceiptUploadAction().catch(() => null);
      if (ticket === null) {
        setReceiptStep('idle');
        if (offline) return keepWithPhoto();
        setReceiptError(t.form.receiptUploadFailed);
        return;
      }
      if (!ticket.ok) {
        setReceiptStep('idle');
        setReceiptError(ticket.message);
        return;
      }
      const upload = await createBrowserSupabase()
        .storage.from(PROJECT_FILES_BUCKET)
        .uploadToSignedUrl(ticket.path, ticket.token, receipt.blob, { contentType: 'image/jpeg' })
        .catch(() => ({ error: new Error('no connection') }));
      setReceiptStep('idle');
      // The server answered (the ticket came) but the photo did not go: the page says so and keeps every answer, and saving again
      // retries (as before 3.20). The phone keeps the expense only when the server cannot be reached at all.
      if (upload.error) {
        setReceiptError(t.form.receiptUploadFailed);
        return;
      }
      form.set('receiptPath', ticket.path);
      // If the save itself then fails for lack of a connection, the photo goes to the phone with the expense.
      if (offline) photoForPhone.current = receipt.blob;
    }
    // After an await this is no longer inside the form's transition: start one, so `pending` stays true while saving.
    startTransition(() => formAction(form));
  }
  const busy = pending || receiptStep !== 'idle';

  if (state.saved) return <Saved expense={state.saved} phases={phases} onAnother={onAnother} />;
  if (state.queued) return <KeptOnPhone expense={state.queued} receiptNotKept={state.receiptNotKept === true} onAnother={onAnother} />;

  const errors = state.fieldErrors ?? {};
  const values = shown ?? {};

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={homeHref} className={styles.iconButton} aria-label={t.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.form.title}</h1>
          <p className={styles.subtitle}>{t.form.subtitle}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        {/* key: after a refused submission React resets the form, and a <select> does not take its new default value
            (the type went back to «اختر نوع المصروف»). Rebuilding the form with the values sent back keeps every field. */}
        {/* onSubmit, not action={send}: React resets a form when its action function ends, and `send` ends early when the receipt
            cannot be uploaded: the owner's answers would be wiped. Here nothing resets unless the server refuses (then the key below
            rebuilds the form with the values sent back), the same fix as CheckItemForm and IssueForm. */}
        <form
          id={FORM_ID}
          onSubmit={(e) => {
            e.preventDefault();
            void send(new FormData(e.currentTarget));
          }}
          noValidate
          key={JSON.stringify(shown ?? {})}
          ref={formRef}
          onInput={markTouched}
          onChange={markTouched}
        >
          {state.formError && (
            <p role="alert" className={styles.errorSummary}>
              {state.formError}
            </p>
          )}
          {waiting > 0 && (
            <p className={styles.info}>
              <Link href={SYNC_PATH}>{offlineTextAr.waitingHint(waiting)}</Link>
            </p>
          )}
          {voice && <VoiceFill backup={voice.backup} onResult={applyVoice} disabled={busy} />}
          {voiceNote && (
            <div role="status" className={voiceNote.error ? styles.errorSummary : styles.info}>
              {voiceNote.lines.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </div>
          )}
          <p className={styles.hint}>{t.requiredHint}</p>
          <input type="hidden" name="clientOpId" value={clientOpId} />

          <ExpenseFields
            phases={phases}
            today={today}
            errors={errors}
            rates={rates}
            values={{ phaseId: phases.find((p) => p.current)?.id ?? '', paidOn: today, ...values }}
          />

          <div className={styles.field}>
            <span className={styles.label} id="receipt-label">
              {t.form.receipt} <small className={styles.optional}>({t.form.receiptOptional})</small>
            </span>
            {receipt && <img src={receipt.url} alt="" className={styles.receiptPreview} />}
            <label className={receipt ? `${styles.picker} ${styles.pickerCompact}` : styles.picker}>
              <input
                type="file"
                accept="image/*,.heic,.heif"
                className={styles.visuallyHidden}
                aria-labelledby="receipt-label"
                aria-invalid={receiptError ? true : undefined}
                aria-describedby={receiptError ? 'receipt-error' : undefined}
                disabled={busy}
                onChange={(e) => void pickReceipt(e.target.files?.[0])}
              />
              {receipt ? t.form.receiptChange : t.form.receiptPick}
            </label>
            {receipt && (
              <button type="button" className={styles.linkButton} onClick={() => setReceipt(null)} disabled={busy}>
                {t.form.receiptRemove}
              </button>
            )}
            {receiptStep !== 'idle' && (
              <p role="status" className={styles.hint}>
                {receiptStep === 'converting'
                  ? t.form.receiptConverting
                  : receiptStep === 'uploading'
                    ? t.form.receiptUploading
                    : t.form.receiptPreparing}
              </p>
            )}
            {receiptError && (
              <p id="receipt-error" role="alert" className={styles.fieldError}>
                {receiptError}
              </p>
            )}
          </div>
        </form>
      </div>

      {/* The button sits at the bottom of the screen (thumb reach); `form` links it to the form above.
          Disabled until the client_op_id exists, so an expense is never sent without it. */}
      <div className={styles.actions}>
        <button type="submit" form={FORM_ID} className={styles.primary} disabled={busy || clientOpId === ''}>
          {busy ? t.form.submitting : t.form.submit}
        </button>
      </div>
    </main>
  );
}

function Saved({
  expense,
  phases,
  onAnother,
}: {
  expense: SavedExpense & { duplicate: boolean };
  phases: ExpensePhaseOption[];
  onAnother: () => void;
}) {
  const phaseName = phases.find((p) => p.id === expense.phaseId)?.name;
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.saved.title}</h1>
        </div>
      </header>

      <div className={styles.scroll}>
        {expense.duplicate && (
          <p role="status" className={styles.info}>
            {t.saved.duplicate}
          </p>
        )}

        <div className={styles.summaryCard} role="status">
          <small>{expense.title}</small>
          <strong>
            {/* <bdi dir="ltr"> keeps the digits in the right order inside Arabic text. */}
            <bdi dir="ltr">{formatAmount(expense.amountLyd)}</bdi> {t.lyd}
          </strong>
          <p>{[expenseTypeAr[expense.expenseType], phaseName].filter(Boolean).join(' · ')}</p>
          {expense.foreign && (
            // 3.18: what was paid, in its currency and at the owner's rate.
            <p>
              <ForeignNote foreign={expense.foreign} />
            </p>
          )}
        </div>

        <div className={styles.list}>
          <div className={styles.listRow}>
            <span className={styles.rowText}>
              <strong>{t.saved.payee}</strong>
              <small>{expense.payee ?? t.saved.noPayee}</small>
            </span>
            <span className={styles.rowValue}>{dateAr(expense.paidOn)}</span>
          </div>
          <div className={styles.listRow}>
            <span className={styles.rowText}>
              <strong>{t.saved.status}</strong>
              <small>{t.saved.statusNote}</small>
            </span>
            <span className={styles.rowValue}>{t.saved.statusValue}</span>
          </div>
          <div className={styles.listRow}>
            <span className={styles.rowText}>
              <strong>{t.saved.receipt}</strong>
            </span>
            <span className={styles.rowValue}>{expense.hasReceipt ? t.saved.receiptAttached : t.saved.receiptNone}</span>
          </div>
        </div>
      </div>

      <div className={styles.actions}>
        <Link href={EXPENSES_PATH} className={styles.primary}>
          {t.saved.toList}
        </Link>
        <button type="button" className={styles.secondary} onClick={onAnother}>
          {t.saved.another}
        </button>
      </div>
    </main>
  );
}

/** 3.20: the expense is kept on the phone and will be sent when the signal returns. */
function KeptOnPhone({ expense, receiptNotKept, onAnother }: { expense: QueuedExpense; receiptNotKept: boolean; onAnother: () => void }) {
  const q = offlineTextAr.queued;
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{q.title}</h1>
        </div>
      </header>
      <div className={styles.scroll}>
        <div className={styles.summaryCard} role="status">
          <small>{expense.values.title}</small>
          <strong>
            <bdi dir="ltr">{expense.values.currency ? expense.values.originalAmount : expense.values.amount}</bdi> {expense.values.currency || t.lyd}
          </strong>
          <p>{[dateAr(expense.values.paidOn), expense.hasReceipt ? q.withReceipt : null].filter(Boolean).join(' · ')}</p>
        </div>
        <p className={styles.info}>{q.note}</p>
        {receiptNotKept && (
          <p role="alert" className={styles.errorSummary}>
            {q.receiptNotKept}
          </p>
        )}
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={onAnother}>
          {q.another}
        </button>
        <Link href={SYNC_PATH} className={styles.secondary}>
          {q.status}
        </Link>
      </div>
    </main>
  );
}
