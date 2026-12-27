// SvelteKit's `$app/paths` for the sheet gallery.
export const base = '';
export const assets = '';
export const asset = (path) => path;
export const resolve = (route, params = {}) =>
  route.replace(/\[(\w+)\]/g, (_, key) => encodeURIComponent(params[key] ?? ''));
