/*
 * Ministry of Revenues Electronic Invoice Registration System.
 *
 * Deliberately not implemented: as of December 2026 we found no official public
 * API specification, and guessing field names for tax data is worse than not
 * sending it. Once the Ministry (or an accredited supplier) provides the spec
 * and a test environment, implement the methods described in ./index.js here.
 * Nothing outside this file should need to change.
 *
 * Expected configuration (Directive 1142/2026, Art. 19): MOR_API_URL,
 * MOR_SYSTEM_NUMBER, MOR_API_KEY, MOR_CLIENT_SECRET, plus a digital signature
 * certificate from INSA or another authorised body.
 */
function notImplemented() {
  throw new Error(
    "EINVOICE_PROVIDER=mor is not available yet: the Ministry's API still has to be implemented in providers/mor.js. Use off or mock."
  )
}

export default {
  name: "mor",
  isTest: false,
  assertReady: notImplemented,
  register: notImplemented,
  find: notImplemented,
  cancel: notImplemented,
  cancellationStatus: notImplemented,
}
