// Steps for demo-economy.mjs (owner, 2026-12-02): links between spaces, pull requests,
// activities, posts with several photos and a private community, on top of steps.mjs,
// places.mjs and social.mjs.
import { BASE } from '../lib.mjs';
import { createActivity } from '../activityWizard.mjs';

const takePart = (page) => page.getByRole('tab', { name: /^(Take part|Participation)$/ });

/** Opens `url` and waits for its heading (reloading while gossip catches up). */
export async function openSpace(page, url) {
  for (let i = 0; i < 10; i++) {
    await page.goto(url);
    const ok = await page
      .locator('.project-detail h1')
      .waitFor({ state: 'attached', timeout: 60_000 })
      .then(() => true, () => false);
    if (ok) return;
  }
  throw new Error(`never opened ${url}`);
}

/** An activity on the space at `url` at its usual place, on its first plan stage. */
export async function activity(page, url, { title, role = 'Helping hands', note, start, end }) {
  await openSpace(page, url);
  await takePart(page).click();
  await page.getByRole('radio', { name: /^Activities/ }).click({ timeout: 5_000 }).catch(() => {});
  await page.getByRole('button', { name: /^Add( activity)?$/ }).first().click();
  const item = page.locator('.phase-menu-item', { hasText: 'Activity' });
  if (await item.count()) await item.first().click();
  await createActivity(page, { title, usual: true, stage: true, role, note, start, end });
  // The agenda row names it (not a heading).
  await page.getByText(title).first().waitFor({ timeout: 90_000 });
}

/** A pull request on the software space at `url`. */
export async function pullRequest(page, url, { title, number, link, about }) {
  await openSpace(page, url);
  await takePart(page).click();
  await page.getByRole('radio', { name: /^Code/ }).click({ timeout: 20_000 }).catch(() => {});
  // An empty queue offers "Propose a change"; otherwise the dock's Add ▾ › Pull request.
  const propose = page.getByRole('button', { name: /Propose a change/ });
  if (await propose.waitFor({ timeout: 20_000 }).then(() => true, () => false)) await propose.click();
  else {
    // Add ▾ lives on the Activities tab's calendar.
    await page.getByRole('radio', { name: /^Activities/ }).click({ timeout: 10_000 }).catch(() => {});
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByRole('dialog', { name: 'Add' }).getByRole('button', { name: /Pull request/ }).click();
  }
  const submit = page.getByRole('dialog', { name: 'Submit pull request' });
  const step = () => submit.getByRole('button', { name: 'Next' }).click();
  await submit.getByPlaceholder('Pull request title').fill(title);
  await step();
  await submit.getByPlaceholder('PR number or ID').fill(number);
  await submit.getByPlaceholder('Pull request URL').fill(link);
  await step();
  await submit.getByPlaceholder('What does this pull request change?').fill(about);
  await step();
  await submit.getByRole('button', { name: 'Submit for approval' }).click();
  await submit.waitFor({ state: 'hidden', timeout: 60_000 });
}

/** `page` proposes a link from the space at `url` (titled `title`) to `other` (at
 * `otherUrl`); every one of `voters` then approves both sides. */
export async function link(page, { url, title, other, otherUrl, why, voters }) {
  await openSpace(page, url);
  await page.getByRole('tab', { name: 'Links' }).click();
  await page.getByRole('button', { name: /Propose a link/ }).click({ timeout: 120_000 });
  const composer = page.getByRole('dialog', { name: 'Link a project' });
  for (let i = 0; ; i++) {
    await composer.getByLabel('Search by name').fill(other);
    const hit = composer.locator('.link-result', { hasText: other });
    if (await hit.waitFor({ timeout: 5000 }).then(() => true, () => false)) {
      await hit.first().click();
      break;
    }
    if (i >= 30) throw new Error(`${other} never showed in link search`);
    await composer.getByLabel('Search by name').fill('');
  }
  await composer.getByRole('button', { name: 'Next', exact: true }).click();
  await composer.getByLabel('Why are these linked?').fill(why);
  await composer.getByRole('button', { name: 'Propose link' }).click();
  await composer.waitFor({ state: 'hidden', timeout: 120_000 });
  for (const v of voters) {
    await vote(v, url, other);
    await vote(v, otherUrl, title);
  }
}

async function vote(page, url, title) {
  for (let i = 0; i < 30; i++) {
    await openSpace(page, url);
    await page.getByRole('tab', { name: 'Links' }).click();
    const card = page.locator('.request-stack .link-card', { hasText: title }).first();
    if (await card.waitFor({ timeout: 8_000 }).then(() => true, () => false)) {
      if (!(await card.getAttribute('class'))?.includes('expanded')) await card.locator('.toggle-button').click();
      const yes = card.getByRole('button', { name: 'Yes', exact: true, disabled: false }).first();
      if (await yes.count()) await yes.click();
      await page.waitForTimeout(7000);
      return;
    }
    await page.waitForTimeout(3000);
  }
}

/** A post with several photos (PNG buffers). */
export async function photoPost(page, text, photos) {
  await page.goto(BASE);
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('menuitem', { name: /Post/ }).click();
  await page.getByLabel(/What's on your mind/).fill(text);
  if (photos.length) {
    const files = photos.map((buffer, i) => ({ name: `photo-${i + 1}.png`, mimeType: 'image/png', buffer }));
    await page.getByLabel('Photos for this post').setInputFiles(files);
    await page.locator('.post-photo-pick img').nth(photos.length - 1).waitFor({ timeout: 30_000 });
  }
  await page.getByRole('button', { name: 'Publish post' }).last().click();
  await page.locator('.linked-body.detail').first().waitFor({ timeout: 120_000 });
}

/** A private (invite-only) community; returns nothing (a taken handle is fine). */
export async function privateCommunity(page, handle, about) {
  await page.goto(`${BASE}/create/community`);
  await page.getByLabel(/Community handle/).fill(handle);
  await page.getByLabel('Openness').selectOption('invite_only');
  await page.getByLabel(/Description/).fill(about);
  await page.getByRole('button', { name: 'Create community' }).click();
  await page.getByRole('heading', { name: handle }).or(page.getByText('already used')).first().waitFor({ timeout: 120_000 });
}

/** A made-up photo: a sky, ground and simple shapes, rendered to PNG by the browser. */
export async function scene(page, { sky = '#8ec5f0', ground = '#7ab55c', shapes = '' }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900">
    <rect width="1200" height="560" fill="${sky}"/><rect y="560" width="1200" height="340" fill="${ground}"/>
    <circle cx="1020" cy="140" r="70" fill="#ffd75e" opacity=".9"/>${shapes}</svg>`;
  const tab = await page.context().newPage();
  try {
    await tab.setViewportSize({ width: 1200, height: 900 });
    await tab.setContent(`<body style="margin:0">${svg}</body>`);
    return await tab.screenshot({ type: 'png' });
  } finally {
    await tab.close();
  }
}

/** Scenes for the photo posts. */
export const SCENES = {
  bowl: { ground: '#b9b4aa', shapes: '<ellipse cx="600" cy="690" rx="420" ry="130" fill="#8f8a80"/><ellipse cx="600" cy="680" rx="330" ry="90" fill="#a7a298"/><rect x="180" y="600" width="60" height="140" fill="#6f6a60"/>' },
  formwork: { ground: '#a0764f', shapes: '<rect x="150" y="600" width="900" height="40" fill="#d9b27c"/><rect x="150" y="700" width="900" height="40" fill="#d9b27c"/><rect x="300" y="470" width="30" height="170" fill="#444"/><rect x="800" y="470" width="30" height="170" fill="#444"/>' },
  truck: { sky: '#cfe3ef', ground: '#6b6f73', shapes: '<rect x="320" y="470" width="420" height="200" rx="14" fill="#3f8f61"/><rect x="740" y="530" width="160" height="140" rx="12" fill="#2f6f4a"/><circle cx="420" cy="690" r="46" fill="#222"/><circle cx="820" cy="690" r="46" fill="#222"/>' },
  bikes: { sky: '#f6d7b0', ground: '#7b7f84', shapes: '<circle cx="380" cy="700" r="80" fill="none" stroke="#222" stroke-width="14"/><circle cx="620" cy="700" r="80" fill="none" stroke="#222" stroke-width="14"/><rect x="430" y="560" width="160" height="90" rx="10" fill="#c8312f"/>' },
  kitchen: { sky: '#f3ece1', ground: '#c9b79c', shapes: '<rect x="200" y="520" width="800" height="60" fill="#8a5a33"/><circle cx="420" cy="500" r="70" fill="#d08a2c"/><circle cx="640" cy="500" r="80" fill="#3f8f61"/><circle cx="840" cy="505" r="60" fill="#c8312f"/>' },
};
