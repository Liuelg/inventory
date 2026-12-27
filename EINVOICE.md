# Electronic tax invoices and the phone app

Prepares the system for Ethiopia's Electronic Invoicing System Administration Directive No. 1142/2026. **It does not talk to the Ministry yet.** No official public API specification was found (checked December 2026), so only a simulator is connected.

## Turning it on for a trial

1. Set `EINVOICE_PROVIDER=mock` for the backend and restart. Use a test or demo database, not production.
2. As admin, open **Tax invoices → Tax settings**. Fill in the seller details and choose the stores.
3. Set which products charge VAT. Every product starts as **non-taxable**.
4. Record a sale. The receipt opens once it is registered, marked "TEST ONLY".

| Variable | Values | Purpose |
|---|---|---|
| `EINVOICE_PROVIDER` | `off` (default), `mock`, `mor` | Which service registers invoices. `mor` refuses to start until it is implemented |
| `EINVOICE_MOCK_MODE` | `ok` (default), `offline`, `reject` | Makes the simulator fail, to practise outages |

With `off`, sales work exactly as before.

## How it works

- The sale is saved first, then registered in the background. An outage never blocks a sale. The worker retries for as long as it takes, and the Tax invoices page shows the time left of the 72 hours.
- Before each retry it asks whether the earlier attempt went through, so a sale isn't registered twice.
- A sale with a registered invoice can't be edited or deleted. An admin has to cancel the invoice first, and that needs approval.
- The invoice record keeps its own copy of the data and a history, and outlives the sale.
- Amounts are in Birr, converted at the sale's stored rate. If no real rate was available, the invoice is held as "Needs fixing" instead of being sent wrong.
- Stores that use PEDS are excluded, because PEDS already registers their sales.

## Connecting the real service

Implement the methods listed in `api/src/services/einvoice/providers/index.js` inside `providers/mor.js`. It can point at the Ministry or at an accredited supplier's API. Nothing else should need to change, unless the specification requires fields that `document.js` does not have (item codes and units are likely ones).

Keep API keys and the signing certificate in environment variables or files on the server. They must never go into the phone app.

## Still open under the directive

From secondary sources (law firm and vendor guides), so confirm against the official text:

- Authorisation of the system, INSA security clearance and a digital signature certificate.
- Mobile points of sale have to report their location (geo-fencing).
- Sending the receipt to the customer by SMS or email. The app can share it by hand.
- Credit and debit notes for price adjustments.
- Selling while the **phone** itself has no connection. The queue covers the server losing contact with the Ministry, not the phone losing contact with the server.

## Phone app (Android)

The same React app, wrapped with Capacitor. Needs Android Studio.

```bash
cd app
cp .env.mobile.example .env.mobile   # address of the live server, https only
npm run mobile:sync                  # build and copy into android/
npm run mobile:open                  # open Android Studio, then press Run
```

Run `mobile:sync` again after every frontend change. If `CORS_ORIGIN` is set on the server, add `https://localhost` to it: that is the origin the Android app sends.

The app is called **IMS**. Its icon is `app/public/ims.svg`, redrawn for Android in `android/app/src/main/res/drawable-v24`. Raise `versionCode` in `android/app/build.gradle` for every release.

For the Play Store, build a signed bundle in Android Studio (**Build → Generate Signed App Bundle**). Back up the signing key: updates are impossible without it. An iPhone version needs a Mac with Xcode (`npm i @capacitor/ios && npx cap add ios`).

## Tests

```bash
cd api
npm test                                                              # tax maths only
TEST_MONGO_URI=mongodb://127.0.0.1:27017/inventory_test npm test      # whole flow; ERASES that database
```
