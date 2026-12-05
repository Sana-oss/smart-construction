'use client';

import { useEffect, useRef, useState } from 'react';
import { fillUntouched } from '@/shared-kernel';
import type { VoiceFormResult } from '@/platform/ai/voice-proposal';
import type { CaptureFailure } from './VoiceCapture';

// What an entry form does with a voice answer (shared by the price, issue and pour forms since 6 Dec 2026; the quick expense keeps
// its own, which also sets the exchange rate): remember which fields the user touched, fill only the others, rebuild the form with
// the result, and say what was heard, filled, not understood. The words come from the form's module.

export interface VoiceFillWords<F extends string> {
  heard: (text: string) => string;
  filled: (fields: string) => string;
  nothingFilled: string;
  notUnderstood: (fields: string) => string;
  localNote: string;
  futureDate?: (iso: string) => string;
  fields: Record<F, string>;
  failed: Record<CaptureFailure['reason'] | Exclude<VoiceFormResult<F>, { ok: true }>['reason'], string>;
}

export function useVoiceFill<F extends string>(fields: readonly F[], allFields: readonly string[], words: VoiceFillWords<F>) {
  const formRef = useRef<HTMLFormElement>(null);
  /** Fields the user typed in or changed: the voice never changes them. */
  const touched = useRef(new Set<string>());
  const [note, setNote] = useState<{ lines: string[]; error: boolean } | null>(null);
  /** The values the form is rebuilt with after a voice answer (undefined until then). */
  const [filledValues, setFilledValues] = useState<Record<string, string> | undefined>(undefined);

  const markTouched = (e: { target: EventTarget }) => {
    const name = e.target instanceof Element ? e.target.getAttribute('name') : null;
    if (name) touched.current.add(name);
  };

  function apply(result: VoiceFormResult<F> | CaptureFailure) {
    if (!result.ok) {
      setNote({ lines: [words.failed[result.reason]], error: true });
      return;
    }
    const data = formRef.current ? new FormData(formRef.current) : new FormData();
    const current = Object.fromEntries(allFields.map((k) => [k, String(data.get(k) ?? '')]));
    const fill = fillUntouched(result.values, fields, [...touched.current]);
    const filled = fields.filter((f) => fill[f] !== undefined).map((f) => words.fields[f]);
    const dropped = result.dropped.map((f) => words.fields[f]);
    setFilledValues({ ...current, ...(fill as Record<string, string>) });
    setNote({
      error: false,
      lines: [
        words.heard(result.heard),
        filled.length > 0 ? words.filled(filled.join('، ')) : words.nothingFilled,
        ...(dropped.length > 0 ? [words.notUnderstood(dropped.join('، '))] : []),
        ...(result.futureDate && words.futureDate ? [words.futureDate(result.futureDate)] : []),
        ...(result.source === 'local' ? [words.localNote] : []),
      ],
    });
  }

  /** A form that empties after each save (a new task): forget what was touched, said and filled. */
  function reset() {
    touched.current.clear();
    setNote(null);
    setFilledValues(undefined);
  }

  return { formRef, markTouched, note, filledValues, apply, reset };
}

/**
 * What a form is rebuilt with: the server's values after a refusal, or the voice's proposal, whichever came last (undefined until
 * either). Each form keeps its own defaults for undefined.
 */
export function useShownValues<V extends Record<string, string | undefined>>(
  serverValues: V | undefined,
  filledValues: Record<string, string> | undefined,
): V | undefined {
  const [shown, setShown] = useState<V | undefined>(undefined);
  useEffect(() => {
    if (serverValues) setShown(serverValues);
  }, [serverValues]);
  useEffect(() => {
    if (filledValues) setShown(filledValues as V);
  }, [filledValues]);
  return shown;
}
