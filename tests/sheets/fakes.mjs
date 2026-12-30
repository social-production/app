// Sample answers for the network, so a sheet can be drawn without one.
import { connection } from '#lib/stores/connection.svelte.ts';
import * as sample from './sample.mjs';
import { photo } from './tools.mjs';

const isGuest = () => connection.current.status === 'signed-out';

/** What saving does: `wait` (still busy), `fail`, or `done`. */
let writes = 'wait';
export const setWrites = (how) => (writes = how);

const never = () => new Promise(() => {});
const write =
  (answer) =>
  (...args) => {
    if (writes === 'wait') return never();
    if (writes === 'fail') return Promise.reject(new Error('The network didn’t answer. Try again.'));
    return Promise.resolve(typeof answer === 'function' ? answer(...args) : answer);
  };
const say = (answer) => async () => answer;

export const fakes = {
  'holo/index.ts:callZome': never,
  'holo/index.ts:callCell': never,
  'holo/index.ts:publicRead': never,
  'holo/index.ts:connect': say(undefined),
  'holo/index.ts:inNativeApp': () => false,
  'holo/index.ts:checkUpdate': say({ available: '1.4.0' }),
  'holo/index.ts:updatesByDownload': () => true,
  'holo/index.ts:installUpdate': write(),
  'holo/index.ts:locationLookup': async (_kind, { q = '' }) => ({ items: sample.found(q) }),
  'services/account.ts:devicePasskeysAvailable': say(true),
  'services/account.ts:addPasskey': write(),
  'services/account.ts:createAccount': write(),
  'services/account.ts:signInWithPhrase': write(),
  'services/activities.ts:lastSessionEnd': say(null),
  'services/assetRequests.ts:assetManagers': async () => sample.managers,
  'services/assetRequests.ts:holdingBodyOf': async () => sample.body,
  'services/assetRequests.ts:myFlags': say([]),
  'services/assetRequests.ts:requestAsset': write(),
  'services/assets.ts:assetRequests': say([]),
  'features/projects/assets/assetsLoad.ts:loadAssets': async (_id, _how, show) => show([sample.shared.things, sample.shared.funds, sample.shared.loans]),
  'services/assets.ts:projectFunds': async () => sample.shared.funds,
  'services/assetWrites.ts:myPurchasing': async () => new Set(),
  'services/follows.ts:followView': async () => sample.follows,
  'services/follows.ts:followRequests': async () => sample.follows.followers,
  'services/follows.ts:decideFollow': say(undefined),
  'services/follows.ts:setFollowApproval': write(),
  'services/follows.ts:setPrivacy': write(),
  'services/holding.ts:listHoldingBodies': async () => sample.shared.bodies,
  'services/holding.ts:listHoldingBodiesFast': async () => sample.shared.bodies,
  'services/holding.ts:getHoldingBody': async () => sample.body,
  'services/holding.ts:getMyHoldingBody': async () => sample.body,
  'services/donate.ts:donorMe': async () => ({ agent: 'maria', name: 'maria' }),
  'services/myAssets.ts:mine': async () => sample.shared.mine,
  'services/projects.ts:listingTitle': async () => 'Fitzroy tool library',
  'services/stock.ts:listStock': async () => sample.shared.stock,
  'services/stock.ts:planMethods': async () => ({ methods: ['first_come', 'deliver'], rotation: false }),
  'services/assets.ts:inventory': say([sample.drill, sample.flour]),
  'services/assetWrites.ts:recordGift': write(),
  'services/assetWrites.ts:recordPayment': write(),
  'services/assetWrites.ts:startFund': write(),
  'services/assetWrites.ts:signHandOver': write(),
  'services/assetWrites.ts:writeOffLoan': write(),
  'services/borrow.ts:myBorrowers': say([{ id: 'p1', seed: 's1', title: 'Community kitchen', organizers: false, hidden: false }]),
  'services/borrow.ts:borrowForMe': write(),
  'services/borrow.ts:signReceivedForMe': write(),
  'services/charging.ts:chargingHelp': async () => ({ ...sample.charging }),
  'services/charging.ts:chooseCharging': () => {},
  'services/charging.ts:removeCopy': never,
  'services/urgent.ts:urgentReports': async () => sample.urgent,
  'services/urgent.ts:uncover': never,
  'services/urgent.ts:removeReported': never,
  'services/chatCopy.ts:readForCopy': say(sample.copyReady),
  'services/chatCopy.ts:makeCopy': write({ blob: new Blob(['x']), name: 'chats.html', missing: 0 }),
  'services/chatCopy.ts:keepOnDevice': say('Downloads/chats.html'),
  'services/deletedChats.ts:checkBeforeDeleting': async () => sample.deleting,
  'services/devices.ts:removeRow': write(),
  'services/holding.ts:setHoldingPay': write(),
  'services/holding.ts:setHoldingInsurance': write(),
  'services/holding.ts:changePurchasers': write(),
  'services/holding.ts:applyHoldingBody': write('b1'),
  'services/linking.ts:peekLink': async (code) => {
    if (code === 'wrong') throw new Error('This code has expired. Show a new one.');
    return { device: 'Firefox on Linux' };
  },
  'services/linking.ts:approveLink': write(),
  'services/links.ts:searchProjects': say([
    { id: 'p2', title: 'Bike repair workshop' },
    { id: 'p3', title: 'Food warehouse' },
  ]),
  'services/messages.ts:contacts': async () => sample.contacts,
  'services/network.ts:testReach': write(() => sample.reach.answer),
  'services/network.ts:setHelpNetwork': write(),
  'services/network.ts:helpNetworkState': async () => ({ ...sample.help(false), running: false }),
  'services/networkAssets.ts:networkAssets': async () => sample.shared.network,
  'services/people.ts:cachedPerson': async (agent) => sample.person(agent),
  'services/people.ts:getPerson': async (agent) => sample.person(agent),
  'services/people.ts:myAgent': say('maria'),
  'services/people.ts:namesOf': async (agents) => Object.fromEntries(agents.map((a) => [a, a])),
  'services/people.ts:saveProfile': write(),
  'services/people.ts:viewer': say({ agent: 'maria', name: 'maria', paused: false }),
  'services/feedback.ts:getFeedback': async () => sample.feedback,
  // The gateway lets signed-out people read an item, not its comments.
  'services/feedback.ts:feedbackComments': async () => {
    if (!isGuest()) return [];
    throw new Error('Sign in to continue.');
  },
  'services/chat.ts:listMessages': async () => sample.photoChat,
  'services/olderMessages.ts:olderProjectMessages': say({ messages: [], next: null, missing: 0 }),
  'services/attachments.ts:projectAttachmentBlob': async () => (await fetch(photo())).blob(),
  'services/publicChats.ts:projectChatMembers': async () => ['maria', 'sam'].map(sample.person),
  'services/publicChats.ts:markProjectChatRead': say(undefined),
  'services/notifications.ts:projectPageOf': say('p1'),
  'services/notifications.ts:myNotifications': async () => ({ items: sample.notes(), unread: 0 }),
  'services/notifications.ts:markNotificationRead': say(undefined),
  'services/region.ts:regionFeed': say({ items: [], total: 0 }),
  'services/pushRelays.ts:applyPushRelay': write(),
  'services/pushRelays.ts:setPushRelayKeys': write(),
  'services/pushRelays.ts:pushRelays': async () => sample.relays,
  'services/pushRelays.ts:pushRelayState': async () => sample.helping.relay,
  'services/pushRelays.ts:callRelayState': async () => sample.helping.calls,
  'services/pushRelays.ts:setCallRelay': write(),
  'services/scopeImages.ts:scopeImageUrl': say(null),
  'services/scopeImages.ts:putScopeImage': write('hash'),
  'services/scopes.ts:listScopes': async () => sample.scopes,
  'services/scopes.ts:myScopes': say([]),
  'services/scopes.ts:createScope': write('garden'),
  'services/stock.ts:proposeBatch': write(),
  'services/discussions.ts:createThread': write('t1'),
  'services/discussions.ts:createPost': write('p1'),
};
