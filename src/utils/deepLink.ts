import { parseRoute, type ParsedRoute } from '@/routing/routeRegistry';

export type ParsedDeepLink = ParsedRoute;

export function parseDeepLink(search: string, hash: string, pathname = ''): ParsedDeepLink {
  return parseRoute(pathname || '/', search, hash);
}
