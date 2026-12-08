/**
 * A request's hand-over story (ADR 0136, 0138; approved mockup "Handover", 3 Dec): approved,
 * sent, received and, for a lend, back with its manager. Each side signs its own step, with a
 * note and photos, and its members vote that it happened.
 */

export type HandOverSide = 'Sent' | 'Received' | 'Returned';

export interface HandOverStep {
  id: string;
  side: HandOverSide;
  /** The signer's agent key. */
  signer: string;
  /** Milliseconds. */
  at: number;
  note: string;
  photos: string[];
}

export interface TimelineRow {
  key: 'approved' | HandOverSide;
  label: string;
  /** Who still has to sign it, while it isn't signed. */
  todo: string;
  step: HandOverStep | null;
  done: boolean;
}

interface Story {
  status: string;
  won: boolean;
  useUp: boolean;
  steps: HandOverStep[];
}

export function timeline(r: Story): TimelineRow[] {
  const signed = (side: HandOverSide) => r.steps.find((s) => s.side === side) ?? null;
  const rows: TimelineRow[] = [
    {
      key: 'approved',
      label: 'Request approved by both',
      todo: 'Both sides vote on the request',
      step: null,
      done: r.status === 'passed' && r.won,
    },
    {
      key: 'Sent',
      label: 'Sent',
      todo: 'A member of the group that keeps it signs, with a photo',
      step: signed('Sent'),
      done: false,
    },
    {
      key: 'Received',
      label: 'Received',
      todo: 'A member of the borrowing side signs, with a photo',
      step: signed('Received'),
      done: false,
    },
  ];
  if (!r.useUp)
    rows.push({
      key: 'Returned',
      label: 'Back with its group',
      todo: 'Only the group that keeps it signs a return',
      step: signed('Returned'),
      done: false,
    });
  return rows.map((row) => (row.key === 'approved' ? row : { ...row, done: !!row.step }));
}

/** What the viewer's side can sign next: the borrower receives, the manager sends and takes back. */
export function nextFor(
  r: Story & { mirrored: boolean; state: string | null },
  side: 'manager' | 'borrower',
): HandOverSide | null {
  if (!(r.status === 'passed' && r.won)) return null;
  const has = (s: HandOverSide) => r.steps.some((x) => x.side === s);
  if (side === 'borrower') return has('Sent') && !has('Received') ? 'Received' : null;
  if (!has('Sent')) return 'Sent';
  if (!r.useUp && !has('Returned') && r.state !== 'written_off') return 'Returned';
  return null;
}
