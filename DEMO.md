# Public Demo

A second copy of the app for showing your work. It runs the same code as production, but with:

- **Its own database** (`inventory_demo`, its own Docker volume). It never connects to the real one.
- **Made-up sample data**: 3 stores, 19 leather products, 3 stock deliveries, transfers (accepted, pending and rejected) and about 30 days of sales. All names and numbers are invented.
- **A daily reset**: at 03:00 the database is wiped and seeded again, so whatever visitors change goes away.
- **One-click logins** on the login page, plus a "Demo mode" banner inside the app.
- **Safety switches** (`DEMO_MODE=true`):
  - Telegram notifications are off (no token is passed, and the bot stays off even if one is).
  - The PEDS fiscal printer integration is blocked.
  - Password changes and editing or deleting users are blocked, so no visitor can lock others out.

Demo accounts (password `demo1234`):

| Role  | Login                     |
|-------|---------------------------|
| Admin | `admin@demo.com`          |
| Stock | `stock@demo.com`          |
| HR | `hr@demo.com` |
| Finance | `finance@demo.com` |
| Sales | `sales.downtown@demo.com`, `sales.mall@demo.com`, `sales.airport@demo.com` |

---

## Run it locally

```bash
# DEMO_JWT_SECRET can be anything locally
DEMO_JWT_SECRET=local-demo docker compose -f docker-compose.demo.yml up -d --build
```

Open http://localhost:8081. The data is seeded automatically the first time the backend starts with an empty database.

Stop it with `docker compose -f docker-compose.demo.yml down`. Add `-v` to delete the demo volumes too.

---

## Deploy next to production (same droplet)

The compose file has its own project name (`inventory-demo`), container names, network and volumes, so it does not touch the production containers. It listens on `127.0.0.1:8081`, where production uses `8080`.

### 1. Add the demo secret to the server's `.env`

In `/root/inventory/.env`, add a secret that is **different** from `JWT_SECRET`, so a demo login token can never be used on the real site:

```bash
echo "DEMO_JWT_SECRET=$(openssl rand -base64 32)" >> .env
```

### 2. Start the demo stack

```bash
cd /root/inventory
docker compose -f docker-compose.demo.yml up -d --build
```

### 3. Point a subdomain at it

No domain or DNS record is needed: [sslip.io](https://sslip.io) resolves `demo.165-232-32-216.sslip.io` to `165.232.32.216`. (With your own domain, use an A record and that name instead.) Create `/etc/nginx/sites-available/demo`:

```nginx
server {
    listen 80;
    server_name demo.165-232-32-216.sslip.io;
    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:8081;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/demo /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d demo.165-232-32-216.sslip.io
```

### 4. Updating

`deploy.sh` only rebuilds production. To update the demo after a `git pull`:

```bash
docker compose -f docker-compose.demo.yml up -d --build
```

---

## Reset or change the schedule

Reset now:

```bash
docker compose -f docker-compose.demo.yml exec backend node seed-demo.js
```

`seed-demo.js` **erases the database it points at**, so it refuses to run unless `DEMO_MODE=true`. Production never sets that.

To change the reset time, set `DEMO_RESET_CRON` in `.env` (cron syntax, server time), e.g. `DEMO_RESET_CRON=0 */6 * * *` for every 6 hours.

Sample data lives in `api/src/demo/seed.js` if you want different products or stores.

## Resources

The demo adds a small MongoDB (cache capped at 256 MB, container limited to 512 MB) and a second backend and nginx. On the 2 GB droplet, check `docker stats` after starting it.
