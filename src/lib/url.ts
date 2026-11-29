/** Prefixes site-relative paths with the deployment base (needed for GitHub project pages). */
export function withBase(base: string, path: string): string {
  if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(path)) return path;
  const root = base.endsWith('/') ? base : `${base}/`;
  return root + path.replace(/^\/+/, '');
}

export const href = (path: string): string => withBase(import.meta.env.BASE_URL, path);
