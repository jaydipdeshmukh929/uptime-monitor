const axios = require('axios');
const { assertPublicUrl } = require('../utils/urlSafety');

const TIMEOUT_MS = 10000;
const MAX_REDIRECTS = 3;

// Returns { status, statusCode, responseTimeMs, error } and never throws
async function probe(monitor) {
  const started = Date.now();
  let url = monitor.url;
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      await assertPublicUrl(url); // re-checked on every hop (DNS rebinding / redirect SSRF)
      const res = await axios.get(url, {
        timeout: TIMEOUT_MS,
        maxRedirects: 0, // we follow redirects ourselves so each hop is validated
        validateStatus: () => true,
        responseType: 'stream',
        headers: { 'User-Agent': 'UptimeMonitor/1.0' },
      });
      res.data.destroy(); // we only need the status, not the body

      const location = res.headers.location;
      const isRedirect = res.status >= 300 && res.status < 400 && location;
      if (res.status !== monitor.expectedStatus && isRedirect && hop < MAX_REDIRECTS) {
        url = new URL(location, url).toString();
        continue;
      }
      const ok = res.status === monitor.expectedStatus;
      return {
        status: ok ? 'up' : 'down',
        statusCode: res.status,
        responseTimeMs: Date.now() - started,
        error: ok ? null : `Expected ${monitor.expectedStatus}, got ${res.status}`,
      };
    }
  } catch (e) {
    return { status: 'down', statusCode: null, responseTimeMs: null, error: e.code || e.message };
  }
}

module.exports = { probe };