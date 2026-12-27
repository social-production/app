/** SVG bodies of web's FeedToolbarIcon, keyed by name (ported verbatim). */
export const toolbarIcons: Record<string, string> = {
  check:
    '<path d="m5.5 12.5 4.5 4.5 8.5-9.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />',
  hash: '<path d="M10 4.5 8 19.5M16 4.5l-2 15M5 9.5h14.5M4.5 14.5H19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />',
  doc: '<path d="M7 3.5h7l4 4v13H7z M14 3.5v4h4 M10 12h5M10 16h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" />',
  home: '<path d="M5.5 10.2V18a1 1 0 0 0 1 1H9v-5h6v5h2.5a1 1 0 0 0 1-1v-7.8L12 5.5 5.5 10.2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />',
  globe:
    '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M4.5 12h15M12 3.5a14.5 14.5 0 0 1 0 17M12 3.5a14.5 14.5 0 0 0 0 17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />',
  filter:
    '<path d="M5 7h14M8 12h8M10.5 17h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  sort: '<path d="M8 7v12M8 7l-3 3M8 7l3 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /> <path d="M16 17V5M16 17l-3-3M16 17l3-3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  clock:
    '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M12 7.5V12l3 2.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  people:
    '<circle cx="9" cy="10" r="3" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M4.5 18.5c.8-2.4 2.4-3.8 4.5-3.8s3.7 1.4 4.5 3.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /> <circle cx="16.5" cy="10.5" r="2.3" fill="none" stroke="currentColor" stroke-width="1.6" /> <path d="M14.5 18.5c.5-1.6 1.5-2.5 3-2.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />',
  // web's fallback icon (FeedToolbarIcon's {:else}), which its 'trending' falls through to.
  trending:
    '<path d="M5 17l4-6 3.5 4L16 9l3 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /> <path d="M5 19h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  'person-plus':
    '<circle cx="9" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M4.5 17.5c.8-2.2 2.3-3.5 4.5-3.5s3.7 1.3 4.5 3.5M17.5 8.5v5M15 11h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />',
  'person-check':
    '<circle cx="9" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M4.5 17.5c.8-2.2 2.3-3.5 4.5-3.5s3.7 1.3 4.5 3.5M16.5 11.5l1.5 1.5 3-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  shield:
    '<path d="M12 4.5 6.5 7v5.2c0 3.1 2.3 5.9 5.5 7.3 3.2-1.4 5.5-4.2 5.5-7.3V7L12 4.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />',
  // The profile ⋮ menu's Vouch and Mark as bot, as the old profile buttons drew them.
  vouch:
    '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /><path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  block:
    '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8" /><path d="M6.5 6.5l11 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />',
  bot: '<rect x="5" y="8" width="14" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.8" /><path d="M12 4v4M9.5 13h.01M14.5 13h.01M10 16.5h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /><circle cx="12" cy="3.5" r="1" fill="currentColor" />',
  plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  steps:
    '<path d="M3.5 19.5h5v-5h5v-5h5v-5h2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  inbox:
    '<path d="M3.5 13h5l1.5 2.5h4L15.5 13h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /> <path d="M6.5 5h11l3 8v5.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5V13l3-8Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />',
  create:
    '<rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  'map-pin':
    '<path d="M12 21s6.5-5.1 6.5-10a6.5 6.5 0 1 0-13 0c0 4.9 6.5 10 6.5 10Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /> <circle cx="12" cy="11" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8" />',
  locate:
    '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  wifi: '<path d="M5 9.5a11 11 0 0 1 14 0M8 13a6.5 6.5 0 0 1 8 0M10.5 16.5a2.5 2.5 0 0 1 3 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /> <circle cx="12" cy="19" r="1.2" fill="currentColor" />',
  map: '<path d="M5 6.5 9 4.5l5 2.5 5-2.5v13l-5 2.5-5-2.5-4 2V6.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /> <path d="M9 4.5v13M14 7v13" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none" />',
  list: '<path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  expand:
    '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  compress:
    '<path d="M9 9 5 5M5 5v3M5 5h3M15 9l4-4M19 5v3M19 5h-3M9 15l-4 4M5 19v-3M5 19h3M15 15l4 4M19 19v-3M19 19h-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  'clock-slash':
    '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M12 7.5V12l3 2.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /> <path d="M5 5l14 14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  layers:
    '<path d="M12 3.5 3.5 8 12 12.5 20.5 8 12 3.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /> <path d="M3.5 12 12 16.5 20.5 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /> <path d="M3.5 16 12 20.5 20.5 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  box: '<path d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /> <path d="M3.5 8 12 12.5 20.5 8M12 12.5v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />',
  user: '<circle cx="12" cy="9" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M5.5 19.5c.9-2.8 2.8-4.5 6.5-4.5s5.6 1.7 6.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />',
  bell: '<path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 1 0-14 0v5l-2 2v1h18v-1l-2-2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />',
  message:
    '<path d="M4 4h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H8l-4 3v-3H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />',
  send: '<path d="M20.5 4.2 3.8 10.2c-.8.3-.7 1.4.1 1.6l6.2 1.6 1.6 6.2c.2.8 1.3.9 1.6.1l6.8-15.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /> <path d="M10.1 13.4 14.4 9.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />',
  more: '<circle cx="6" cy="12" r="1.5" fill="currentColor" /> <circle cx="12" cy="12" r="1.5" fill="currentColor" /> <circle cx="18" cy="12" r="1.5" fill="currentColor" />',
  calendar:
    '<rect x="5" y="6" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M5 10h14M8 4v3M16 4v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  'calendar-x':
    '<rect x="5" y="6" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M5 10h14M8 4v3M16 4v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /> <path d="M9 14l6 6M15 14l-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  'calendar-range':
    '<rect x="5" y="6" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M5 10h14M8 4v3M16 4v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /> <path d="M8 14h8M8 17h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  search:
    '<path d="M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Zm6.8 2.2-4.2-4.2" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" />',
  image:
    '<rect x="3.5" y="5" width="17" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8" /> <circle cx="9" cy="10" r="1.6" fill="none" stroke="currentColor" stroke-width="1.6" /> <path d="m20.5 16-5-5-8 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  link: '<path d="M9.5 14.5 8 16a3.5 3.5 0 0 1-5-5l2.5-2.5a3.5 3.5 0 0 1 5 0M14.5 9.5 16 8a3.5 3.5 0 0 1 5 5l-2.5 2.5a3.5 3.5 0 0 1-5 0M9 15l6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  gear: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8" /> <path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />',
  /** A project's posted update: a news sheet (owner, 2026-11-23: the loudspeaker read as audio). */
  news: '<path d="M5 5.5h11v13a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 5 18.5v-13Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /> <path d="M16 9h2.5a.5.5 0 0 1 .5.5v8.75A1.75 1.75 0 0 1 17.25 20H14.5M8 9h5M8 12.5h5M8 16h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  loudspeaker:
    '<path d="M4.5 9.5h3.2L12 6.2v11.6L7.7 14.5H4.5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /> <path d="M15.2 9.2a3.2 3.2 0 0 1 0 5.6M17.8 7a5.8 5.8 0 0 1 0 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />',
  bug: '<path d="M9.5 8.5V6.8a2.5 2.5 0 0 1 5 0v1.7M8 10.5h8v4.2a4 4 0 0 1-8 0v-4.2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /> <path d="M12 10.5v8M5.5 11.2 8 12.4M18.5 11.2 16 12.4M6 7.8l2 1.3M18 7.8 16 9.1M6 15.7 8 14.4M18 15.7 16 14.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />',
  lightbulb:
    '<path d="M12 4.5a6 6 0 0 0-3.9 10.6c.9.8 1.4 1.8 1.5 2.9h4.8c.1-1.1.6-2.1 1.5-2.9A6 6 0 0 0 12 4.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /> <path d="M9.8 20h4.4M10.4 17.9h3.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />',
  pencil:
    '<path d="M4 20h4L19.2 8.8a1.8 1.8 0 0 0 0-2.5l-1.5-1.5a1.8 1.8 0 0 0-2.5 0L4 16v4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /> <path d="M12.8 6.2 17.8 11.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" />',
  pin: '<path d="M9 4h6l-1 6 3 3H7l3-3-1-6ZM12 13v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  mute: '<path d="M7 16v-5a5 5 0 0 1 8-4M17 11v5l2 2H9M10 20a2 2 0 0 0 4 0M4 4l16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  'eye-off':
    '<path d="M4 12s3-5.5 8-5.5S20 12 20 12s-3 5.5-8 5.5S4 12 4 12ZM12 14.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4ZM5 4.5l14 15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  trash:
    '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  leave:
    '<path d="M14 4.5h4.5v15H14M10 8l-4 4 4 4M6 12h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  info: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /> <path d="M12 11v5M12 8h.01" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  flag: '<path d="M6 21V4M6 4h11l-2.5 4.5L17 13H6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  reply:
    '<path d="M10 8V4.5L3.5 11l6.5 6.5V14c4.5 0 7.5 1.4 10 5-.8-5.5-3.8-10.3-10-11Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /> <path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  kebab:
    '<circle cx="12" cy="5.5" r="1.6" fill="currentColor" /> <circle cx="12" cy="12" r="1.6" fill="currentColor" /> <circle cx="12" cy="18.5" r="1.6" fill="currentColor" />',
  share:
    '<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  'thumb-up':
    '<path d="M12 19V6M6.5 11.5 12 6l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  'thumb-down':
    '<path d="M12 5v13M6.5 12.5 12 18l5.5-5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  phone:
    '<path d="M6.5 3.5h3l1.5 4.5-2.2 1.4a11 11 0 0 0 5.8 5.8l1.4-2.2 4.5 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />',
  plug: '<path d="M9 3.5v4.5M15 3.5v4.5M6 8h12v3a6 6 0 0 1-12 0V8ZM12 17v3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  warning:
    '<path d="M12 4 3.5 19h17L12 4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /><path d="M12 10v4.5M12 17v.1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />',
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.8" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="1.8" />',
  code: '<path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  external:
    '<path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  // Helping the network (drawing of 23 Dec 2026).
  computer:
    '<path d="M3 5h18v11H3zM9 20h6M12 16v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  storage:
    '<path d="M4 6c0-4 16-4 16 0v12c0 4-16 4-16 0zM4 6c0 4 16 4 16 0M4 12c0 4 16 4 16 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  signpost:
    '<path d="M12 3v18M12 5h7l2 2.5-2 2.5h-7M12 12H6l-2 2.5L6 17h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  save: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  // The empty commons pages.
  tool: '<path d="M14.5 6.5a4 4 0 0 1 5-1l-2.5 2.5 2 2L21.5 7.5a4 4 0 0 1-5.5 5L8 20.5 4 16.5 12 9a4 4 0 0 1 2.5-2.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  house:
    '<path d="M3 21V10l9-6 9 6v11zM9 21v-6h6v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  heart:
    '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  safety:
    '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
  chevron:
    '<path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />',
};
