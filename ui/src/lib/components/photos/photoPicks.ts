import type { ChatAttachment } from '#lib/domain/chat.ts';
import { t } from '#lib/i18n/index.ts';

import { compressChatPhoto, rejectOutgoingAttachment } from '../chat/attachmentLimits.ts';

/**
 * A photo about to be saved with a post, thread, request or comment (ADR 0101, 0151): a new
 * file (resized to fit 1 MB as chat photos are) or one it already carries.
 */
export interface PhotoPick {
  url: string;
  file?: File;
  kept?: ChatAttachment;
}

/** Add picked files to `picks`, up to `max`; returns the new list and any problem to show. */
export async function addPicks(
  picks: PhotoPick[],
  files: File[],
  max: number,
): Promise<{ picks: PhotoPick[]; problem: string }> {
  let next = picks;
  let problem = '';
  for (const file of files) {
    if (next.length >= max) {
      problem = t('Add up to {n} photos.', { n: max });
      break;
    }
    const rejection = file.type.startsWith('image/')
      ? rejectOutgoingAttachment(file)
      : t('Use a JPEG, PNG, or WebP photo.');
    if (rejection) {
      problem = rejection;
      continue;
    }
    try {
      const small = await compressChatPhoto(file);
      next = [...next, { file: small, url: URL.createObjectURL(small) }];
    } catch (e) {
      problem = e instanceof Error ? e.message : t('Could not process image.');
    }
  }
  return { picks: next, problem };
}

/** Drop one pick, freeing its preview. */
export function dropPick(picks: PhotoPick[], index: number): PhotoPick[] {
  const gone = picks[index];
  if (gone?.file) URL.revokeObjectURL(gone.url);
  return picks.filter((_, i) => i !== index);
}

/** The picks as a save wants them: photos kept and files to upload. */
export function splitPicks(picks: PhotoPick[]): { keep: ChatAttachment[]; add: File[] } {
  return {
    keep: picks.flatMap((p) => (p.kept ? [p.kept] : [])),
    add: picks.flatMap((p) => (p.file && !p.kept ? [p.file] : [])),
  };
}
