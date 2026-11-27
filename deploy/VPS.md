# Deploy num VPS Linux simples (Hetzner, sem Plesk)

Para Plesk, ver `DEPLOY.md` na raiz. Isto é a alternativa: Node 22 + PM2 + Caddy (ou nginx).

```
visitante ──https──> Caddy/nginx :443 ──> 127.0.0.1:3000 (PM2 → server.js → Next.js)
```

## 1 · Uma vez, no servidor (precisa de sudo)

```bash
# Node 22 LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs git
sudo npm i -g pm2
pm2 startup systemd      # corre o comando que ele imprimir, para arrancar no boot
```

Proxy: **Caddy** (`deploy/Caddyfile`, TLS automático) ou, se já houver nginx,
`deploy/nginx.conf` + `certbot --nginx`. Trocar `yourpage.example.com` pelo domínio real.

DNS: registo **A** do domínio → IP do servidor, antes de pedir o certificado.

## 2 · Código e env

```bash
git clone https://github.com/FabioRocha-pt/Your-Page.git ~/yourpage
cd ~/yourpage
cp deploy/env.production.template .env.production
chmod 600 .env.production
nano .env.production     # NEXT_PUBLIC_APP_URL=https://<domínio> + chaves Supabase/Resend
```

`NEXT_PUBLIC_*` ficam embutidas no build — mudar uma obriga a novo build.

## 3 · Build e arranque (e cada redeploy)

```bash
bash deploy/deploy.sh
```

Faz `git pull`, `npm ci` com devDependencies, `npm run build` e arranca/recarrega no PM2.
Logs: `pm2 logs yourpage`.

## 4 · Supabase (obrigatório)

Authentication → URL Configuration:
- Site URL: `https://<domínio>`
- Redirect URLs: `https://<domínio>/auth/callback*` (manter também o de localhost)

Sem isto, o magic link de login falha. Ver também o SMTP em `supabase/templates/`.

## 5 · Verificar

```bash
curl -sI https://<domínio>/            # 200
curl -sI https://<domínio>/shots/main.webp
```

Depois no browser: `/login` → o link tem de voltar ao domínio (não a localhost),
`/start` → publicar → abrir `/p/<slug>`.
