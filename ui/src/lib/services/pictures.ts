import { cachedPerson } from './people.ts';
import { scopeImageUrl } from './scopeImages.ts';

interface Drawn {
  creator?: string | null;
  picture?: string | null | undefined;
  cover?: string | null | undefined;
}

/** Ask for the pictures `drawn` needs as soon as they're known, not once it has been put on the
 * page: that is a third of a second later on a phone (ADR 0205). Each is read once. */
export function askForPictures(...drawn: Drawn[]): void {
  for (const { creator, picture, cover } of drawn) {
    if (creator) void cachedPerson(creator).catch(() => undefined);
    for (const image of [picture, cover]) if (image) void scopeImageUrl(image);
  }
}
