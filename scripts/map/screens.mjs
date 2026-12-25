// How to reach each screen for its picture, by id. `as`: "guest" is someone signed out, "other" the
// second founder; everyone else is the first founder of the local seed. The names are the demo
// content's (tests/e2e/demo-*.mjs, readme-shots.mjs and scripts/map/more-content.mjs).
const KITCHEN = 'Footscray community kitchen';
const PLAN = 'Coburg Lake skatepark';
const SERVICE = 'Inner North street and rubbish removal';
const SOFTWARE = 'Courier routes app';
const EVENT = 'Skatepark design night';
const MANAGER = 'Demo Northside Commons Inc.';
const REQUEST = 'Help moving a couch';
const THREAD = 'What should we cook when it is hot?';
const PART = 'Participation';

const at = (path, then) => ({ go: async (t) => (await t.open(path), await then?.(t)) });
const guest = (path, then) => ({ as: 'guest', ...at(path, then) });
const place = (name, tab, then) => ({ go: async (t) => (await t.place(name, tab), await then?.(t)) });
const rail = (tab) => at('/', async (t) => {
  await t.button('Open activity');
  await t.page.locator('.right-rail [role=tab]').first().waitFor({ timeout: 30_000 });
  if (tab) await t.page.locator('.right-rail [role=tab]', { hasText: tab }).click();
  await t.settle(4000);
});
const chat = (name, then) => at('/messages', async (t) => {
  await t.page.locator('.conversation-row', { hasText: name }).first().click({ timeout: 45_000 });
  await t.settle(1500);
  await then?.(t);
});
const part = (id) => at(`/settings#${id}`, async (t) => {
  await t.page.locator(`#${id}`).waitFor({ timeout: 45_000 });
  await t.settle(1500);
  await t.page.locator(`#${id}`).evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 70));
});
const firstCard = '.surface';
const home = (then, as) => ({ as, go: async (t) => (await t.open('/'), await t.page.locator(firstCard).first().waitFor({ timeout: 45_000 }), await t.settle(1500), await then?.(t)) });

export const SCREENS = {
  'shell.top-bar': home((t) => t.mark('.topbar')),
  'shell.bottom-bar': home((t) => t.mark('.mobile-bottom-nav')),
  'shell.create-menu': home((t) => t.button('Create')),
  'shell.networks': home((t) => t.button('Open networks')),
  'shell.activity': rail(),
  'shell.activity-coming-up': rail('Coming up'),
  'shell.activity-votes': rail('Votes'),
  'shell.activity-requests': rail('Requests'),
  'shell.sign-in-notice': { as: 'guest', go: async (t) => (await t.place(THREAD), await t.page.getByRole('button', { name: 'Vote up' }).first().click()) },
  'search.results': guest('/search?q=kitchen', (t) => t.page.locator('main a').first().waitFor({ timeout: 45_000 })),

  'account.sign-up': guest('/onboarding', (t) => t.tab('Sign up')),
  'account.log-in': guest('/onboarding', (t) => t.tab('Log in')),
  'account.this-device': guest('/link-device', (t) => t.page.getByText('Waiting for your other device').waitFor({ timeout: 30_000 })),
  'account.add-device': at('/link-device', (t) => t.page.getByRole('radio', { name: 'Enter a code' }).click()),
  'account.how-to-delete': guest('/delete-account'),

  'home.feed': home(undefined, 'guest'),
  'home.mine': at('/', async (t) => (await t.tab('Home'), await t.settle(2500))),
  'home.region': at('/', async (t) => (await t.tab('Region'), await t.settle(2500))),
  'home.empty': guest('/', async (t) => (await t.tab('Region'), await t.settle(1500))),
  'home.region-filters': at('/', async (t) => (await t.tab('Region'), await t.settle(1500), await t.button('Feed filters'))),
  'home.card': home((t) => t.mark(firstCard), 'guest'),

  'project.details': place(KITCHEN),
  'project.event': place(EVENT),
  'project.take-part': place(PLAN, PART),
  'project.commons': place('Saturday working bee', 'Commons'),
  'project.commons-manager': place(MANAGER, 'Commons'),
  'project.chat': place(KITCHEN, 'Chat'),
  'project.links': place(PLAN, 'Links'),
  'project.history': place(KITCHEN, 'History'),
  'project.dock': place(KITCHEN, undefined, (t) => t.mark('.dock-row')),
  'project.dock-guest': { as: 'guest', go: async (t) => (await t.place(KITCHEN), await t.mark('.dock-row')) },
  'project.dock-more': place(KITCHEN, undefined, (t) => t.button('More actions')),
  'project.member-menu': place(KITCHEN, undefined, async (t) => (await t.button('More actions'), await t.page.getByRole('menuitem', { name: 'Members' }).click(), await t.button(/^More for /, false))),
  'take-part.proposal': place('Hope Street', PART),
  'take-part.plan': place(PLAN, PART, (t) => t.page.locator('.plan-card').first().scrollIntoViewIfNeeded({ timeout: 45_000 })),
  'take-part.activity': place(KITCHEN, PART),
  'take-part.closed': place('Lantern walk by the creek', PART),
  'take-part.dock': place(KITCHEN, PART, (t) => t.mark('.dock-row')),
  'software.code': place(SOFTWARE, PART, (t) => t.page.getByRole('radio', { name: /^Code/ }).click({ timeout: 45_000 })),
  'service.requests': place(SERVICE, PART, (t) => t.page.getByRole('radio', { name: /^Requests/ }).click({ timeout: 45_000 })),
  'distribution.produced': place(KITCHEN, PART, (t) => t.page.getByRole('radio', { name: /^Produced/ }).click({ timeout: 45_000 })),

  'commons.things': guest('/assets', async (t) => (await t.tab('Commons'), await t.settle(2500))),
  'commons.mine': at('/assets?tab=mine', (t) => t.settle(4000)),
  'commons.funds': guest('/assets', async (t) => (await t.tab('Funds'), await t.settle(2500))),
  'commons.groups': guest('/assets', async (t) => (await t.tab('Groups'), await t.settle(2500))),
  'commons.holders': guest('/assets', async (t) => (await t.tab('Holders'), await t.settle(2500))),
  'commons.holder': at('/assets', async (t) => {
    await t.tab('Holders');
    await t.page.getByRole('link', { name: /Northside/ }).first().click({ timeout: 45_000 });
    await t.settle(2500);
  }),
  'commons.guide': guest('/assets/guide'),

  'request.details': place(REQUEST),
  'request.chat': place(REQUEST, 'Chat'),
  'request.links': place(REQUEST, 'Links'),
  'request.dock': place(REQUEST, undefined, (t) => t.mark('.dock-row')),
  'thread.page': place(THREAD),
  'post.page': { as: 'guest', go: async (t) => {
    await t.open('/');
    const link = t.page.locator('main a[href^="/posts/"]').first();
    await link.waitFor({ state: 'attached', timeout: 60_000 });
    await t.open(await link.getAttribute('href'));
  } },
  'thread.actions': place(THREAD, undefined, (t) => t.mark('.item-actions')),
  'thread.sort-menu': place(THREAD, undefined, (t) => t.button('Sort comments', false)),
  'thread.comment': place(THREAD, undefined, (t) => t.mark('.comment-card')),
  'post.comment': { as: 'guest', go: async (t) => {
    await SCREENS['post.page'].go(t);
    await t.page.locator('.comment-card .comment-body, .comment-card [role=link]').first().click({ timeout: 45_000 });
    await t.settle(1500);
  } },

  'channel.page': guest('/channels/food', (t) => t.settle(2000)),
  'channel.community': at('/communities/elm-street-crew', (t) => t.settle(1500)),
  'channel.platform': at('/platform', (t) => t.settle(2000)),
  'channel.invite': at('/communities/elm-street-crew', (t) => t.button(/^Invite people to /, false)),
  'channel.join-with-invite': { as: 'other', go: async (t) => (await t.open('/communities/elm-street-crew'), await t.button(/^Join .* with invite/, false)) },

  'map.panel': guest('/', async (t) => (await t.button('Open map'), await t.settle(6000))),
  'map.page': guest('/map', (t) => t.settle(6000)),

  'messages.list': at('/messages', (t) => t.page.locator('.conversation-row').first().waitFor({ timeout: 45_000 })),
  'messages.public': at('/messages', async (t) => (await t.tab(/^Public/), await t.settle(2500))),
  'messages.chat': chat('jordan'),
  'messages.public-chat': at('/messages', async (t) => {
    await t.tab(/^Public/);
    await t.page.locator('.conversation-row', { hasText: KITCHEN }).first().click({ timeout: 45_000 });
    await t.settle(1500);
  }),
  'messages.about': chat('jordan', (t) => t.button(/^About /, false)),
  'messages.about-space': at('/messages', async (t) => {
    await SCREENS['messages.public-chat'].go(t);
    await t.button(/^About /, false);
  }),
  'messages.bubble-menu': chat('jordan', (t) => t.page.locator('.chat-log').getByText('Can you bring the big pot').first().click({ button: 'right' })),
  'call.screen': chat('jordan', async (t) => (await t.button(/^Call /, false), await t.settle(1500), await t.page.getByRole('button', { name: 'Allow microphone' }).click({ timeout: 4000 }).catch(() => {}), await t.page.locator('.call-screen').waitFor({ timeout: 20_000 }))),

  'calendar.week': at('/calendar', (t) => t.settle(6000)),
  'calendar.month': at('/calendar', async (t) => (await t.button('Month'), await t.settle(6000))),
  'notifications.page': at('/notifications', (t) => t.settle(2500)),
  'invites.page': at('/invites', (t) => t.page.locator('.invites li').first().waitFor({ timeout: 90_000 })),

  'profile.page': guest('/search?q=maya', async (t) => {
    await t.page.locator('main a[href^="/profile/"]').first().click({ timeout: 45_000 });
    await t.settle(3000);
  }),
  'profile.own': at('/profile', (t) => t.settle(2500)),
  'profile.menu': at('/people', async (t) => {
    await t.page.locator('main a[href^="/profile/"]', { hasText: 'jordan' }).first().click({ timeout: 45_000 });
    await t.settle(1500);
    await t.button(/^More for /, false);
  }),
  'people.page': at('/people', (t) => t.settle(1500)),
  'network.page': guest('/network', (t) => t.settle(2500)),

  'settings.page': at('/settings', (t) => t.settle(1500)),
  'settings.appearance': part('settings-appearance'),
  'settings.regional': part('settings-regional'),
  'settings.notifications': part('settings-notifications'),
  'settings.devices': part('settings-devices'),
  'settings.privacy': part('settings-privacy'),
  'settings.blocked': part('settings-blocked'),
  'settings.account': part('settings-account'),

  'about.page': guest('/about'),
  'about.how': guest('/about', (t) => t.tab(/How/)),
  'about.decisions': guest('/about', (t) => t.tab(/Decisions/)),
  'about.network': guest('/about', (t) => t.tab(/network/i)),
  'feedback.list': guest('/feedback', (t) => t.settle(1500)),
  'feedback.item': guest('/feedback', async (t) => (await t.page.getByText('The map forgets my place').first().click({ timeout: 45_000 }), await t.settle(1500))),
};
