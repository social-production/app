/** Proposing an edit to a charter: the draft the edit sheet holds and the change it sends. */
import { LOCATION_LABEL_MAX, type Charter } from './projects.ts';
import { fitLabel, fromPlace, editedPlace, samePlace, type PlaceValue } from './places.ts';

/** The fields the edit sheet changes (web's ProposeEditSheet). */
export interface CharterDraft {
  title: string;
  description: string;
  /** web's ProposeEditSheet location picker (ADR 0080). */
  location: PlaceValue;
  /** A new picture or cover (a `ScopeImage` hash; ADR 0117), when one was chosen. */
  picture?: string | null;
  cover?: string | null;
  /** Where it's shared after the edit (ADR 0126); unchanged when left out. */
  tags?: string[] | null;
}

/** Only the fields that change; a new place under the same label counts (ADR 0078). */
export function charterEdit(draft: CharterDraft, c: Charter) {
  const changed = (next: string, now: string): string | null =>
    next.trim() === now.trim() ? null : next;
  const label = fitLabel(draft.location.displayLabel, LOCATION_LABEL_MAX);
  const place = editedPlace(draft.location, label, c);
  const moved = label !== c.location_label.trim() || !samePlace(place, c.place);
  return {
    title: changed(draft.title, c.title),
    description: changed(draft.description, c.description),
    location: moved ? label : null,
    place: moved ? place : null,
    picture: draft.picture ? { Set: draft.picture } : null,
    cover: draft.cover ? { Set: draft.cover } : null,
    tags: draft.tags && draft.tags.join('\n') !== c.tags.join('\n') ? draft.tags : null,
  };
}

/** The edit sheet opens on the charter as it is. */
export function charterDraft(c: Charter): CharterDraft {
  return {
    title: c.title,
    description: c.description,
    location: fromPlace(c.place, c.location_label),
  };
}
