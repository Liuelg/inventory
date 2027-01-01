# The new ERP version next to the live site

`docker-compose.erp.yml` runs this version as a second copy on the same server, at `http://165.232.32.216:8090`. It has its own folder, database, pictures and secret, so the live site and its data are not touched. Telegram, PEDS and tax registration are off.

It is a plain `http` address: passwords and salaries are not encrypted on the way. Use it for testing, with sample data. For real staff data, first give it a name with `https`.

## Install (once, on the server)

Not in `~/inventory`: that folder is the live site.

```bash
git clone --branch erp --single-branch https://github.com/Liuelg/inventory.git ~/inventory-erp
cd ~/inventory-erp
echo "ERP_JWT_SECRET=$(openssl rand -base64 32)" > .env
docker compose -f docker-compose.erp.yml up -d --build
```

The build takes a few minutes and uses the server's processor, so do it at a quiet time.

## First accounts

The database starts empty. A company with sample data, which prints its sign-ins once:

```bash
docker compose -f docker-compose.erp.yml exec backend node create-demo-company.js "Demo Leather" DEMO
```

For an empty company, create the owner's sign-in, then add the company at `/owner`:

```bash
docker compose -f docker-compose.erp.yml exec backend node create-owner.js you@example.com
```

## Let visitors in without a password

```bash
cd ~/inventory-erp && git pull
echo "ERP_DEMO=true" >> .env
docker compose -f docker-compose.erp.yml up -d --build
```

The sign-in page then has one button per role. Everyone shares the same sample data, which is reset every night at 03:00 server time. Visitors can't upload files or change passwords.

This uses its own database (`inventory_erp_demo`). What was entered before stays in `inventory_erp` and is back after removing the `ERP_DEMO` line and running the last command again. Never enter real data while visitors can sign in.

## Test with new data

Every company has its own database, so a new company is a clean start and nothing has to be erased. Turn the visitors' mode off, which brings back the normal sign-in, then create an owner and add the company at `/owner`:

```bash
cd ~/inventory-erp && sed -i '/^ERP_DEMO=/d' .env
docker compose -f docker-compose.erp.yml up -d --build
docker compose -f docker-compose.erp.yml exec backend node create-owner.js you@example.com
```

## Phone app for this copy

The branch `app-erp` has the phone version too. To run it here instead of `erp`:

```bash
cd ~/inventory-erp && git remote set-branches --add origin app-erp && git fetch origin && git checkout app-erp
docker compose -f docker-compose.erp.yml up -d --build
```

On your own computer, in `app/`, `npm run mobile:test -- http://165.232.32.216:8090` builds `app/android/apk/IMS-Test.apk`. It is called IMS Test and installs next to the real app. It uses plain `http`, so sample data only.

## Update

```bash
cd ~/inventory-erp && git pull && docker compose -f docker-compose.erp.yml up -d --build
```

## Stop

```bash
cd ~/inventory-erp && docker compose -f docker-compose.erp.yml down
```

This keeps the data. Adding `-v` erases this copy's database and pictures for good.

## Good to know

- Memory limits add up to about 700 MB; it normally uses 200 to 400 MB.
- The backup scripts only cover the live site.
- Set `ERP_PORT` in `.env` for another port.
