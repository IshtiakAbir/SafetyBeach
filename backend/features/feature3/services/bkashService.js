import axios from 'axios';

/**
 * bKash Tokenized Checkout — REAL payment gateway integration (Module 4)
 * --------------------------------------------------------------------
 * Flow:
 *   1. grantToken()      POST {base}/tokenized/checkout/token/grant
 *   2. createPayment()   POST {base}/tokenized/checkout/create   → returns bkashURL
 *   3. The traveller is redirected to bkashURL, enters wallet number, OTP and PIN on bKash's own page.
 *   4. bKash redirects the browser to our callbackURL?paymentID=...&status=success|failure|cancel
 *   5. executePayment()  POST {base}/tokenized/checkout/execute  → money is deducted, returns trxID
 *   6. refundPayment()   POST {base}/tokenized/checkout/payment/refund  (instant refund on cancellation)
 *
 * Credentials come from backend/.env (issued by bKash to a merchant account):
 *   BKASH_BASE_URL     sandbox: https://tokenized.sandbox.bka.sh/v1.2.0-beta
 *                      live:    https://tokenized.pay.bka.sh/v1.2.0-beta
 *   BKASH_USERNAME, BKASH_PASSWORD, BKASH_APP_KEY, BKASH_APP_SECRET
 *   BKASH_CALLBACK_URL (optional) default http://localhost:5001/api/feature3/premium/bkash/callback
 *
 * Sandbox credentials only move test money between bKash test wallets.
 * Real money is deducted ONLY with LIVE merchant credentials on the live base URL.
 */

const SANDBOX_BASE_URL = 'https://tokenized.sandbox.bka.sh/v1.2.0-beta';
const TIMEOUT_MS = 30000;

const config = () => ({
  baseUrl: (process.env.BKASH_BASE_URL || SANDBOX_BASE_URL).replace(/\/+$/, ''),
  username: process.env.BKASH_USERNAME || '',
  password: process.env.BKASH_PASSWORD || '',
  appKey: process.env.BKASH_APP_KEY || '',
  appSecret: process.env.BKASH_APP_SECRET || '',
  callbackUrl:
    process.env.BKASH_CALLBACK_URL ||
    `http://localhost:${process.env.PORT || 5001}/api/feature3/premium/bkash/callback`
});

export class BkashError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'BkashError';
    this.details = details;
  }
}

export const isBkashConfigured = () => {
  const c = config();
  return Boolean(c.username && c.password && c.appKey && c.appSecret);
};

export const bkashMode = () => (config().baseUrl.includes('sandbox') ? 'sandbox' : 'live');

let tokenCache = { idToken: null, expiresAt: 0 };

/** Throws a BkashError if bKash answered with a non-success status code. */
const ensureOk = (data, action) => {
  // bKash returns statusCode "0000" on success; errors come as statusCode/errorCode + message.
  const code = data?.statusCode ?? data?.errorCode;
  if (code && code !== '0000') {
    throw new BkashError(`${action} failed: ${data.statusMessage || data.errorMessage || code}`, data);
  }
  return data;
};

export const grantToken = async () => {
  if (tokenCache.idToken && Date.now() < tokenCache.expiresAt) return tokenCache.idToken;
  const c = config();
  if (!isBkashConfigured()) throw new BkashError('bKash credentials are not configured in backend/.env');

  let data;
  try {
    ({ data } = await axios.post(
      `${c.baseUrl}/tokenized/checkout/token/grant`,
      { app_key: c.appKey, app_secret: c.appSecret },
      {
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', username: c.username, password: c.password },
        timeout: TIMEOUT_MS
      }
    ));
  } catch (err) {
    if (!err.response) {
      throw new BkashError(`Could not reach bKash at ${c.baseUrl} (${err.code || err.message}). Check your internet connection.`);
    }
    const d = err.response.data || {};
    const msg = d.statusMessage || d.errorMessage || d.message || `HTTP ${err.response.status}`;
    throw new BkashError(`bKash rejected the merchant credentials (${msg}). Check the BKASH_* values in backend/.env.`, d);
  }
  ensureOk(data, 'bKash token grant');
  if (!data?.id_token) throw new BkashError('bKash did not return an id_token', data);

  const lifetimeSec = Number(data.expires_in) || 3600;
  tokenCache = { idToken: data.id_token, expiresAt: Date.now() + (lifetimeSec - 60) * 1000 };
  return data.id_token;
};

const authedPost = async (path, body, action) => {
  const c = config();
  const idToken = await grantToken();
  try {
    const { data } = await axios.post(`${c.baseUrl}${path}`, body, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: idToken,
        'X-App-Key': c.appKey
      },
      timeout: TIMEOUT_MS
    });
    return ensureOk(data, action);
  } catch (err) {
    if (err instanceof BkashError) throw err;
    if (err.response?.status === 401) tokenCache = { idToken: null, expiresAt: 0 };
    if (!err.response) {
      throw new BkashError(`${action} failed: could not reach bKash (${err.code || err.message}). Check your internet connection.`);
    }
    throw new BkashError(`${action} failed: ${err.response?.data?.statusMessage || err.message}`, err.response?.data || {});
  }
};

/** Step 2 — returns { paymentID, bkashURL, ... } */
export const createPayment = async ({ amount, invoiceNumber, payerReference, callbackQuery = '' }) => {
  const c = config();
  const data = await authedPost(
    '/tokenized/checkout/create',
    {
      mode: '0011',
      payerReference: String(payerReference || 'SafetyBeach').slice(0, 50),
      callbackURL: `${c.callbackUrl}${callbackQuery}`,
      amount: Number(amount).toFixed(2),
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: invoiceNumber
    },
    'bKash create payment'
  );
  if (!data.paymentID || !data.bkashURL) throw new BkashError('bKash did not return a payment URL', data);
  return data;
};

/** Step 5 — deducts the money. Returns { trxID, transactionStatus: 'Completed', amount, customerMsisdn, ... } */
export const executePayment = (paymentID) => authedPost('/tokenized/checkout/execute', { paymentID }, 'bKash execute payment');

/** Used when execute times out — asks bKash for the real final status. */
export const queryPayment = (paymentID) => authedPost('/tokenized/checkout/payment/status', { paymentID }, 'bKash query payment');

/** Instant refund back to the customer's bKash wallet. Returns { refundTrxID, transactionStatus, amount, ... } */
export const refundPayment = ({ paymentID, trxID, amount, sku, reason }) =>
  authedPost(
    '/tokenized/checkout/payment/refund',
    {
      paymentID,
      trxID,
      amount: Number(amount).toFixed(2),
      sku: String(sku || 'premium').slice(0, 255),
      reason: String(reason || 'Membership cancelled').slice(0, 255)
    },
    'bKash refund'
  );
