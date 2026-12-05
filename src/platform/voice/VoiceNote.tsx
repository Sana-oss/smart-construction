'use client';

// What the voice heard and filled, under its button (shared by the entry forms with voice since 6 Dec 2026).

export function VoiceNote({ note, classes }: { note: { lines: string[]; error: boolean } | null; classes: { info: string; error: string } }) {
  if (!note) return null;
  return (
    <div role="status" className={note.error ? classes.error : classes.info}>
      {note.lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
    </div>
  );
}
