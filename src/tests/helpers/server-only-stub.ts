/**
 * No-op stand-in for the `server-only` package.
 *
 * That package throws on import outside a React Server Component, which is
 * exactly what makes it a useful guard in the application — and exactly what
 * makes it unusable in a plain Node test process. Next.js resolves it to an
 * empty module via the `react-server` export condition; Vitest is pointed here
 * instead.
 */
export {};
