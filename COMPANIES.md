# Companies

Several companies can use one installation. Staff first enter their **company code**, then sign in with their own account. The device remembers the company; "Change company" on the login page switches it.

## How data is separated

Each company has its own MongoDB database. The database that existed before (`inventory_db`) belongs to the first company and is not moved or changed. New companies get `inventory_db_<id>`.

So two companies can use the same emails, store codes and invoice numbers, and no query can reach another company's records. `inventory_db` also holds the list of companies and the owner's login.

Shared by all companies:

- **Uploaded photos** are in one `uploads` folder. As before, anyone with a photo's exact address can open it.
- **Telegram** messages are sent for the first company only.
- **E-invoicing** (`EINVOICE_PROVIDER`) is one setting for the server. Seller details and stores are per company.

## First start after updating

The first company is created automatically with the name `Sina Leather` and the code `SINA`. You can change both on the owner page.

Everyone has to sign in once more. Installed phone apps have to be rebuilt and updated, because older versions don't send a company.

## The owner page

`https://your-domain/owner` lists the companies. You can add one (with its first admin), rename it, change its code, and suspend or reactivate it. Suspending signs everyone out and keeps the data. Companies can't be deleted there.

The owner login is separate from staff accounts and can't open a company's data. Create it on the server, or run it again to reset the password:

```bash
docker exec -it inventory-backend node create-owner.js you@example.com
```

## A company with sample data

Adds a separate company with stores, products, stock and a month of sales, to try the system without touching real data. It prints the logins once.

```bash
docker exec -it inventory-backend node create-demo-company.js "Demo Leather" DEMO
```

Suspend it on the owner page when you are done.

## PEDS

A PEDS machine of any company other than the first needs the company code in its callback URL: `/api/peds/callback?company=CODE` and `/api/peds/callback/void?company=CODE`.

## Server scripts

`seed-admin.js`, `hash-password.js` and the scripts in `src/scripts/` only work on the first company.

## Tests

```bash
cd api
TEST_MONGO_URI=mongodb://127.0.0.1:27017/inventory_test npm test
```
