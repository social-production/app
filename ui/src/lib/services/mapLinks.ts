import type { LinksPage } from '#lib/domain/linkWeb.ts';
import { placeIndex } from '#lib/holo/index.ts';

/** Every link between listed spaces (`/index/links`, ADR 0154); `past` adds ended ones. */
export async function listMapLinks(past: boolean): Promise<LinksPage> {
  const page = await placeIndex<Partial<LinksPage>>('links', past ? { past: 'true' } : {});
  return { nodes: page.nodes ?? [], edges: page.edges ?? [] };
}
