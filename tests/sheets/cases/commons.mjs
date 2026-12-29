import '#lib/components/styles/ux/assets.css';
import '#lib/components/styles/ux/things.css';
import { click, next, nothing, type } from '../tools.mjs';
import * as s from '../sample.mjs';

const gift = { open: true, space: 'm1', onClose: nothing, onDone: nothing };
const pay = { fund: s.fund, space: 'm1', onClose: nothing, onDone: nothing };
const hand = (side, more) => ({ request: s.loan(more), name: 'Cordless drill', space: 'p1', side, onClose: nothing, onDone: nothing });
const kitchen = { id: 'p1', seed: 's1', title: 'Community kitchen', organizers: false, hidden: false };
const ask = (more) => ({ space: { ...kitchen, ...more }, onFund: nothing, onClose: nothing });
const start = { open: true, space: 'p1', spaceTitle: 'Community kitchen', isManager: false, onClose: nothing, onDone: nothing };
const donate = (more) => ({ fund: s.fund, body: s.body, space: 'Community kitchen', me: { agent: 'maria', name: 'maria' }, onShare: async () => 'post1', onClose: nothing, ...more });
const both = { ...s.body, pay: 'BSB 000-000, account 12345678' };
const borrow = { thing: s.drill, manager: 'm1', onClose: nothing };
const thing = { ...s.drill, managerTitle: 'Fitzroy tool library', holder: 'Fitzroy Commons Inc.' };
const kept = { ...thing, id: 'a3', name: 'Ladder', description: 'Reaches 4 m. Two people carry it.', count: 1, lent: 0, manager: 'm1', managerTitle: 'Fitzroy tool library' };
const wanted = (more) => ({ request: s.loan({ status: 'open', won: false, state: null, assetName: 'Ladder', note: 'Painting the hall on Saturday.' }), thing: kept, proposal: s.proposal(), asker: 'leila', canVote: true, onVote: nothing, onClose: nothing, ...more });
const info = (item) => ({ item, busy: false, names: s.names, onVote: nothing, onDropOff: nothing, onClose: nothing });
const batch = { open: true, here: { id: 'p1', seed: 's1', title: 'Community kitchen' }, methods: ['first_come', 'deliver'], earlier: [], onClose: nothing, onDone: nothing };
const shared = (more) => ({ project: 'p1', view: s.list(more), title: 'Veggie boxes', me: 'maria', onChanged: async () => {}, onClose: nothing });
const tick = { tick: 't1', who: 'maria', by: 'sam', amount: 1, disputed: false, mine: false, canDispute: true, myDispute: false, returned: false };
const holding = { body: s.body, purchaser: true, onChanged: nothing };
const agree = () => click('.as-check input');
const filled = async () => {
  await type('.as-field input', 'Cordless drill', 0);
};

export default [
  {
    id: 'borrow', name: 'Borrow something', of: 'features/borrow/BorrowSheet.svelte, features/borrow/BorrowFind.svelte', load: () => import('#lib/features/borrow/BorrowSheet.svelte'),
    states: {
      empty: { props: borrow },
      ready: { props: borrow, act: agree },
      'for a project': { props: borrow, act: () => click('.overlay-body [role=radio]', 1) },
      busy: { props: borrow, act: async () => (await agree(), await click('.sheet-submit')) },
      failed: { props: borrow, writes: 'fail', act: async () => (await agree(), await click('.sheet-submit')) },
      asked: { props: borrow, writes: 'done', act: async () => (await agree(), await click('.sheet-submit')) },
      'from a project': { props: ask() },
      'from a project: browse': { props: ask(), act: () => click('.overlay-body [role=radio]', 1) },
      'a private event': { props: ask({ hidden: true }) },
      'an organizer’s event': { props: ask({ title: 'Harvest dinner', organizers: true }) },
    },
  },
  {
    id: 'thing', name: 'One thing in the commons', of: 'components/assets/ThingSheet.svelte', load: () => import('#lib/components/assets/ThingSheet.svelte'),
    states: {
      'can be borrowed': { props: { thing, manager: 'm1', managerHref: '#', holderHref: '#', onClose: nothing } },
      damaged: { props: { thing: { ...thing, damageReports: 1 }, manager: 'm1', managerHref: '#', holderHref: '#', onClose: nothing } },
    },
  },
  {
    id: 'asked', name: 'Something asked for', of: 'features/projects/assets/AskedSheet.svelte', load: () => import('#lib/features/projects/assets/AskedSheet.svelte'),
    states: {
      vote: { props: wanted() },
      voted: { props: wanted({ proposal: s.proposal({ yes: 5, myVote: 'Yes' }) }) },
      'before joining': { props: wanted({ canVote: false }) },
      'still loading': { props: wanted({ thing: undefined, proposal: undefined, asker: undefined }) },
    },
  },
  {
    id: 'hand-over', name: 'Hand-over', of: 'features/projects/assets/HandOverSheet.svelte', load: () => import('#lib/features/projects/assets/HandOverSheet.svelte'),
    states: {
      'goes out': { props: hand('manager') },
      received: { props: hand('borrower', { sent: 'x', steps: s.lent.slice(0, 1), state: 'out' }), act: agree },
      'comes back': { props: hand('manager', { sent: 'x', received: 'y', steps: s.lent, state: 'out' }) },
      '40 days late': {
        props: hand('manager', { sent: 'x', received: 'y', steps: s.lent, state: 'overdue', daysOverdue: 40 }),
        act: () => type('.ho-sign input', 'Nobody answers any more.'),
      },
      'only looking': { props: hand('none', { sent: 'x', received: 'y', steps: s.lent, state: 'out' }) },
      failed: { props: hand('manager'), writes: 'fail', act: () => click('.sheet-submit') },
    },
  },
  {
    id: 'gift', name: 'Record a gift', of: 'features/projects/assets/RecordGiftSheet.svelte', load: () => import('#lib/features/projects/assets/RecordGiftSheet.svelte'),
    states: {
      empty: { props: gift },
      ready: { props: gift, act: filled },
      'no holding body': { props: { ...gift, space: 'other' } },
      failed: { props: gift, writes: 'fail', act: async () => (await filled(), await click('.sheet-submit')) },
    },
  },
  {
    id: 'payment', name: 'Record a payment', of: 'features/projects/assets/RecordPaymentSheet.svelte', load: () => import('#lib/features/projects/assets/RecordPaymentSheet.svelte'),
    states: {
      payment: { props: pay },
      ready: { props: pay, act: async () => (await type('.as-field input', '50', 0), await type('.as-field input', 'TX-1')) },
      refund: { props: pay, act: () => click('.overlay-body [role=radio]', 1) },
    },
  },
  {
    id: 'fund', name: 'Start a fund', of: 'features/projects/assets/StartFundSheet.svelte', load: () => import('#lib/features/projects/assets/StartFundSheet.svelte'),
    states: {
      empty: { props: start },
      ready: {
        props: { ...start, prefill: { title: 'Cargo bike' } },
        act: async () => (await type('input[type=url]', 'https://shop.example.org/bike'), await type('input[inputmode=decimal]', '2400')),
      },
    },
  },
  {
    id: 'donate', name: 'Donate', of: 'components/assets/DonateSheet.svelte', load: () => import('#lib/components/assets/DonateSheet.svelte'),
    states: {
      amount: { props: donate() },
      'signed out': { props: donate({ me: null }) },
      'how to pay': { props: donate({ body: both }), act: next },
      thanks: { props: donate({ body: both }), act: async () => (await next(), await next()) },
      'write a post': { props: donate(), act: () => click('.step-back') },
      posted: { props: donate(), act: async () => (await click('.step-back'), await next()) },
    },
  },
  {
    id: 'commons-how', name: 'How sharing and funds work', of: 'components/assets/CommonsHowSheet.svelte', load: () => import('#lib/components/assets/CommonsHowSheet.svelte'),
    states: { sharing: { props: { about: 'sharing', onClose: nothing } }, funds: { props: { about: 'funds', onClose: nothing } } },
  },
  {
    id: 'batch', name: 'Produced for distribution', of: 'features/projects/distribution/BatchSheet.svelte', load: () => import('#lib/features/projects/distribution/BatchSheet.svelte'),
    states: {
      empty: { props: batch },
      'delivered elsewhere': { props: batch, act: () => type('.overlay-body select', 'deliver') },
    },
  },
  {
    id: 'batch-info', name: 'One batch', of: 'features/projects/distribution/BatchInfoSheet.svelte', load: () => import('#lib/features/projects/distribution/BatchInfoSheet.svelte'),
    states: {
      vote: { props: info(s.stock('voting')) },
      voted: { props: info(s.stock('voting', { vote: { yes: 4, no: 0, required: 5, population: 9, myVote: 'Yes' } })) },
      'did it arrive?': { props: info(s.stock('arriving', { arrival: { id: 'a', method: 'first_come' } }, { from: { project: 'p', seed: 's', name: 'Farm', batch: 'b' } })) },
      'on the way': { props: info(s.stock('on-the-way', { vote: null }, { to: { project: 'p', seed: 's', name: 'Food warehouse', service: false } })) },
      'gone off': { props: info(s.stock('gone-off', { vote: null })) },
    },
  },
  {
    id: 'item', name: 'A batch’s list and hand-out', of: 'features/projects/distribution/ItemSheet.svelte', load: () => import('#lib/features/projects/distribution/ItemSheet.svelte'),
    states: {
      'on the list': { props: shared() },
      'not on the list': { props: shared({ onList: false, order: ['sam', 'leila'], handsOut: false, handOut: null }) },
      'no list': { props: shared({ rule: 'commons', onList: false }) },
      'asks: how much': { props: shared(), act: () => click('.share-self') },
      'asks: leave the list': { props: shared(), ends: true, act: () => click('.share-card > .ghost') },
    },
  },
  {
    id: 'dispute', name: 'Say it didn’t happen?', of: 'features/projects/distribution/ItemSheet.svelte', load: () => import('#lib/features/projects/distribution/ItemSheet.svelte'),
    states: { asks: { props: shared({ handsOut: false, ticks: [tick], received: ['maria'] }), act: () => click('.share-queue button, .share-row button, .queue button') } },
  },
  {
    id: 'holding-pay', name: 'How to pay a holding body', of: 'features/assets/HoldingPay.svelte', load: () => import('#lib/features/assets/HoldingPay.svelte'), popup: false, wrap: ['assets-page hb-page'],
    states: { read: { props: holding }, edit: { props: holding, act: () => click('.as-row-action') } },
  },
  {
    id: 'holding-insurance', name: 'A holding body’s insurance', of: 'features/assets/HoldingInsurance.svelte', load: () => import('#lib/features/assets/HoldingInsurance.svelte'), popup: false, wrap: ['assets-page hb-page', 'hb-facts-list'],
    states: { read: { props: holding }, edit: { props: holding, act: () => click('.as-row-action') } },
  },
  {
    id: 'holding-purchasers', name: 'Purchasers', of: 'features/assets/HoldingPurchasers.svelte', load: () => import('#lib/features/assets/HoldingPurchasers.svelte'), popup: false, wrap: ['assets-page hb-page'],
    states: {
      list: { props: { body: s.body, me: 'maria', onChanged: async () => {} }, ends: true },
      'asks: remove': { props: { body: s.body, me: 'maria', onChanged: async () => {} }, ends: true, act: () => click('.hb-people-actions .danger') },
      'asks: make founder': { props: { body: s.body, me: 'maria', onChanged: async () => {} }, act: () => click('.hb-people-actions button', 0) },
    },
  },
  {
    id: 'holding-apply', name: 'Register a holding body', of: 'features/assets/HoldingApplyForm.svelte', load: () => import('#lib/features/assets/HoldingApplyForm.svelte'), popup: false, wrap: ['assets-page hb-page'],
    states: { form: { props: { example: { name: 'Fitzroy Commons Inc.', form: 'Incorporated association', reg: 'A0099999X', where: 'AU-VIC' } } } },
  },
];
