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
