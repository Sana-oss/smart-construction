// The dashboard of a MEMBER (an engineer or a contractor the owner has not allowed to see money; decision D11, slice 3, 22 Nov 2026).
// Technical only: progress, the next thing that concerns the work, phases, open defects, concrete and its reminders, the quantity table
// and «المزيد». No amount anywhere: the budget, the expenses and the readiness list are money, and the database would not give them anyway
// (RLS, 0035). Server Component: every number comes from a domain; this file only displays them (rule R5).

import type { ReactNode } from 'react';
import { getQuantityTableView, MATERIALS_PATH } from '@/modules/materials';
import {
  concretePath,
  concreteTextAr,
  getConcreteLogView,
  getOpenIssueCounts,
  issuesPath,
  issueTextAr,
  openCountAr,
} from '@/modules/quality';
import { currentPhaseOf, overallProgress, phasePath, PHASES_PATH, type MyProject, type PhaseTask } from '@/modules/projects';
import { memberNextStep, type MemberNextStep } from '../domain/member-next-step';
import { summaryTextAr as t } from './messages.ar';
import { Row } from './Row';
import styles from './summary.module.css';

function nextStepRow(step: MemberNextStep): { note: ReactNode; action: string; href?: string } {
  switch (step.kind) {
    case 'late_phase':
      return { note: t.next.late_phase.note(step.phaseName), action: t.next.late_phase.action, href: phasePath(step.phaseId) };
    case 'overdue_task':
      return { note: t.next.overdue_task.note(step.taskTitle), action: t.next.overdue_task.action, href: step.phaseId ? phasePath(step.phaseId) : PHASES_PATH };
    case 'none':
      return { note: t.member.nextNone, action: t.member.nextNoneAction };
  }
}

interface Props {
  project: MyProject;
  tasks: PhaseTask[];
  /** The date in Libya, "YYYY-MM-DD". */
  today: string;
  /** The member's role in Arabic («مهندس»، «مقاول»). */
  roleTitle: string;
  moreHref: string;
}

export async function MemberSummary({ project, tasks, today, roleTitle, moreHref }: Props) {
  const [quantities, openIssues, concrete] = await Promise.all([
    getQuantityTableView(project.id),
    getOpenIssueCounts(project.id),
    getConcreteLogView(project.id),
  ]);
  const current = currentPhaseOf(project.phases);
  const progress = overallProgress(project.phases, tasks);
  const step = nextStepRow(memberNextStep({ phases: project.phases, tasks, today }));

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{t.heading}</h1>
          <p className={styles.subtitle}>{t.member.subtitle(project.name, roleTitle)}</p>
        </div>
      </header>

      <div className={styles.content}>
        <div className={styles.summaryCard} data-tour="home-summary">
          <small>{t.progress}</small>
          <strong>{progress === null ? t.noProgress : `${progress}%`}</strong>
          <p>{current ? t.currentPhase(current.name) : t.noCurrentPhase}</p>
        </div>

        <nav className={styles.list} aria-label={t.heading} data-tour="home-list">
          <Row href={step.href} title={t.nextStep} note={step.note} value={step.action} />
          <Row
            href={PHASES_PATH}
            title={t.phases}
            note={t.phasesNote}
            value={current ? t.phaseOf(current.position, project.phases.length) : '—'}
          />
          <Row href={issuesPath()} title={issueTextAr.dashboard.title} note={issueTextAr.dashboard.note} value={openCountAr(openIssues.total)} />
          <Row
            href={concretePath()}
            title={concreteTextAr.dashboard.title}
            note={concreteTextAr.log.count(concrete.count)}
            value={concrete.reminders.length > 0 ? concreteTextAr.dashboard.reminders(concrete.reminders.length) : concreteTextAr.dashboard.none}
          />
          <Row href={MATERIALS_PATH} title={t.materials} note={t.member.quantitiesNote} value={t.items(quantities.items.length)} />
          <Row href={moreHref} title={t.more} note={t.moreNote} value={t.open} />
        </nav>
      </div>
    </main>
  );
}
