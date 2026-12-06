// One of the other calculators (FR-MAT-05; design S23.2 «حجم الخرسانة», and the same screen for the finish area, the tile count,
// blocks, paint, and cement and sand). Server Component, no saving: the form is sent with GET and the result shows above the
// inputs, as in the design. The result comes from the materials domain (runGeometricCalculator); this file only displays it
// (rule R5). Cement and sand show the stored coefficients they used, each with its review state (CLAUDE.md: engineering numbers).

import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatAmount } from '@/shared-kernel';
import {
  GEOMETRIC_FIELDS,
  isRowKind,
  MAX_ROWS,
  OPTIONAL_FIELDS,
  quantityTableLines,
  ROW_FIELDS,
  rowFieldName,
  type CoefficientView,
  type GeometricCalculation,
  type GeometricKind,
  type TableMaterial,
} from '../application/calculators';
import { CalcField } from './CalcField';
import { BackIcon } from './icons';
import { calcTextAr, COUNT_WORDS, countWordAr, tableSourceAr } from './messages.ar';
import { CALCULATORS_PATH, calculatorPath, newItemPath } from './routes';
import styles from './materials.module.css';

const g = calcTextAr.geometric;

const dateAr = (iso: string) =>
  new Intl.DateTimeFormat('ar-LY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Tripoli' }).format(new Date(`${iso}T12:00:00Z`));

interface Props {
  kind: GeometricKind;
  /** What the owner typed, by field name. */
  values: Record<string, string>;
  /** null = nothing submitted yet. */
  calculation: GeometricCalculation | null;
  /** Concrete and area: how many rows of different sizes the form shows (1 Dec 2026). */
  rows?: number;
}

const ltr = (v: string) => <bdi dir="ltr">{formatAmount(v)}</bdi>;

/**
 * The unit after a counted quantity on a «إلى جدول الكميات» link: «10 كراتين», «9 أكياس» (live test of 1 Dec 2026). Measured units
 * (م³, لتر) stay as they are; the unit sent to the form stays the singular one.
 */
const COUNTED: Partial<Record<TableMaterial, (typeof COUNT_WORDS)[keyof typeof COUNT_WORDS]>> = {
  tiles: COUNT_WORDS.tiles,
  tileBoxes: COUNT_WORDS.boxes,
  blocks: COUNT_WORDS.blocks,
  cement: COUNT_WORDS.bags,
  adhesive: COUNT_WORDS.bags,
  boards: COUNT_WORDS.boards,
};
const tableUnitAr = (material: TableMaterial, qty: string, unit: string) => {
  const words = COUNTED[material];
  return words ? countWordAr(Number(qty), words) : unit;
};

function coefficientRow(label: string, c: CoefficientView) {
  return (
    <li className={styles.listRow}>
      <span className={styles.rowText}>
        <strong>{label}</strong>
        <small>
          {c.approved && c.reviewedBy && c.reviewedOn ? g.reviewed(c.reviewedBy, dateAr(c.reviewedOn)) : g.unreviewed} · {g.source(c.source)}
        </small>
      </span>
      <span className={styles.rowValue}>{ltr(c.value)}</span>
    </li>
  );
}

/** The same field name can need other words in another calculator: the adhesive bag is not cement, a board's area is one face. */
const fieldLabel = (kind: GeometricKind, f: string) => (kind === 'adhesive' && f === 'bagKg' ? g.fields.adhesiveBagKg : g.fields[f]);
const fieldHint = (kind: GeometricKind, f: string) => (kind === 'boards' && f === 'areaM2' ? g.hints.boardAreaM2 : g.hints[f]);

export function GeometricCalculator({ kind, values, calculation, rows = 1 }: Props) {
  const text = g[kind];
  const fields = GEOMETRIC_FIELDS[kind];
  const errors = calculation && !calculation.ok && 'errors' in calculation ? calculation.errors : [];
  const noCoefficient = calculation !== null && !calculation.ok && 'noCoefficient' in calculation;
  const formId = `calc-${kind}`;

  // `unit` replaces the calculator's unit when it is a counted word («9 أكياس», not «9 كيس»).
  let result: { value: string; unit?: string; note: ReactNode; extra?: ReactNode } | null = null;
  const counted = (n: string, words: (typeof COUNT_WORDS)[keyof typeof COUNT_WORDS]) => countWordAr(Number(n), words);
  if (calculation?.ok) {
    const v = calculation.value;
    // An optional field left empty (no openings) has no number to show.
    const inputs = calculation.inputs.filter((n) => n !== '').map((n) => formatAmount(n));
    // The calculation reads left to right («10 × 8 × 0.15»), as in the design, inside the RTL page. Several sizes are added
    // («a × b + c × d»), and the area's openings subtracted from the total (1 Dec 2026).
    const rowText = (calculation.rows ?? [inputs]).map((r) => r.map((n) => formatAmount(n)).join(' × ')).join(' + ');
    const minus = v.openingsM2 ? ` − ${formatAmount(v.openingsM2)}` : '';
    const shown = (
      <>
        <bdi dir="ltr">
          {calculation.rows && calculation.rows.length > 1 && minus ? `(${rowText})` : rowText}
          {minus}
        </bdi>{' '}
        · {g.noAdditions}
      </>
    );
    if (kind === 'concrete') result = { value: v.volumeM3!, note: shown };
    else if (kind === 'area') result = { value: v.areaM2!, note: shown };
    else if (kind === 'tiles')
      result = {
        value: v.count!,
        unit: counted(v.count!, COUNT_WORDS.tiles),
        note: (
          <>
            {v.boxes && (
              <>
                {g.tilesBoxes(formatAmount(v.boxes), counted(v.boxes, COUNT_WORDS.boxes), formatAmount(v.piecesPerBox!))}
                <br />
              </>
            )}
            {g.tilesNote(formatAmount(v.tileAreaM2!))}
          </>
        ),
      };
    else if (kind === 'blocks')
      result = {
        value: v.count!,
        unit: counted(v.count!, COUNT_WORDS.blocks),
        note: g.blocksNote(formatAmount(v.netAreaM2!), formatAmount(v.faceLengthCm!), formatAmount(v.faceHeightCm!)),
      };
    else if (kind === 'adhesive')
      result = { value: v.bags!, unit: counted(v.bags!, COUNT_WORDS.bags), note: g.adhesiveNote(formatAmount(v.kg!), formatAmount(v.bagsExact!)) };
    else if (kind === 'boards')
      result = { value: v.count!, unit: counted(v.count!, COUNT_WORDS.boards), note: g.boardsNote(formatAmount(v.netAreaM2!), formatAmount(v.boardAreaM2!)) };
    else if (kind === 'paint')
      result = { value: v.litres!, note: g.paintNote(formatAmount(v.cans!), counted(v.cans!, COUNT_WORDS.cans), formatAmount(v.netAreaM2!)) };
    else {
      const c = calculation.coefficients!;
      result = {
        value: v.bags!,
        unit: counted(v.bags!, COUNT_WORDS.bags),
        note: g.mortarBagsNote(formatAmount(v.bagsExact!)),
        extra: (
          <>
            <ul className={styles.list}>
              <li className={styles.listRow}>
                <span className={styles.rowText}>
                  <strong>{g.mortarCement}</strong>
                </span>
                <span className={styles.rowValue}>{g.mortarCementNote(formatAmount(v.cementKg!), formatAmount(v.cementM3!))}</span>
              </li>
              <li className={styles.listRow}>
                <span className={styles.rowText}>
                  <strong>{g.mortarSand}</strong>
                </span>
                <span className={styles.rowValue}>{ltr(v.sandM3!)} م³</span>
              </li>
              <li className={styles.listRow}>
                <span className={styles.rowText}>
                  <strong>{g.mortarDry}</strong>
                </span>
                <span className={styles.rowValue}>{ltr(v.dryVolumeM3!)} م³</span>
              </li>
            </ul>
            <h2 className={styles.label}>{g.coefficientsTitle}</h2>
            <ul className={styles.list} aria-label={g.coefficientsTitle}>
              {coefficientRow(g.dryFactor, c.dryFactor)}
              {coefficientRow(g.cementDensity, c.cementDensity)}
            </ul>
          </>
        ),
      };
    }
  }

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <Link href={CALCULATORS_PATH} className={styles.iconButton} aria-label={calcTextAr.back}>
          <BackIcon />
        </Link>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{text.title}</h1>
          <p className={styles.subtitle}>{g.subtitles[kind] ?? g.subtitle}</p>
        </div>
      </header>

      <div className={styles.scroll}>
        {result && (
          <div className={styles.summaryCard} role="status">
            <small>{text.resultLabel}</small>
            <strong>
              {ltr(result.value)} {result.unit ?? text.unit}
            </strong>
            <p>{result.note}</p>
          </div>
        )}
        {result?.extra}
        {calculation && quantityTableLines(calculation, values).length > 0 && (
          <nav className={styles.quickLinks} aria-label={g.toTable.title}>
            {quantityTableLines(calculation, values).map((line) => {
              const m = g.toTable.materials[line.material];
              return (
                <Link
                  key={line.material}
                  className={styles.quickLink}
                  href={newItemPath({ material: m.material, unit: m.unit, plannedQty: line.qty, source: tableSourceAr(line.basis) })}
                >
                  <span className={styles.rowText}>
                    <strong>{g.toTable.add(m.material)}</strong>
                  </span>
                  <span className={styles.tag}>
                    <bdi dir="ltr">{formatAmount(line.qty)}</bdi> {tableUnitAr(line.material, line.qty, m.unit)}
                  </span>
                </Link>
              );
            })}
          </nav>
        )}
        {calculation && quantityTableLines(calculation, values).length > 0 && <p className={styles.hint}>{g.toTable.hint}</p>}
        {noCoefficient && (
          <p role="status" className={styles.errorSummary}>
            {g.noCoefficient}
          </p>
        )}
        <form id={formId} method="get" action={calculatorPath(kind)} noValidate>
          {/* The form's default button: pressing Enter in a field calculates, it never adds or removes a row. */}
          <button type="submit" className={styles.visuallyHidden} tabIndex={-1} aria-hidden="true" />
          <p className={styles.hint}>{text.formula}</p>
          {isRowKind(kind) ? (
            <>
              {Array.from({ length: rows }, (_, i) => i + 1).map((r) => (
                <fieldset key={r} className={styles.rowGroup}>
                  {rows > 1 && <legend className={styles.label}>{g.rowLegend(r)}</legend>}
                  {ROW_FIELDS[kind].map((f) => {
                    const name = rowFieldName(f, r);
                    return (
                      <CalcField
                        key={name}
                        name={name}
                        label={rows > 1 ? g.rowField(g.fields[f], r) : g.fields[f]}
                        value={values[name] ?? ''}
                        error={errors.find((e) => e.field === name)?.code}
                        required={!OPTIONAL_FIELDS.includes(f)}
                        hint={r === 1 ? g.hints[f] : undefined}
                      />
                    );
                  })}
                </fieldset>
              ))}
              <input type="hidden" name="rows" value={rows} />
              <div className={styles.rowButtons}>
                {rows < MAX_ROWS && (
                  <button type="submit" name="addRow" value="1" className={styles.secondary}>
                    {g.addRow}
                  </button>
                )}
                {rows > 1 && (
                  <button type="submit" name="removeRow" value="1" className={styles.secondary}>
                    {g.removeRow}
                  </button>
                )}
              </div>
              {kind === 'area' && (
                <CalcField
                  name="openingsM2"
                  label={g.fields.openingsM2}
                  value={values.openingsM2 ?? ''}
                  error={errors.find((e) => e.field === 'openingsM2')?.code}
                  required={false}
                  hint={g.hints.areaOpenings}
                />
              )}
            </>
          ) : (
            fields.map((f) => (
              <CalcField
                key={f}
                name={f}
                label={fieldLabel(kind, f)}
                value={values[f] ?? ''}
                error={errors.find((e) => e.field === f)?.code}
                required={!OPTIONAL_FIELDS.includes(f)}
                hint={fieldHint(kind, f)}
              />
            ))
          )}
          <p className={styles.hint}>{g.disclaimer}</p>
        </form>
      </div>

      <div className={styles.actions}>
        <button type="submit" form={formId} className={styles.primary}>
          {g.submit}
        </button>
        <Link href={CALCULATORS_PATH} className={styles.secondary}>
          {g.backToCalculators}
        </Link>
      </div>
    </main>
  );
}
