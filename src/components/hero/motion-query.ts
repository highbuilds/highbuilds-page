// Media queries for motion preferences. In dev only, `?motion=reduce` forces the
// reduced-motion branch so it can be checked in a browser that cannot emulate it.
const forced = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('motion') : null;

const NEVER = '(max-width: 0px)';
const ALWAYS = '(min-width: 0px)';

export function motionQuery(query: string): string {
  if (forced !== 'reduce') return query;
  return query
    .replaceAll('(prefers-reduced-motion: no-preference)', NEVER)
    .replaceAll('(prefers-reduced-motion: reduce)', ALWAYS);
}
