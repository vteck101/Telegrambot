# Deploy on VPS (tg.dvn.nagapoollay.com)

Runs beside the existing DVN ContentCreator stack. Traefik on `~/dvn-productions` terminates TLS and routes `tg.dvn.nagapoollay.com` to this Mini App.

## 1. DNS

Add an **A record**:

| Name | Value |
|------|-------|
| `tg.dvn` (or `tg.dvn.nagapoollay.com` depending on DNS panel) | `72.62.100.32` |

## 2. Clone on the VPS

```bash
ssh dvn
cd ~
git clone https://github.com/vteck101/Telegrambot.git telegrambot
cd ~/telegrambot
cp .env.example .env
nano .env   # set TELEGRAM_BOT_TOKEN, POSTGRES_PASSWORD
```

## 3. Traefik routes

Merge `deploy/traefik-routes.yml` into `~/dvn-productions/traefik-dynamic.yml` (add the routers + service under the existing `http:` block), then:

```bash
cd ~/dvn-productions
docker compose restart traefik
```

The `telegrambot-miniapp` container joins network `dvn-productions_default` so Traefik can reach it.

## 4. Deploy

```bash
cd ~/telegrambot
chmod +x scripts/deploy-vps.sh
./scripts/deploy-vps.sh
```

Verify:

```bash
curl -s https://tg.dvn.nagapoollay.com/api/health
```

## 5. BotFather

Set **Menu Button → Web App** URL to `https://tg.dvn.nagapoollay.com`.

## GitHub access on VPS

If `git pull` fails with `Permission denied (publickey)`, use a deploy key or HTTPS token — same pattern as [ContentCreator VPS-DEPLOY](https://github.com/vteck101/DVN/blob/main/docs/VPS-DEPLOY.md).

## Troubleshooting

| Issue | Fix |
|-------|-----|
| 502 on `tg.dvn...` | `docker compose ps` in `~/telegrambot`; ensure `telegrambot-miniapp` is on `dvn-productions_default` |
| API 401 in Mini App | Open from Telegram (not browser); `initData` is required for favorites/watch |
| Bot does not send video | Check `TELEGRAM_BOT_TOKEN` in `.env`; `docker compose logs backend` |
| Traefik cert errors | Confirm DNS points to VPS; `docker compose logs traefik` in `~/dvn-productions` |
