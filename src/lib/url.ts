// Calculator state in the query string, so a calculation can be bookmarked and shared.
// Read once on load, then written back with history.replaceState (no new history entry per change).

export type ParamValue = string | number | boolean | null | undefined;

/** The current page's query parameters. */
export function readParams(search: string = location.search): URLSearchParams {
  return new URLSearchParams(search);
}

/** A number parameter, or undefined if it's missing or not a finite number. */
export function numberParam(params: URLSearchParams, name: string): number | undefined {
  const raw = params.get(name);
  if (raw === null || raw.trim() === '') return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

/**
 * Builds a query string (`?a=1&b=x`, or `''` if empty) from `values`, in their key order.
 * Null, undefined and empty-string values are left out.
 */
export function toSearch(values: Record<string, ParamValue>): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) {
    if (value === null || value === undefined || value === '') continue;
    params.set(name, String(value));
  }
  const search = params.toString();
  return search ? `?${search}` : '';
}

/** Replaces the page's query string with `values`, keeping the path and hash. */
export function writeParams(values: Record<string, ParamValue>): void {
  const search = toSearch(values);
  if (search === location.search) return;
  history.replaceState(history.state, '', location.pathname + search + location.hash);
}
