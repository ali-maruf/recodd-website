# Deploying to Hostinger

This site is a Node.js app with an admin panel that writes to disk (site copy,
uploaded video and images, and enquiry leads). That one fact decides which
Hostinger product works.

| Hostinger product | Works? |
| --- | --- |
| **VPS** (KVM 1 and up) | **Yes — recommended.** You control the disk, so uploads and leads survive deploys. |
| **Business / Cloud** web hosting | Runs Node.js apps, but Hostinger's docs say server-side file changes do not survive a redeploy. Only use it if you confirm a writable folder outside the app directory. See the end of this file. |
| Premium / Single web hosting | No. PHP only, no Node.js apps. |
| Website Builder | No. |

Everything below is for the VPS path.

---

## 1. Create the VPS

In hPanel: **VPS → Create**. Ubuntu 24.04, plain (no control-panel template
needed). KVM 1 is enough to start; KVM 2 if you will upload a lot of 4K video.
Note the **IP address** and set a root password.

## 2. Point the domain at it

In **Domains → DNS Zone** for your domain:

| Type | Name | Points to |
| --- | --- | --- |
| A | `@` | your VPS IP |
| A | `www` | your VPS IP |

Delete any other A records for `@` and `www`. DNS takes 5–60 minutes.

## 3. Prepare the server

SSH in (`ssh root@YOUR-VPS-IP`), then:

```bash
curl -fsSL https://raw.githubusercontent.com/YOUR-REPO/main/deploy/setup-vps.sh -o setup-vps.sh
# …or just paste the file across with nano, it is short.
sudo bash setup-vps.sh
```

It installs Node 22, nginx and PM2, opens the firewall, creates
`/var/www/recodd` (the app) and `/var/www/recodd-data` (content, uploads,
leads — deliberately outside the app folder so deploys can't wipe it), writes
`/etc/recodd.env` with a **generated admin password**, and schedules a nightly
backup.

**Copy the admin password it prints.** It is also in `/etc/recodd.env`.

## 4. Get the code onto the server

**With git** (best — updates are then one command):

```bash
cd /var/www/recodd
git clone YOUR-REPO-URL .
```

**Or from your Mac**, if the code isn't on GitHub:

```bash
# run this on your Mac, from the project folder
rsync -av --delete \
  --exclude node_modules --exclude .next --exclude data --exclude .env.local \
  ./ root@YOUR-VPS-IP:/var/www/recodd/
```

## 5. Build and start it

On the server:

```bash
cd /var/www/recodd
npm ci
npm run build

# PM2 reads the secrets from /etc/recodd.env
set -a && . /etc/recodd.env && set +a
pm2 start deploy/ecosystem.config.cjs --update-env
pm2 save
pm2 startup systemd -u $USER --hp $HOME   # run the line it prints back
```

Check it: `curl -I http://127.0.0.1:3000` should return `200`.

## 6. Put nginx in front

```bash
sudo cp /var/www/recodd/deploy/nginx.conf /etc/nginx/sites-available/recodd
sudo nano /etc/nginx/sites-available/recodd     # replace YOUR-DOMAIN.com.au
sudo ln -sf /etc/nginx/sites-available/recodd /etc/nginx/sites-enabled/recodd
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

The site should now answer on `http://your-domain.com.au`.

> The `client_max_body_size 1024M` line in that config is not optional. nginx's
> default is 1 MB, and video uploads in the admin would fail with a "413"
> error long before the app's own limit applied.

## 7. Turn on HTTPS

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com.au -d www.your-domain.com.au
```

Certbot edits the nginx config and renews automatically. The site sends an
HSTS header, so serve it over HTTPS from here on.

## 8. Finish setup in the admin

Go to `https://your-domain.com.au/admin` and sign in with the generated
password, then:

1. **Site copy → Site-wide**: real email, phone, Instagram, TikTok, ABN, and
   **your real domain** (it drives Google listings and link previews).
2. **Videos**: upload the showreel and a cover image.
3. Replace the example case studies, testimonial and statistics. The dashboard
   lists everything outstanding in red.

---

## Updating the site later

```bash
cd /var/www/recodd
git pull
npm ci
npm run build
pm2 reload recodd --update-env
```

Your content, uploads and leads live in `/var/www/recodd-data` and are not
touched by this.

## Backups

A nightly job writes `/var/www/recodd-data/backups/recodd-YYYY-MM-DD.tar.gz`
and keeps 14 days. Pull a copy to your Mac now and then — leads are customer
personal information, so keep them somewhere safe:

```bash
rsync -av root@YOUR-VPS-IP:/var/www/recodd-data/backups/ ~/recodd-backups/
```

## If something breaks

```bash
pm2 logs recodd --lines 100      # app errors
pm2 restart recodd --update-env  # restart after an env change
sudo tail -50 /var/log/nginx/error.log
sudo systemctl status nginx
```

"Uploads fail at about 1 MB" → `client_max_body_size` is missing from the
nginx config. "The admin says the data folder is read-only" → check the owner
of `/var/www/recodd-data` matches the user PM2 runs as.

---

## The Business / Cloud shared-hosting route

Hostinger's Business and Cloud plans can run Next.js apps from hPanel
(**Websites → Node.js app**, deploy from GitHub or a zip; `npm install` and the
build run automatically). The site itself would work, but:

- Their documentation states that files written on the server **do not survive
  a redeploy**. Uploaded video, edited copy and captured leads are exactly
  that kind of file.
- Set `DATA_DIR` (in the app's Environment Variables panel) to a folder
  **outside** the deployment directory, e.g. `/home/uXXXXXXX/recodd-data`,
  then test it: upload an image in the admin, redeploy, and check the image is
  still there. If it is gone, that plan cannot host the admin and you want the
  VPS.
- The admin shows a red banner if the data folder is not writable.

Sources: [Node.js on Hostinger](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/),
[Node.js hosting options](https://www.hostinger.com/support/node-js-hosting-options-at-hostinger/).
