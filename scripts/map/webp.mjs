// Turns a screenshot into a small WebP with the browser itself, so no image tools are needed.
const WIDTH = 585; // 390 px at one and a half times, sharp enough on a phone
const MOST = 34_000;

/** `encode(png)` → WebP bytes: lower quality step by step until the file is small enough. */
export async function encoder(browser) {
  const page = await browser.newPage();
  await page.setContent('<canvas></canvas>');
  const once = (base64) =>
    page.evaluate(async ([data, width, most]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = Math.round((image.height * width) / image.width);
      const c = canvas.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (let quality = 0.7; ; quality -= 0.12) {
        const url = canvas.toDataURL('image/webp', quality);
        if (url.length * 0.75 < most || quality < 0.25) return url.split(',')[1];
      }
    }, [base64, WIDTH, MOST]);
  let last = Promise.resolve();
  return (png) => {
    const mine = last.then(() => once(png.toString('base64')));
    last = mine.catch(() => {});
    return mine.then((data) => Buffer.from(data, 'base64'));
  };
}
