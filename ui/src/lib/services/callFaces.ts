import type { Avatar } from '#lib/domain/people.ts';

import { directPeer } from './calls.ts';
import { cachedPerson } from './people.ts';

/**
 * A small picture of the other person of a direct chat, for calls: on the call screen, and in the ring
 * of a closed app, which can look nothing up (ADR 0181). It is kept on the device, because a call that
 * opens the app shows before there is any connection.
 */
const KEY = 'sp_faces';
const SIDE = 128;
/** About 6 kB each; the chats used last stay. */
const MOST = 60;

function kept(): Record<string, string> {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}) as Record<string, string>;
  } catch {
    return {};
  }
}

function keep(chat: string, face: string | null): void {
  const faces = Object.entries(kept()).filter(([other]) => other !== chat);
  if (face) faces.push([chat, face]);
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(faces.slice(-MOST))));
  } catch {
    // Storage refused or full: the picture then comes a moment later.
  }
}

async function small(avatar: Avatar): Promise<string | null> {
  const bitmap = await createImageBitmap(new Blob([avatar.bytes.slice()], { type: avatar.mime }));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const side = Math.min(bitmap.width, bitmap.height);
  const [x, y] = [(bitmap.width - side) / 2, (bitmap.height - side) / 2];
  canvas.getContext('2d')?.drawImage(bitmap, x, y, side, side, 0, 0, SIDE, SIDE);
  bitmap.close();
  const face = canvas.toDataURL('image/jpeg', 0.8);
  return face.startsWith('data:image/jpeg') ? face : null;
}

/** What is known at once, as a picture's address; null for none. */
export const keptFace = (chat: string): string | null => kept()[chat] ?? null;

/** Their picture as it is now, or the kept one if it can't be read. */
export async function faceOf(chat: string): Promise<string | null> {
  try {
    const person = await directPeer(chat);
    const profile = person ? (await cachedPerson(person)).profile : null;
    if (!profile) return keptFace(chat);
    const face = profile.avatar ? await small(profile.avatar) : null;
    keep(chat, face);
    return face;
  } catch {
    return keptFace(chat);
  }
}

/** Signed out: nobody's picture stays. */
export function forgetFaces(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept either.
  }
}
