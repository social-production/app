import brandLogo from '#lib/assets/brand/app-icon-no-background-full-white.png';
import {
  BRAND,
  INK,
  SOFT_INK,
  canvasOf,
  drawCover,
  fillRound,
  font,
  loadFonts,
  loadImage,
} from '#lib/components/qr/canvasKit.ts';
import { drawQrPanel, qrMatrix } from '#lib/components/qr/qr.ts';
import type { Avatar } from '#lib/domain/people.ts';
import { t } from '#lib/i18n/index.ts';

import { resolve } from '$app/paths';

/**
 * Your profile's QR sticker (Profile QR mockup, owner 2026-12-01): your picture and name over
 * the code, as a square card like a project's QR sticker. The code holds your profile's link.
 */
export interface ProfileCode {
  url: string;
  canvas: HTMLCanvasElement;
}

export function profileUrl(agent: string): string {
  return new URL(resolve('/profile/[agent]', { agent }), location.origin).href;
}

const W = 900;
const H = 1080;

function avatarSrc(avatar: Avatar | null): string | null {
  if (!avatar) return null;
  return URL.createObjectURL(new Blob([avatar.bytes.slice()], { type: avatar.mime }));
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  picture: HTMLImageElement | null,
  name: string,
): void {
  const [x, y, d] = [90, 80, 132];
  if (picture) drawCover(ctx, picture, [x, y, d, d], d / 2);
  else {
    fillRound(ctx, [x, y, d, d], d / 2, BRAND);
    ctx.fillStyle = '#ffffff';
    ctx.font = font(700, 60);
    ctx.textAlign = 'center';
    ctx.fillText((name[0] ?? '?').toUpperCase(), x + d / 2, y + d / 2 + 21);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = INK;
  ctx.font = font(800, 52);
  let shown = name;
  while (shown.length > 1 && ctx.measureText(shown).width > W - 360) shown = shown.slice(0, -1);
  ctx.fillText(shown === name ? name : `${shown}…`, x + d + 32, y + 64);
  ctx.fillStyle = SOFT_INK;
  ctx.font = font(600, 32);
  ctx.fillText('Social Production', x + d + 32, y + 110);
}

export async function profileCode(
  agent: string,
  name: string,
  avatar: Avatar | null,
): Promise<ProfileCode> {
  const url = profileUrl(agent);
  const src = avatarSrc(avatar);
  const [picture, logo] = await Promise.all([loadImage(src), loadImage(brandLogo), loadFonts()]);
  if (src) URL.revokeObjectURL(src);
  const [canvas, ctx] = canvasOf(W, H);
  fillRound(ctx, [0, 0, W, H], 64, '#ffffff');
  drawFace(ctx, picture, name || t('Unnamed'));
  drawQrPanel(ctx, qrMatrix(url), [120, 270, 660], logo, 0, 0);
  ctx.fillStyle = SOFT_INK;
  ctx.font = font(700, 34);
  ctx.textAlign = 'center';
  ctx.fillText(t('Scan to open my profile'), W / 2, 1010);
  return { url, canvas };
}

export function codeBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((ok, fail) =>
    canvas.toBlob((b) => (b ? ok(b) : fail(new Error('No image'))), 'image/png'),
  );
}
