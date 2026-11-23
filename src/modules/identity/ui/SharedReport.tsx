// The page the engineer opens with a share link (3.11, FR-ID-04): read only, no account, only the sections the owner chose. Server
// Component: every number (the progress, the concrete total, and since S06 the money totals and the quantities) comes from the domains
// of the projects, quality, finance and materials modules, through the page (rule R5; identity does not import them). Photos and
// documents are never shown; contracts, single expenses, prices and the owner never reach this page (the views do not carry them).

import { formatAmount } from '@/shared-kernel';
import type { ShareScope } from '../domain/share-link';
import type { SharedChecklistItem, SharedPhase, SharedReportData, SharedTask } from '../domain/shared-report';
import { longDateAr } from './share-dates';
import { sharedTextAr, shareTextAr } from './share-messages.ar';
import styles from './share.module.css';

const t = sharedTextAr;

interface Props {
  data: SharedReportData;
  /** «التقدم العام» and each phase's percent (whole, rounded down), computed by the projects domain; null = no tasks. */
  progress: { overall: number | null; byPhase: Record<string, number | null> };
  /** The concrete total as decimal text and the pours counted, from the quality domain; null without the concrete section. */
  pourTotal: { totalM3: string; count: number } | null;
  /** S06 money totals (decimal text), from the finance domain (totalSpent, spentShareOfBudget); null without the money section. */
  money?: { budget: string; spent: string; sharePct: number | null; spentInPeriod: string | null } | null;
  /** S06 quantities (decimal text), from the materials domain (itemProgress); empty without the materials section. */
  materials?: { id: string; material: string; unit: string; planned: string; purchased: string; remainingToBuy: string; counted: { remaining: string; at: string } | null }[];
}

const includes = (scope: readonly ShareScope[], s: ShareScope) => scope.includes(s);

function PhaseRow({ phase, tasks, percent }: { phase: SharedPhase; tasks: SharedTask[]; percent: number | null }) {
  const done = tasks.filter((x) => x.status === 'done').length;
  return (
    <li className={styles.row}>
      <span className={styles.rowText}>
        <strong>
          {phase.name}
          <span className={styles.badge}>{t.phaseStatus[phase.status]}</span>
        </strong>
        <small>{tasks.length === 0 ? t.noTasks : t.tasksOf(done, tasks.length)}</small>
        {(phase.plannedStart || phase.plannedEnd) && <small>{t.planned(phase.plannedStart ? longDateAr(phase.plannedStart) : '—', phase.plannedEnd ? longDateAr(phase.plannedEnd) : '—')}</small>}
        {(phase.actualStart || phase.actualEnd) && <small>{t.actual(phase.actualStart ? longDateAr(phase.actualStart) : '—', phase.actualEnd ? longDateAr(phase.actualEnd) : '—')}</small>}
        {percent !== null && (
          <span className={styles.bar} role="img" aria-label={`${percent}%`}>
            <span style={{ inlineSize: `${percent}%` }} />
          </span>
        )}
      </span>
      <span className={styles.rowValue}>{percent === null ? '' : `${percent}%`}</span>
    </li>
  );
}

function ItemRow({ item }: { item: SharedChecklistItem }) {
  return (
    <div className={styles.item}>
      <strong>{item.text}</strong>
      <small>
        {item.result === null ? t.result.none : t.result[item.result]}
        {item.requiresPhoto ? ` · ${t.photoRequired}` : ''}
      </small>
      {item.note && <small>{item.note}</small>}
      {item.responsible && <small>{t.responsible(item.responsible)}</small>}
      {item.recheckOn && <small>{t.recheck(longDateAr(item.recheckOn))}</small>}
    </div>
  );
}

export function SharedReport({ data, progress, pourTotal, money = null, materials = [] }: Props) {
  const { info } = data;
  const scope = info.scope;
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>
            {info.name}
            <span className={styles.badge}>{t.badge}</span>
          </h1>
          <p className={styles.subtitle}>
            {info.city ? `${info.city} · ` : ''}
            {t.validUntil(longDateAr(info.expiresAt))}
          </p>
          {info.periodFrom && info.periodTo && <p className={styles.subtitle}>{t.period(longDateAr(info.periodFrom), longDateAr(info.periodTo))}</p>}
        </div>
      </header>

      <div className={styles.content}>
        <p className={styles.info}>{t.engineerNote}</p>

        {includes(scope, 'phases') && (
          <section className={styles.section}>
            {progress.overall !== null && (
              <div className={styles.summaryCard}>
                <small>{t.overall}</small>
                <strong>{progress.overall}%</strong>
              </div>
            )}
            <h2 className={styles.sectionTitle}>{t.phases}</h2>
            {data.phases.length === 0 ? (
              <p className={styles.hint}>{t.nothing}</p>
            ) : (
              <ul className={styles.list} aria-label={t.phases}>
                {data.phases.map((p) => (
                  <PhaseRow key={p.id} phase={p} tasks={data.tasks.filter((x) => x.phaseId === p.id)} percent={progress.byPhase[p.id] ?? null} />
                ))}
              </ul>
            )}
          </section>
        )}

        {includes(scope, 'checklists') && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t.checklists}</h2>
            {data.checklists.length === 0 ? (
              <p className={styles.hint}>{t.nothing}</p>
            ) : (
              <ul className={styles.list} aria-label={t.checklists}>
                {data.checklists.map((c) => (
                  <li key={c.id} className={styles.row}>
                    <span className={styles.rowText}>
                      <strong>
                        {c.title}
                        <span className={styles.badge}>{t.checklistStatus[c.status]}</span>
                      </strong>
                      <small>
                        {[c.phaseName, c.completedAt ? longDateAr(c.completedAt) : null, c.templateStatus === 'unreviewed' ? t.templateUnreviewed : null].filter(Boolean).join(' · ')}
                      </small>
                      {data.items
                        .filter((i) => i.checklistId === c.id)
                        .map((i) => (
                          <ItemRow key={i.id} item={i} />
                        ))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {includes(scope, 'issues') && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t.issues}</h2>
            {data.issues.length === 0 ? (
              <p className={styles.hint}>{t.nothing}</p>
            ) : (
              <ul className={styles.list} aria-label={t.issues}>
                {data.issues.map((i) => (
                  <li key={i.id} className={styles.row}>
                    <span className={styles.rowText}>
                      <strong>
                        {i.title}
                        <span className={styles.badge}>{t.severity[i.severity]}</span>
                        <span className={styles.badge}>{t.issueStatus[i.status]}</span>
                      </strong>
                      {i.location && <small>{t.location(i.location)}</small>}
                      {i.description && <small>{i.description}</small>}
                      {i.responsible && <small>{t.responsible(i.responsible)}</small>}
                      {i.dueOn && <small>{t.due(longDateAr(i.dueOn))}</small>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {includes(scope, 'concrete') && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t.concrete}</h2>
            {pourTotal && data.pours.length > 0 && <p className={styles.hint}>{t.concreteTotal(pourTotal.totalM3, pourTotal.count)}</p>}
            {data.pours.length === 0 ? (
              <p className={styles.hint}>{t.nothing}</p>
            ) : (
              <ul className={styles.list} aria-label={t.concrete}>
                {data.pours.map((o) => (
                  <li key={o.id} className={styles.row}>
                    <span className={styles.rowText}>
                      <strong>{o.location}</strong>
                      <small>
                        {[longDateAr(o.pouredOn), o.supplier, t.cubes(o.cubeSamples), o.mixRef ? t.mix(o.mixRef) : null, o.deliveryRef ? t.delivery(o.deliveryRef) : null].filter(Boolean).join(' · ')}
                      </small>
                      {(o.curingUntil || o.formworkOn) && (
                        <small>{[o.curingUntil ? t.curing(longDateAr(o.curingUntil)) : null, o.formworkOn ? t.formwork(longDateAr(o.formworkOn)) : null].filter(Boolean).join(' · ')}</small>
                      )}
                      {o.note && <small>{o.note}</small>}
                    </span>
                    <span className={styles.rowValue}>{t.qty(o.qtyM3)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {includes(scope, 'materials') && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t.materials}</h2>
            <p className={styles.hint}>{t.materialsNote}</p>
            {materials.length === 0 ? (
              <p className={styles.hint}>{t.nothing}</p>
            ) : (
              <ul className={styles.list} aria-label={t.materials}>
                {materials.map((m) => (
                  <li key={m.id} className={styles.row}>
                    <span className={styles.rowText}>
                      <strong>{m.material}</strong>
                      <small>{t.materialLine(formatAmount(m.planned), formatAmount(m.purchased), m.unit)}</small>
                      {m.counted && <small>{t.materialCounted(formatAmount(m.counted.remaining), m.unit, longDateAr(m.counted.at))}</small>}
                    </span>
                    <span className={styles.rowValue}>{t.materialRemaining(formatAmount(m.remainingToBuy), m.unit)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {includes(scope, 'money') && money && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t.money}</h2>
            <p className={styles.hint}>{t.moneyNote}</p>
            <ul className={styles.list} aria-label={t.money}>
              <li className={styles.row}>
                <span className={styles.rowText}>
                  <strong>{t.budget}</strong>
                </span>
                <span className={styles.rowValue}>
                  <bdi dir="ltr">{formatAmount(money.budget)}</bdi> {t.lyd}
                </span>
              </li>
              <li className={styles.row}>
                <span className={styles.rowText}>
                  <strong>{t.spent}</strong>
                  {money.sharePct !== null && <small>{t.spentShare(String(money.sharePct))}</small>}
                </span>
                <span className={styles.rowValue}>
                  <bdi dir="ltr">{formatAmount(money.spent)}</bdi> {t.lyd}
                </span>
              </li>
              {money.spentInPeriod !== null && (
                <li className={styles.row}>
                  <span className={styles.rowText}>
                    <strong>{t.spentInPeriod}</strong>
                  </span>
                  <span className={styles.rowValue}>
                    <bdi dir="ltr">{formatAmount(money.spentInPeriod)}</bdi> {t.lyd}
                  </span>
                </li>
              )}
            </ul>
          </section>
        )}

        <p className={styles.hint}>{t.photosNote}</p>
      </div>
      <p className={styles.footer}>
        <small>{shareTextAr.pageTitle}</small>
      </p>
    </main>
  );
}

/** The page shown for every link that is not valid: unknown, revoked, expired or mistyped. It never says which. */
export function SharedInvalid() {
  return (
    <main className={styles.screen}>
      <div className={styles.content}>
        <div className={`${styles.list} ${styles.empty}`}>
          <strong>{t.invalid.title}</strong>
          <p>{t.invalid.note}</p>
        </div>
      </div>
    </main>
  );
}
