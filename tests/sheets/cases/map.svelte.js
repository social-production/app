import '#lib/components/styles/ux/maplinks.css';
import { click, nothing, type } from '../tools.mjs';
import * as s from '../sample.mjs';

const state = (more) => () => {
  const panel = $state({
    place: s.hall, radiusKm: '25', upcomingOnly: true, windowFilter: 'all', entityFilter: 'all', whose: 'all', dateFrom: '', dateTo: '',
    showCustomDates: false, listItems: [s.marker(), s.marker({ id: 'k2' })], ...more,
  });
  return { s: panel, bar: true, onPlace: nothing, onLocate: nothing, onRadius: nothing, onFilters: nothing, onUpcoming: nothing };
};
const peek = (more) => ({ item: s.marker(), sessions: [], href: '#', hrefOf: () => '#', onClose: nothing, onOpen: nothing, onLinks: nothing, ...more });
const links = (more) => ({
  place: s.node('p1', 'Community kitchen'), linked: [{ node: s.node('p2', 'Food warehouse'), kinds: ['voted'], active: true, at: 0 }], whole: false, small: false,
  pictureOf: () => null, before: null, onBack: nothing, onPick: nothing, onWhole: nothing, onExpand: nothing, onOpen: nothing, onClose: nothing, ...more,
});
const within = 'shell';
const wrap = ['map-panel'];

export default [
  {
    id: 'map-filters', name: 'Map filters, place and links', of: 'features/map/MapFilterCapsule.svelte, PlaceSheet.svelte', load: () => import('#lib/features/map/MapFilterCapsule.svelte'), within, wrap,
    states: {
      filters: { props: state(), act: () => click('.capsule-chip', 1) },
      'nothing here': { props: state({ listItems: [] }), act: () => click('.capsule-chip', 1) },
      links: { props: state(), act: () => click('.map-links-button') },
      place: { props: state(), act: () => click('.capsule-place') },
    },
  },
  {
    id: 'map-card', name: 'A pin’s card', of: 'features/map/MapPeek.svelte', load: () => import('#lib/features/map/MapPeek.svelte'), within, wrap,
    states: {
      event: { props: peek() },
      'no links': { props: peek({ onLinks: undefined }) },
      'help request': { props: peek({ item: s.marker({ entityType: 'help_request', precision: 'approximate' }) }) },
    },
  },
  {
    id: 'directions', name: 'Directions', of: 'features/map/DirectionsSheet.svelte', load: () => import('#lib/features/map/DirectionsSheet.svelte'), within, wrap,
    states: { open: { props: { open: true, to: { latitude: -37.8, longitude: 144.98, label: 'Community hall, Fitzroy' }, onClose: nothing } } },
  },
  {
    id: 'map-links', name: 'A place’s links on the map', of: 'features/map/LinksCard.svelte', load: () => import('#lib/features/map/LinksCard.svelte'), within, wrap,
    states: { open: { props: links() }, small: { props: links({ small: true }) }, 'came from another': { props: links({ before: s.node('p3', 'Bike workshop') }) } },
  },
  {
    id: 'map-spot', name: 'Several things in one place', of: 'features/map/MapSpot.svelte', load: () => import('#lib/features/map/MapSpot.svelte'), within, wrap,
    states: { list: { props: { items: [s.marker(), s.marker({ id: 'k2', title: 'Seed swap' })], all: [], pictureOf: () => null, onPick: nothing, onClose: nothing } } },
  },
  {
    id: 'pin', name: 'Place it on the map', of: 'components/location/PinOnMapSheet.svelte', load: () => import('#lib/components/location/PinOnMapSheet.svelte'),
    states: { spot: { props: { open: true, start: { latitude: -37.8, longitude: 144.98 }, onUse: nothing, onClose: nothing } }, 'no spot yet': { props: { open: true, start: null, onUse: nothing, onClose: nothing } } },
  },
  {
    id: 'month', name: 'Go to a month', of: 'components/calendar/MonthPicker.svelte', load: () => import('#lib/components/calendar/MonthPicker.svelte'),
    states: { open: { props: { open: true, month: [2026, 12], today: '2026-12-25', onSet: nothing, onClose: nothing } } },
  },
  {
    id: 'near', name: 'What’s on near me', of: 'components/calendar/NearSettingsSheet.svelte', load: () => import('#lib/components/calendar/NearSettingsSheet.svelte'),
    states: { open: { props: { open: true, settings: { on: true, km: 10, events: true, activities: true, help: false, scopes: true }, area: 'Fitzroy', onChange: nothing, onClose: nothing } } },
  },
  {
    id: 'search', name: 'Search', of: 'features/search/SearchOverlay.svelte', load: () => import('#lib/features/search/SearchOverlay.svelte'), popup: false,
    states: {
      open: { before: async () => void ((await import('#lib/stores/searchOverlay.svelte.ts')).searchOverlay.open = true) },
      typed: { before: async () => void ((await import('#lib/stores/searchOverlay.svelte.ts')).searchOverlay.open = true), act: () => type('.so-field input', 'bike') },
    },
  },
];
