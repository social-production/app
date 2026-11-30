import type { Avatar } from '#lib/domain/people.ts';

/** The signed-in person's display name and photo for the top bar, the More menu and the
 * composers (set by the app shell). */
export const viewer = $state<{ name: string; avatar: Avatar | null }>({ name: '', avatar: null });
