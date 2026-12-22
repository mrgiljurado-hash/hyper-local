// Fetch with a timeout and a size cap, for server-side calls to third parties.
const UA = 'HyperLocal/0.1 (+https://github.com/hyper-local)';

export async function fetchText(url, { timeout = 8000, maxBytes = 5_000_000, accept } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, ...(accept ? { Accept: accept } : {}) }, redirect: 'follow' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const len = Number(res.headers.get('content-length') || 0);
    if (len > maxBytes) throw new Error('Response too large');
    const body = await res.text();
    if (body.length > maxBytes) throw new Error('Response too large');
    return body;
  } finally {
    clearTimeout(timer);
  }
}

// Some services (e.g. Legistar) answer in XML unless asked for JSON.
export async function fetchJSON(url, opts = {}) {
  return JSON.parse(await fetchText(url, { accept: 'application/json', ...opts }));
}
