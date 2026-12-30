// Made-up people, projects and things, for pictures of sheets. Nothing here is real.
import { followNotifications } from '#lib/domain/notifications.ts';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const now = Date.now();
export const micros = (ms) => (now + ms) * 1000;
const millis = (ms) => now + ms;
export const names = { maria: 'maria', sam: 'sam', leila: 'leila', tom: 'tom', ines: 'ines' };

/** A one-dot picture: Leila has a photo. */
const face = {
  mime: 'image/png',
  bytes: Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0)),
};
export const person = (agent) => ({
  agent,
  profile: { name: agent, bio: 'I fix bikes on Saturdays.', home_area: 'Fitzroy, Victoria', avatar: agent === 'leila' ? face : null },
  standing: { level: 'Full', founder: false, vouchers: ['sam', 'leila'], deactivated: false },
});
export const contacts = ['sam', 'leila', 'tom', 'ines'].map((name) => ({ agent: name, name }));
export const findPeople = async (q) => contacts.filter((c) => c.name.includes(q.toLowerCase()));

/** Who asked to follow you; `follows.followers` is set by the case. */
const asking = (agent, i) => ({ agent, status: 'pending', since: micros(-(i + 1) * HOUR), acceptedAt: null, privacy: [] });
export const follows = { requiresApproval: true, privacy: [], following: [], myStatus: null, followers: [] };
export const wantToFollow = (...agents) => void (follows.followers = agents.map(asking));
/** Helping while charging, as an Android phone reports it (ADR 0183). */
const GB = 1024 ** 3;
export const charging = {};
export const charge = (more) => void Object.assign(charging, { on: true, limitGb: 5, mayHelp: true, freeBytes: 41 * GB, state: 'helping', copyBytes: 1.2 * GB, ownBytes: 0.3 * GB, ...more });
charge();
/** A child abuse report waiting for a moderator (ADR 0184): never what it is about. */
export const urgent = [];
export const reportUrgent = (waiting) => void urgent.splice(0, urgent.length, ...(waiting ? [{ report: 'r1', at: micros(-12 * 60_000), seed: 's1', message: null, kind: 'post', author: 'river', authorName: 'river', said: '', people: 2 }] : []));
export const notes = () => followNotifications(follows).map((n) => ({ ...n, isUnread: false }));

const place = (displayLabel) => ({
  mode: 'physical', displayLabel, providerPlaceId: null, latitude: -37.8, longitude: 144.98,
  region: 'Victoria', country: 'Australia', precision: 'exact', isOnline: false,
});
export const hall = place('Community hall, Fitzroy');
export const places = { search: async () => [hall], failure: () => 'Places can’t be searched now.' };

export const charter = {
  title: 'Community kitchen', description: 'Cook together every Thursday and share the meals.',
  mode: 'productive', subtype: 'standard', location_label: 'Community hall, Fitzroy', place: null,
  phase: 'phase-2', tags: ['#food'], picture: null, cover: null,
};

const tally = (more) => ({
  yes: 4, no: 1, neutral: 0, population: 12, required: 6, status: 'Open', myVote: null, settled: false, ...more,
});
export const plan = (more = {}, votes = {}) => ({
  id: 'plan1', author: 'sam', createdAt: micros(-2 * DAY),
  plan: {
    kind: 'Production', title: 'Cook on Thursdays in the hall', description: 'Two cooks and four helpers make 60 meals.',
    demand_note: '', subtype: 'standard', repository_url: null, location: 'Community hall, Fitzroy', place: null,
    recipients: null, stages: [{ title: 'Set up the kitchen', details: 'Pots, gas and tables.', start_date: null, end_date: null }],
  },
  tally: tally(votes), approved: false, leader: null, average: null,
  criteria: ['realistic', 'fair'].map((id, i) => ({
    id, label: i ? 'Is the work shared fairly?' : 'Can this be done?', kind: 'Rubric', mine: null, count: 2, average: 4,
  })),
  ...more,
});
export const proposal = (more = {}) => ({
  id: 'v1', author: 'sam', kind: { Update: { body: 'Twelve bikes fixed on Saturday. Thanks to everyone who came.' } },
  createdAt: micros(-DAY), yes: 4, no: 1, neutral: 0, population: 12, required: 6, status: 'Open', closedAt: null,
  myVote: null, settled: false, added: 0, missing: 0, challengeUntil: null, canChallenge: false, proposer: 'sam', ...more,
});

export const body = {
  id: 'b1', legalName: 'Fitzroy Commons Inc.', form: 'Incorporated association', registration: 'A0099999X',
  jurisdictions: ['AU-VIC'], agreement: 1, constitution: null, appliedAt: micros(-60 * DAY), founder: 'maria',
  purchasers: ['maria', 'sam'], standing: 'approved', graceEnds: null, support: 9, oppose: 1, quorum: 5, myMark: null,
  project: 'm1', pay: 'https://pay.example.org/commons', insurance: 'Public liability, renews in March',
};
export const managers = [{ id: 'm1', title: 'Fitzroy tool library', body }];
export const drill = {
  id: 'a1', name: 'Cordless drill', category: 'tools', counting: 'each', count: 3, unit: null, status: 'held',
  description: 'With two batteries and a charger.', placeLabel: 'Tool library, Fitzroy', lent: 1, damageReports: 0,
  donated: true, photo: null, holderId: 'b1',
};
export const flour = { ...drill, id: 'a2', name: 'Flour', category: 'food', counting: 'quantity', count: 40, unit: 'kg', lent: 0 };
export const fund = {
  id: 'f1', title: 'Cargo bike', description: 'For deliveries.', total: 240000, raised: 90000, currency: 'AUD', donors: 7,
  useUp: false, deadline: millis(20 * DAY), stage: 'raising', band: 'mid', holder: 'b1', owed: [{ donation: 'd1', amount: 5000 }], buyer: null,
};
const step = (side, signer, ms) => ({ side, signer, at: millis(ms), note: 'In good shape.', photos: [] });
export const loan = (more = {}) => ({
  id: 'r1', asset: 'a1', count: 1, useUp: false, from: millis(-3 * DAY), until: millis(4 * DAY), forUser: false, note: '',
  getting: 'Collect', status: 'passed', won: true, handedOver: false, mirrored: true, custodian: 'leila', forSpace: 'Community kitchen',
  returned: null, sent: null, received: null, steps: [], state: 'booked', daysOverdue: 0, ...more,
});
export const lent = [step('Sent', 'sam', -3 * DAY), step('Received', 'leila', -2 * DAY)];

const batch = {
  item: 'Veggie boxes', amount: 20, unit: 'boxes', photo: null, useBy: micros(3 * DAY), method: 'first_come', to: null,
  from: null, follows: null, each: 1, holder: null, durable: false,
};
export const stock = (status, more = {}, batchMore = {}) => ({
  id: 's1', batch: { ...batch, ...batchMore }, author: 'sam', createdAt: now - DAY, status, view: null, arrival: null, check: null,
  vote: { yes: 3, no: 0, required: 5, population: 9, myVote: null }, ...more,
});
export const list = (more = {}) => ({
  batch: 's1', rule: 'first_come', item: 'Veggie boxes', unit: 'boxes', amount: 20, each: 1, durable: false, holder: null,
  rotation: false, inStock: 14, goneOff: false, waiting: 3, onList: true, order: ['sam', 'maria', 'leila'], given: 3, decided: true,
  handOut: { activity: 'x1', title: 'Thursday hand-out', startsAt: micros(-HOUR), endsAt: micros(HOUR) },
  received: [], missed: [], ticks: [], handsOut: true, share: 1, left: 14, spare: 11, walkUps: 0, ...more,
});

const role = (label, more = {}) => ({
  index: 0, label, required: 2, maximum: 4, description: '', people: ['sam'], takenAt: [micros(-DAY)], suggestion: null, declined: [], ...more,
});
export const activity = (more = {}) => ({
  id: 'x1', author: 'sam', createdAt: micros(-3 * DAY), title: 'Cook Thursday’s meals', startsAt: micros(2 * DAY), endsAt: micros(2 * DAY + 3 * HOUR),
  online: false, place: 'Community hall, Fitzroy', meetingUrl: null, note: 'Bring an apron.', planStage: null, myRole: null, rolesOpen: true,
  ratings: [], canRate: false, safety: null, booking: null, roles: [role('Cook'), role('Helper', { index: 1, people: [], takenAt: [] })],
  completion: { eligible: 3, completed: 1, uncompleted: 0, mine: null, canSet: false, requester: null, requesterCanSet: false }, ...more,
});
export const past = (more = {}) => activity({
  startsAt: micros(-DAY - 3 * HOUR), endsAt: micros(-DAY), rolesOpen: false, canRate: true, myRole: 0,
  roles: [role('Cook', { required: 1, people: ['maria', 'sam', 'leila'], takenAt: [0, 0, 0] })],
  completion: { eligible: 3, completed: 1, uncompleted: 0, mine: null, canSet: true, requester: null, requesterCanSet: false }, ...more,
});
export const safety = { needs: ['boots', 'gloves', 'ticket'], ticket: 'Forklift licence', other: 'Long trousers.' };

const seat = (agent, more = {}) => ({
  agent, moderator: true, standing: 'active', graceEndsAt: null, yes: 9, no: 1, ratio: 0.9, votesRequired: 5, weeklyActive: 30, myVote: 0, ...more,
});
export const board = (viewerState) => ({
  weeklyActive: 30, quorum: 5, moderators: [seat('sam')], candidates: [seat('leila', { moderator: false, standing: 'qualifying', yes: 2 })], viewerState,
});
const prTally = { ...tally(), closedAt: null, added: 0, missing: 0, challengeUntil: null, canChallenge: false };
export const pull = (stage, more = {}) => ({
  id: 'pr1', author: 'sam', createdAt: micros(-DAY), title: 'Faster search', summary: 'Search answers in half the time.', pullRequestId: '#42',
  pullRequestUrl: 'https://git.example.org/pr/42', stage, stageLabel: stage, tally: prTally, approved: null, canRecordMerge: true,
  merge: stage === 'confirmation' ? { proposal: 'm', mergeId: 'a1b2c3d', mergeUrl: 'https://git.example.org/c/a1b2c3d', by: 'leila' } : null, ...more,
});
export const report = (more = {}) => ({
  id: 'rp1', reporter: 'tom', reason: 'spam', description: 'The same advert five times.', createdAt: micros(-DAY), resolution: 'under_review',
  yesCount: 2, noCount: 1, activeVote: null, audienceSize: 12, deleteQuorum: 6, hideQuorum: 3, deleteYesShare: 0.66, hideYesShare: 0.5, ...more,
});
export const marker = (more = {}) => ({
  id: 'k1', entityType: 'event', activitySource: null, projectMode: null, title: 'Repair café', parentId: null, parentTitle: null, subtitle: null,
  href: '/events/k1', latitude: -37.8, longitude: 144.98, precision: 'exact', displayLabel: 'Community hall, Fitzroy', distanceKm: 1.2,
  scheduledAt: new Date(now + DAY).toISOString(), endsAt: new Date(now + DAY + 2 * HOUR).toISOString(), signupCount: 4, slotsNeeded: 2,
  committedCount: 4, minimumParticipants: 6, ...more,
});
export const node = (id, title) => ({ id, title, mode: 'productive', latitude: -37.8, longitude: 144.98 });
export const scopes = [
  { id: 'c1', kind: 'channel', handle: 'food', slug: 'food', description: '', members: 41, creator: 'sam', createdAt: 0, networkSeed: 'c1' },
  { id: 'c2', kind: 'community', handle: 'fitzroy', slug: 'fitzroy', description: '', members: 18, creator: 'sam', createdAt: 0, networkSeed: 'c2' },
];
export const copyReady = { chats: [1], photos: 12, files: 2, bytes: 8_400_000, missing: 1, unread: 0 };
export const reach = { answer: 'yes' };
export const help = (enabled) => ({
  settings: { enabled, port: 8787, publicUrl: enabled ? 'http://203.0.113.7:8787' : '' }, running: true, error: null, announce: null,
});
/** Passing calls on (ADR 0209): this computer's state, and how the vote on it stands. */
export const passing = (enabled, running = enabled, error = null) => ({ enabled, running, error, port: 3478, publicUrl: enabled ? 'http://203.0.113.7:3478' : '' });
export const helping = { relay: { possible: true, keys: false, standing: null }, calls: passing(false) };
const relayRow = (id, name, area, standing, share, more = {}) => ({ id, name, area, standing, share, quorum: 5, support: share / 10, oppose: 10 - share / 10, myMark: 'neutral', founding: false, wakes: false, calls: false, ...more });
export const relays = [
  relayRow('r1', 'Social Production seed', 'Online', 'approved', 100, { founding: true, wakes: true, calls: true }),
  relayRow('r2', 'Kitchen PC', 'Fitzroy', 'approved', 80, { calls: true, myMark: 'support' }),
  relayRow('r3', 'Library server', 'Porto', 'pending', 40),
  relayRow('r4', 'Old laptop', 'Ghent', 'approved', 70),
];
export const device = (id, more = {}) => ({ id, kind: 'app', name: 'Old phone', seen: micros(-DAY), this: false, via: [], ...more });

// What the commons pages read: empty, or a small tool library (`fillCommons(true)`).
const nothingShared = { things: [], funds: [], loans: [], bodies: [], stock: [], mine: { loans: [], buying: [], donations: [] }, network: { assets: [], funds: [], managers: [] } };
const item = (id, name, category, more = {}) => ({ ...drill, id, name, category, count: 1, lent: 0, manager: 'm1', managerTitle: 'Fitzroy tool library', holder: body.legalName, ...more });
const things = [
  item('a1', 'Cordless drill', 'tools', { count: 3, lent: 1 }), item('a3', 'Ladder', 'tools', { count: 2 }), item('a4', 'Box trailer', 'vehicles', { lent: 1 }),
  item('a5', 'Back room at the hall', 'spaces'), item('a6', 'Compost', 'materials', { counting: 'quantity', count: 200, unit: 'kg' }),
];
const mulch = { ...fund, id: 'f2', title: 'Mulch for the hall garden', total: 12000, raised: 11000, donors: 3, useUp: true, owed: [] };
const funds = [fund, mulch].map((f) => ({ ...f, manager: 'm1', managerTitle: 'Fitzroy tool library' }));
const mine = (more) => ({
  request: 'r1', manager: 'm1', custodian: 'maria', asset: 'a1', assetName: 'Cordless drill', count: 1, useUp: false, from: millis(-3 * DAY), until: millis(4 * DAY),
  forSpace: null, status: 'passed', state: 'out', daysOverdue: 0, ...more,
});
const fullCommons = {
  things, funds, stock: [stock('in-stock', { view: list(), vote: null }), stock('voting', { id: 's2' }, { item: 'Bread', unit: 'loaves', amount: 30 })],
  loans: [loan({ sent: 'x', received: 'y', steps: lent, state: 'out' }), loan({ id: 'r2', asset: 'a3', forSpace: 'Saturday working bee' })],
  bodies: [body, { ...body, id: 'b2', legalName: 'Brunswick Garden Trust', standing: 'pending', support: 3, oppose: 1, project: null }],
  mine: { loans: [mine({}), mine({ request: 'r2', asset: 'a3', assetName: 'Ladder', forSpace: 'Community kitchen', status: 'open', state: null })], buying: [], donations: [{ fund: funds[0], amount: 2500, at: millis(-DAY), refunded: false }] },
  network: { assets: things, funds, managers: [{ ...managers[0], assets: 5, funds: 2 }] },
};
export let shared = nothingShared;
export const fillCommons = (full) => void (shared = full ? fullCommons : nothingShared);

/** What a place search finds: one place for a full name, two for a short one. */
const found1 = (name, region) => ({
  provider_place_id: name, display_label: `${name}, ${region}, Australia`, latitude: -37.8, longitude: 144.98,
  region, country: 'Australia', precision: 'approximate', is_online: false,
});
const PLACES = [found1('Fitzroy', 'Victoria'), found1('Fitzroy', 'Tasmania'), found1('Brunswick', 'Victoria')];
export const found = (q) => PLACES.filter((p) => p.display_label.toLowerCase().startsWith(q.trim().toLowerCase()));

export const feedback = {
  id: 'f1', kind: 'bug', title: 'The map opens twice', description: 'Tap Map, go back, tap it again.', author: 'sam',
  createdAt: micros(-DAY), upvotes: 4, downvotes: 0, myVote: null, lastActivity: micros(-DAY), comments: 2,
};

export const publicChat = {
  id: 's1', title: 'Community kitchen', mode: 'productive', picture: null, subtype: null, members: 2, last: null, unread: 0,
  activeAt: micros(-HOUR), pinned: false, muted: false,
};
/** A project chat with a photo far above its newest message. */
/** What deleting a chat would lose; a case sets it. */
export const deleting = { unsent: 0, request: false };
export const photoChat = Array.from({ length: 40 }, (_, i) => ({
  id: `m${i}`, author: i % 2 ? 'sam' : 'leila', body: i ? `Message ${i}` : 'Look at this', createdAt: micros(-DAY + i * 60_000),
  replyTo: null, kind: 'text',
  attachments: i ? [] : [{ kind: 'image', name: 'garden.png', mime: 'image/png', size: 900, chunks: ['c1'] }],
}));
