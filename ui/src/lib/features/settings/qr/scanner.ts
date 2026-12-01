/**
 * Reads QR codes from the camera or a photo (Profile QR mockup, owner 2026-12-01). The
 * browser's own BarcodeDetector where it has one (Chrome on Android), else jsQR, loaded only
 * when the scanner opens.
 */
type Source = HTMLVideoElement | HTMLImageElement | ImageBitmap;
type Detect = (src: Source) => Promise<string | null>;

interface DetectorLike {
  detect: (src: Source) => Promise<{ rawValue: string }[]>;
}
interface DetectorClass {
  new (options: { formats: string[] }): DetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
}

/** The longest side frames are scaled to before jsQR reads them. */
const SIDE = 720;

async function native(): Promise<Detect | null> {
  const Detector = (globalThis as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
  if (!Detector) return null;
  try {
    const formats = (await Detector.getSupportedFormats?.()) ?? ['qr_code'];
    if (!formats.includes('qr_code')) return null;
    const detector = new Detector({ formats: ['qr_code'] });
    return async (src) => (await detector.detect(src))[0]?.rawValue ?? null;
  } catch {
    return null;
  }
}

function sizeOf(src: Source): [number, number] {
  if (src instanceof HTMLVideoElement) return [src.videoWidth, src.videoHeight];
  if (src instanceof HTMLImageElement) return [src.naturalWidth, src.naturalHeight];
  return [src.width, src.height];
}

async function fallback(): Promise<Detect> {
  const { default: jsQR } = await import('jsqr');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return async (src) => {
    const [w, h] = sizeOf(src);
    if (!ctx || !w || !h) return null;
    const scale = Math.min(1, SIDE / Math.max(w, h));
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(img.data, img.width, img.height)?.data ?? null;
  };
}

let detecting: Promise<Detect> | null = null;
const detector = (): Promise<Detect> => (detecting ??= native().then((d) => d ?? fallback()));

export type CameraProblem = 'refused' | 'missing' | 'failed';

export interface Camera {
  stop: () => void;
  /** Turns the torch on or off, where the camera has one. */
  torch: ((on: boolean) => Promise<void>) | null;
}

function problemOf(e: unknown): CameraProblem {
  const name = e instanceof DOMException ? e.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'refused';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'missing';
  return 'failed';
}

function torchOf(track: MediaStreamTrack | undefined): Camera['torch'] {
  const caps = track?.getCapabilities?.() as { torch?: boolean } | undefined;
  if (!track || !caps?.torch) return null;
  return (on) => track.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] });
}

/** Shows the back camera in `video` and calls `onCode` with the first code it reads. */
export async function startCamera(
  video: HTMLVideoElement,
  onCode: (text: string) => void,
): Promise<Camera | CameraProblem> {
  if (!navigator.mediaDevices?.getUserMedia) return 'missing';
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
  } catch (e) {
    return problemOf(e);
  }
  video.srcObject = stream;
  await video.play().catch(() => {});
  const detect = await detector();
  let live = true;
  const tick = async (): Promise<void> => {
    if (!live) return;
    const text = video.readyState >= 2 ? await detect(video).catch(() => null) : null;
    if (!live) return;
    if (text) onCode(text);
    else setTimeout(() => void tick(), 180);
  };
  void tick();
  return {
    stop: () => {
      live = false;
      stream.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    },
    torch: torchOf(stream.getVideoTracks()[0]),
  };
}

/** Reads a code from a saved photo or screenshot. */
export async function readPhoto(file: File): Promise<string | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  try {
    return await (
      await detector()
    )(bitmap);
  } finally {
    bitmap.close();
  }
}
