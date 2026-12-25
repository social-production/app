import commons from './commons.mjs';
import create from './create.svelte.js';
import map from './map.svelte.js';
import pages from './pages.mjs';
import people from './people.svelte.js';
import sessions from './sessions.svelte.js';
import settings from './settings.svelte.js';
import spaces from './spaces.svelte.js';
import votes from './votes.mjs';

/** Every sheet, dialog, wizard and form in the app, in the order of the pictures. */
export const sheets = [...votes, ...create, ...spaces, ...sessions, ...commons, ...people, ...settings, ...map, ...pages];
