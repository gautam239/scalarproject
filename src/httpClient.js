const axios = require('axios');
const pRetry = require('p-retry');
const pTimeout = require('p-timeout');

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function makeRequest(axiosOptions, { retries = 5, timeoutMs = 30000 } = {}) {
  const op = async () => {
    const res = await axios({
      ...axiosOptions,
      validateStatus: () => true
    });

    if (res.status === 429) {
      const retryAfter = parseInt(res.headers['retry-after'] || '0', 10);
      const wait = retryAfter > 0 ? retryAfter : 5;
      await sleep(wait * 1000);
      throw new pRetry.AbortError('retry');
    }

    if (res.status >= 500) throw new Error('retry');

    return res;
  };

  return pTimeout(
    pRetry(op, {
      retries
    }),
    timeoutMs
  );
}

module.exports = { makeRequest };
