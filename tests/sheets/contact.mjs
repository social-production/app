// Many small pictures on one page, each with its name under it, as PNG files.
import { readFileSync } from 'node:fs';

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export async function contactSheet(browser, pictures, file, { columns = 6, width = 195, title = '', scale = 1, middle = false } = {}) {
  const page = await browser.newPage({ viewport: { width: columns * (width + 14) + 26, height: 600 }, deviceScaleFactor: scale });
  const cells = pictures.map(
    ({ path, name, state }) =>
      `<figure><img src="data:image/${path.endsWith('.jpg') ? 'jpeg' : 'png'};base64,${readFileSync(path).toString('base64')}"><figcaption><b>${escape(name)}</b> ${escape(state)}</figcaption></figure>`,
  );
  await page.setContent(`<style>
    body { margin: 0; padding: 20px; background: #d9dce1; font: 11px/1.3 system-ui, sans-serif; color: #15181c }
    h1 { margin: 0 0 14px; font-size: 17px }
    main { display: grid; grid-template-columns: repeat(${columns}, ${width}px); gap: 14px }
    figure { margin: 0 } img { display: block; width: 100%; ${middle ? 'aspect-ratio: 1.15; object-fit: cover; object-position: center top;' : ''} border-radius: 8px; box-shadow: 0 1px 4px #0003 }
    figcaption { margin-top: 5px }
  </style>${title ? `<h1>${escape(title)}</h1>` : ''}<main>${cells.join('')}</main>`);
  await page.screenshot({ path: file, fullPage: true, ...(file.endsWith('.jpg') ? { type: 'jpeg', quality: 72 } : {}) });
  await page.close();
}
