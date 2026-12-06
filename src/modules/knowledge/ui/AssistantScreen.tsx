'use client';

// The assistant «مساعد ركيزة» (3.6 slice 2; FR-KNW-03; design S32.1 the question, S32.2 the answer). The page passes the Server Action
// (it lives in the app layer, which composes the facts sheet). This file only displays what the action returns (R5): the answer as
// checked by the domain, its sources, or, when no model answered, the facts sheet itself.

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { ASSISTANT_INITIAL, type AssistantState } from './assistant-state';
import { BackIcon } from './icons';
import styles from './knowledge.module.css';
import { assistantTextAr as t, knowledgeTextAr } from './messages.ar';

interface Props {
  action: (prev: AssistantState, form: FormData) => Promise<AssistantState>;
  backHref: string;
  /** May this user see money? Decides the card's wording and the quick questions. */
  withMoney: boolean;
}

const dateAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(new Date(`${iso}T12:00:00Z`));

export function AssistantScreen({ action, backHref, withMoney }: Props) {
  const [state, formAction, pending] = useActionState(action, ASSISTANT_INITIAL);
  const [question, setQuestion] = useState('');
  // «طرح سؤال آخر» hides this reply and shows the form again.
  const [dismissed, setDismissed] = useState<AssistantState | null>(null);
  const reply = state.reply && state.reply.kind !== 'invalid' && dismissed !== state ? state.reply : null;

  const header = (title: string, subtitle: string) => (
    <header className={styles.header}>
      <Link href={backHref} className={styles.iconButton} aria-label={t.back}>
        <BackIcon />
      </Link>
      <div className={styles.headerText}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
      </div>
    </header>
  );

  if (reply) {
    const again = (
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.primary}
          onClick={() => {
            setDismissed(state);
            setQuestion('');
          }}
        >
          {t.again}
        </button>
      </div>
    );
    return (
      <main className={styles.screen}>
        {header(t.answerTitle, t.answerSubtitle)}
        <div className={styles.scroll}>
          <ul className={styles.list}>
            <li className={styles.item}>
              <span className={styles.rowTag}>
                {t.you} · {t.yourQuestion}
              </span>
              <p>{reply.question}</p>
            </li>
            <li className={styles.item} aria-live="polite">
              <span className={styles.rowTag}>
                {t.rakeeza} · {t.rakeezaAnswer}
              </span>
              {reply.kind === 'answered' ? (
                <>
                  <p>{reply.answer}</p>
                  {/* The app guide (2 Dec 2026): links the APP built for screens this user may open; the user taps, nothing opens alone. */}
                  {reply.screens.map((s) => (
                    <Link key={s.id} href={s.path} className={styles.secondary}>
                      {t.openScreen(s.title)}
                    </Link>
                  ))}
                </>
              ) : (
                <>
                  <p>{reply.reason === 'limited' ? t.limited : t.unavailable}</p>
                  {reply.facts.map((f) => (
                    <small key={f.label}>
                      {f.label}: <bdi>{f.value}</bdi>
                    </small>
                  ))}
                </>
              )}
            </li>
            <li className={styles.item}>
              <span className={styles.rowTag}>{t.sourceTitle}</span>
              <small>{t.sourceFacts}</small>
              {reply.kind === 'answered' &&
                reply.cited.map((c) => (
                  <small key={c.entryId}>
                    {t.sourceEntry(
                      c.title,
                      c.citation.reviewed
                        ? knowledgeTextAr.citation(c.citation.reviewedBy, dateAr(c.citation.reviewedOn), c.citation.source)
                        : t.unreviewedSource(c.citation.source),
                    )}
                  </small>
                ))}
            </li>
          </ul>
          <p className={styles.hint}>{t.answerNote}</p>
        </div>
        {again}
      </main>
    );
  }

  const error = state.reply?.kind === 'invalid' ? state.reply.error : state.error;
  const suggestions = withMoney ? t.suggestions : t.suggestionsNoMoney;
  return (
    <main className={styles.screen}>
      {header(t.title, t.subtitle)}
      <form action={formAction} className={styles.form}>
        <div className={styles.scroll}>
          <div className={styles.summaryCard}>
            <small>{t.cardSmall}</small>
            <strong>{t.cardTitle}</strong>
            <p>{withMoney ? t.cardBody : t.cardBodyNoMoney}</p>
          </div>
          <div>
            <label htmlFor="assistant-question" className={styles.label}>
              {t.questionLabel}
            </label>
            <textarea
              id="assistant-question"
              name="question"
              className={styles.input}
              placeholder={t.placeholder}
              maxLength={300}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'assistant-error' : undefined}
            />
            {error && (
              <p id="assistant-error" className={styles.fieldError} role="alert">
                {t.errors[error]}
              </p>
            )}
          </div>
          <div className={styles.chips}>
            {suggestions.map((s) => (
              <button key={s} type="button" className={styles.chip} onClick={() => setQuestion(s)}>
                {s}
              </button>
            ))}
          </div>
          <p className={styles.hint}>{t.privacy}</p>
        </div>
        <div className={styles.actions}>
          <button type="submit" className={styles.primary} disabled={pending}>
            {pending ? t.asking : t.ask}
          </button>
        </div>
      </form>
    </main>
  );
}
