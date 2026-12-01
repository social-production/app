import brandLogo from '#lib/assets/brand/app-icon-no-background-full-white.png';
import { spaceHref } from '#lib/components/cards/spaceHref.ts';
import { spaceKind } from '#lib/domain/commentNotes.ts';
import type { Charter } from '#lib/domain/projects.ts';
import { tagRef } from '#lib/domain/scopes.ts';
import { t } from '#lib/i18n/index.ts';
import { scopeImageUrl } from '#lib/services/scopeImages.ts';

import { loadFonts, loadImage } from '#lib/components/qr/canvasKit.ts';
import type { CardData } from './cardParts.ts';
import { qrMatrix } from '#lib/components/qr/qr.ts';

/** The card's facts: the charter's title, first channel, type, summary and place, its page's
 * link as a QR code, and its picture and the app's logo as loaded images. */
export async function cardData(id: string, charter: Charter): Promise<CardData> {
  const url = new URL(spaceHref(charter.mode, id), location.origin).href;
  const [picture, logo] = await Promise.all([
    charter.picture ? scopeImageUrl(charter.picture).then(loadImage, () => null) : null,
    loadImage(brandLogo),
    loadFonts(),
  ]);
  const tag = charter.tags[0];
  const kind = t(spaceKind(charter.mode));
  return {
    title: charter.title,
    kind: tag ? `#${tagRef(tag).label} · ${kind}` : kind,
    summary: charter.description,
    // "Fitzroy Town Hall, 201, Napier Street, …" → its first two parts.
    place: charter.location_label.split(',').slice(0, 2).join(',').trim(),
    url,
    qr: qrMatrix(url),
    picture,
    logo,
  };
}

export { saveFile } from '#lib/components/qr/saveFile.ts';
