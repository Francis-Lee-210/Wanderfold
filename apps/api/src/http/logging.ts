/** Recovery credentials occur in a URL path; verification credentials occur in
 * the query. Neither belongs in an HTTP access log. */
export function requestLog(request: { method: string; url?: string }) {
  const path = request.url?.split('?')[0]
  return {
    method: request.method,
    path: path?.startsWith('/api/auth/reset-password/') ? '/api/auth/reset-password/[redacted]' : path,
  }
}
