// The drawing at the top of the map page: the parts of the platform, and which ones lead to which.
// Places are put in a part by their id; the lines come from the ways in ("from") in the data.
export const NODES = [
  { id: 'account', name: 'Account', at: [0, 0], ids: /^account\./ },
  { id: 'home', name: 'Home', at: [1, 0], ids: /^home\./ },
  { id: 'search', name: 'Search', at: [2, 0], ids: /^(search\.|shell\.search)/ },
  { id: 'create', name: 'Starting something', at: [0, 1], ids: /^(create\.|shell\.create-menu)/ },
  { id: 'project', name: 'Project', at: [1, 1], ids: /^(project\.(?!event)|take-part\.|plan\.|vote\.|activity\.|software\.|service\.|distribution\.)/ },
  { id: 'event', name: 'Event', at: [2, 1], ids: /^project\.event/ },
  { id: 'talk', name: 'Requests, threads, posts', at: [0, 2], ids: /^(request|thread|post)\./ },
  { id: 'channel', name: 'Channels, communities', at: [1, 2], ids: /^(channel|moderators)\./ },
  { id: 'map', name: 'Map', at: [2, 2], ids: /^map\./ },
  { id: 'activity', name: 'My activity', at: [0, 3], ids: /^(shell\.activity|notifications\.|invites\.)/ },
  { id: 'people', name: 'People', at: [1, 3], ids: /^(profile|people)\./ },
  { id: 'messages', name: 'Messages', at: [2, 3], ids: /^(messages|call)\./ },
  { id: 'calendar', name: 'Calendar', at: [0, 4], ids: /^calendar\./ },
  { id: 'settings', name: 'Settings', at: [1, 4], ids: /^settings\./ },
  { id: 'commons', name: 'Commons', at: [2, 4], ids: /^commons\./ },
  { id: 'network', name: 'Network', at: [0, 5], ids: /^network\./ },
  { id: 'about', name: 'About, feedback', at: [1, 5], ids: /^(about|feedback)\./ },
  { id: 'frame', name: 'Bars and menus', at: [2, 5], ids: /^shell\./ },
].map(({ ids, ...node }) => ({ ...node, match: ids.source }));

const nodeOf = (id) => NODES.find((n) => new RegExp(n.match).test(id))?.id;

/** [from, to, [the ways: place it starts at, button, place it opens]] for every pair of parts. */
export function links(items) {
  const found = new Map();
  for (const item of items) {
    const to = nodeOf(item.id);
    for (const [start, how] of item.from) {
      const from = nodeOf(start);
      if (!from || !to || from === to) continue;
      const key = `${from}>${to}`;
      if (!found.has(key)) found.set(key, [from, to, []]);
      found.get(key)[2].push([start, how, item.id]);
    }
  }
  return [...found.values()];
}
