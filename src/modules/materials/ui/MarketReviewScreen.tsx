// The review screen of market prices (FR-MAT-14; plan q17: the owner and her teammate). Server Component: it shows the queue
// the database gives a reviewer; approving or rejecting is one press per suggestion, with an optional corrected price. The
// database signs each review with who and when, and only an approval makes a price (0052).

import Link from 'next/link';
import { formatAmount } from '@/shared-kernel';
import type { ReviewQueue } from '../application/market';
import { BackIcon } from './icons';
import { MarketMaterialForm, SuggestionForm } from './MarketForms';
import { reviewSuggestionAction } from './market-actions';
import { marketTextAr, priceBasisAr, qtyTextAr } from './messages.ar';
import styles from './materials.module.css';

const t = marketTextAr.review;
const dateAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(new Date(`${iso}T12:00:00Z`));

export type MarketReviewNotice = 'approved' | 'rejected' | 'suggested' | 'material_added' | 'review_failed' | null;

export function MarketReviewScreen({
  queue,
  today,
  cities,
  backHref,
  notice = null,
}: {
  queue: ReviewQueue;
  today: string;
  /** The cities a price may name: the project wizard's districts (owner, 4 Dec 2026). */
  cities: readonly string[];
  backHref: string;
  notice?: MarketReviewNotice;
}) {
  const noticeText: Record<Exclude<MarketReviewNotice, null>, string> = {
    approved: t.approved,
    rejected: t.rejected,
    suggested: t.suggested,
    material_added: t.materialAdded,
    review_failed: t.reviewFailed,
  };
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={backHref} className={styles.iconButton} aria-label={qtyTextAr.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        {notice && (
          <p role="status" className={notice === 'review_failed' ? styles.errorSummary : styles.info}>
            {noticeText[notice]}
          </p>
        )}
        <p className={styles.hint}>{t.caveat}</p>

        <section aria-labelledby="pending-title">
          <h2 id="pending-title" className={styles.label}>
            {t.pendingTitle} ({queue.pending.length})
          </h2>
          {queue.pending.length === 0 ? (
            <p className={styles.hint}>{t.none}</p>
          ) : (
            <ul className={styles.list} aria-label={t.pendingTitle}>
              {queue.pending.map((s) => {
                const name = s.material?.name ?? t.unknownMaterial;
                const unit = s.material?.unit ?? '';
                return (
                  <li key={s.id} className={styles.listRow}>
                    <form action={reviewSuggestionAction.bind(null, s.id)} className={styles.rowText}>
                      <strong>{name}</strong>
                      <small>
                        <bdi dir="ltr">{formatAmount(s.priceLyd)}</bdi> {t.perUnit(unit)} · {s.city ?? t.general} · {t.dated(dateAr(s.observedOn))}
                      </small>
                      <small>
                        {s.sourceUrl ? (
                          <a href={s.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className={styles.linkButton}>
                            {t.openSource}
                          </a>
                        ) : (
                          t.fromMarket(s.sourcePlace ?? '')
                        )}
                        {s.priceBasis ? ` · ${priceBasisAr[s.priceBasis]}` : ''}
                        {s.note ? ` · ${s.note}` : ''}
                      </small>
                      <div className={styles.field}>
                        <label htmlFor={`corrected-${s.id}`} className={styles.hint}>
                          {t.corrected}
                        </label>
                        <input
                          id={`corrected-${s.id}`}
                          name="correctedPrice"
                          type="text"
                          inputMode="decimal"
                          dir="ltr"
                          autoComplete="off"
                          className={styles.input}
                          aria-label={t.correctedLabel(name)}
                        />
                      </div>
                      <div className={styles.rowButtons}>
                        <button type="submit" name="decision" value="approved" className={styles.primary} aria-label={t.approveLabel(name)}>
                          {t.approve}
                        </button>
                        <button type="submit" name="decision" value="rejected" className={styles.secondary} aria-label={t.rejectLabel(name)}>
                          {t.reject}
                        </button>
                      </div>
                    </form>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <SuggestionForm materials={queue.materials} today={today} cities={cities} />
        <MarketMaterialForm />
      </div>
    </main>
  );
}
