// Cookies are scoped to host/path, not port. A fixture on :3003 must never
// replace the real application's :3000 owner/session cookies.
export function fixtureResponseHeaders(upstreamHeaders) {
 const headers = Object.fromEntries(upstreamHeaders);
 for (const name of ['set-cookie', 'content-length', 'content-encoding', 'transfer-encoding']) delete headers[name];
 headers['cache-control'] = 'no-store';
 return headers;
}
