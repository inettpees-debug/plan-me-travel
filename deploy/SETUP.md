# Setup: Voyiant live (voyiant.com · app.voyiant.com · api.voyiant.com)

Stand: 16.12.2026. Frontends laufen auf **Cloudflare Workers (static assets)**,
die API auf einer **Hetzner-VM**. Diese Anleitung führt durch die Schritte,
die **außerhalb des Repos** passieren (Accounts, DNS, VM). Alles im Repo ist
vorbereitet: `wrangler.jsonc` (App + Site), `.env.production`, CORS-Allowlist,
systemd-Unit und Caddyfile in `deploy/`.

## Übersicht

| Stück | Wo | Wie |
| --- | --- | --- |
| Marketing-Site | Cloudflare Workers `voyiant-site` | Root-Verzeichnis `site/` |
| App | Cloudflare Workers `voyiant-app` | Root-Verzeichnis `/` |
| API | Hetzner-VM, systemd + Caddy | `api.voyiant.com` |

---

## 1. Cloudflare: Frontends

1. **Bestehendes Projekt** (baut die App): Worker umbenennen zu `voyiant-app`
   (Settings → Name). Root bleibt `/`, Build `npm run build`,
   Deploy `npx wrangler deploy`. Nach dem nächsten Push deployed es grün –
   die `wrangler.jsonc` in der Repo-Wurzel gehört dazu.
2. **Zweites Projekt anlegen:** Workers & Pages → Create → Workers →
   Git-Repository `inettpees-debug/voyiant` verbinden → **Root-Verzeichnis
   `site/`**, Build `npm run build`, Deploy `npx wrangler deploy`.
   Name: `voyiant-site` (muss zur `site/wrangler.jsonc` passen).
3. **Nach grünen Builds + geprüften Rechts-Texten** (Gate, s. unten):
   Custom Domains zuordnen –
   - `voyiant-site` → `voyiant.com` (+ optional `www.voyiant.com`)
   - `voyiant-app` → `app.voyiant.com`
   Cloudflare legt die DNS-Records automatisch an.

**Gate vor dem Public-Machen:** Impressum-Platzhalter füllen und die
TODO-Inett-Texte prüfen (Liste: Handoff §6.3) – die Seiten wären sonst live
mit ungeprüften Texten.

## 2. Hetzner: VM anlegen

1. [konsole.hetzner.com](https://konsole.hetzner.com) → New Project „voyiant“.
2. **Server:** CX22 (2 vCPU, 4 GB), Standort Falkenstein (DE),
   Image **Ubuntu 24.04**, SSH-Key hinterlegen (Password-Login bleibt aus).
3. **Firewall** (Cloud Firewall im Panel): nur Ports 22, 80, 443 frei geben.

## 3. VM: Software + API

Per SSH auf die VM (`ssh root@<VM-IP>`):

```bash
# Node 22 + Caddy (offizielle Paketquellen)
apt update && apt install -y curl ca-certificates
curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt install -y nodejs
apt install -y debian-keyring debian-archive-keyring apt-transport-https caddy git sqlite3

# Code (read-only reicht; deployed wird aus dem Build)
useradd -m -s /bin/bash voyiant
su - voyiant
git clone https://github.com/inettpees-debug/voyiant.git /opt/voyiant  # als root, dann chown -R voyiant:voyiant /opt/voyiant
cd /opt/voyiant/server && npm ci && npm run build
exit

# Datenverzeichnis + Rechte
mkdir -p /var/lib/voyiant && chown voyiant:voyiant /var/lib/voyiant

# Secrets/Env (NICHT im Repo): /etc/voyiant.env
cat > /etc/voyiant.env <<'EOF'
AUTH_SECRET=<openssl rand -hex 32 einsetzen>
DATA_DIR=/var/lib/voyiant
CORS_ORIGINS=https://voyiant.com,https://www.voyiant.com,https://app.voyiant.com
EOF
chmod 600 /etc/voyiant.env

# Dienst + Proxy
cp /opt/voyiant/deploy/voyiant-api.service /etc/systemd/system/
cp /opt/voyiant/deploy/Caddyfile /etc/caddy/  # ersetzt die Beispiel-Datei
systemctl daemon-reload
systemctl enable --now voyiant-api caddy
```

## 4. Cloudflare: DNS für die API

DNS → Record hinzufügen: **A `api` → `<VM-IP>`** – als **DNS-only**
(graue Wolke!). Grund: Caddy braucht direkte Let's-Encrypt-Anfragen, und der
Server zählt `req.ip` selbst (Rate-Limit) – ein Cloudflare-Proxy würde beides
kaputtmachen, solange kein `trust proxy` konfiguriert ist.

## 5. Backups (VM-Cron)

```bash
cat > /etc/cron.daily/voyiant-backup <<'EOF'
#!/bin/sh
mkdir -p /var/backups/voyiant
sqlite3 /var/lib/voyiant/plan-me-travel.sqlite ".backup /var/backups/voyiant/db-$(date +%F).sqlite"
find /var/backups/voyiant -name 'db-*.sqlite' -mtime +14 -delete
EOF
chmod +x /etc/cron.daily/voyiant-backup
```

Ehrlich: Snapshots auf derselben VM sind kein echtes Backup. Später:
Litestream → Object Storage (steht in der Roadmap).

## 6. Rauch-Test (nach allem)

- [ ] `https://api.voyiant.com/health` → `{"status":"ok",...}`
- [ ] `https://voyiant.com` → Marketing-Site, Impressum/Datenschutz erreichbar
- [ ] Beta-Formular absenden → „Du bist dabei!“; Zeile landet in der DB
  (`sqlite3 /var/lib/voyiant/plan-me-travel.sqlite 'SELECT * FROM beta_signups;'`)
- [ ] `https://app.voyiant.com` → App lädt; Konto anlegen → Anmeldung klappt
  (dann zeigt auch der Spiegel-Sync, dass die API verbunden ist)
- [ ] Erneutes Absenden mit gleicher E-Mail → weiterhin „Du bist dabei!“
  (stilles Duplikat)
- [ ] 6× hintereinander absenden → Rate-Limit (Formular zeigt ehrlichen Fehler)

## Update-Pfad (später)

Codeänderungen: lokal committen/pushen → VM: `su - voyiant`, `cd
/opt/voyiant && git pull`, `cd server && npm ci && npm run build`, `sudo
systemctl restart voyiant-api`. Frontends deployen Cloudflare-Builds automatisch
bei jedem Push auf `main`.
