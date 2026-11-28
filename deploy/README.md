# VPS launch: dhanlaxmiro.services

These files are prepared for an Ubuntu/Debian VPS with Nginx, systemd and Node.js 22+. They have not been applied to a remote server. If the VPS uses Docker, a control panel or a different Linux distribution, adapt the deployment to that environment.

## 1. Domain and application

Point the domain's A record, www record and api record to the VPS. Configure AAAA only when this VPS actually serves IPv6.

Place this repository in `/var/www/dhanlaxmi-ro`, with `frontend/` and `backend/` alongside one another. Create a dedicated Linux service account named `dhanlaxmi`; give it read access to this directory and access to its own backend `.env`. Run dependency installation and builds as the deployment user, not the web server.

Frontend `.env.local`:

```dotenv
VITE_SITE_URL=https://dhanlaxmiro.services
VITE_API_URL=https://api.dhanlaxmiro.services
VITE_ALLOW_INDEXING=true
```

Run from `frontend/`:

```sh
npm ci
npm run build
npm run seo:check
```

Keep the entire `frontend/dist/`, including `.site-meta.json` and `.htaccess`. In `backend/`, run `npm ci --omit=dev` and configure its ignored `.env` using `.env.example`. Keep the app password out of Git and the public build. Verify the service account can read that file. The API permits all origins and answers JSON OPTIONS preflights. `ALLOWED_ORIGINS` is no longer used. The backend requires outbound access to Gmail SMTP port 465.

## 2. Process supervision

Confirm Node is installed at `/usr/bin/node`; otherwise update `ExecStart` in the supplied service file. Review the service account and paths before copying the file to `/etc/systemd/system/dhanlaxmi-ro.service`.

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now dhanlaxmi-ro
sudo systemctl status dhanlaxmi-ro
curl -f http://127.0.0.1:3001/api/health
```

The supplied service binds Node to loopback and configures one trusted Nginx proxy. Do not expose port 3001 publicly. This proxy configuration assumes Nginx receives requests directly; re-evaluate trusted proxy handling if you add a CDN or another load balancer.

## 3. HTTPS

Install Nginx and Certbot using your distribution's supported packages. Create `/var/www/letsencrypt` for certificate challenges. Add the supplied `nginx-bootstrap.conf` as a dedicated Nginx site for these two domain names, without replacing unrelated sites. Enable that site using your existing Nginx layout.

```sh
sudo nginx -t
sudo systemctl reload nginx
sudo certbot certonly --webroot -w /var/www/letsencrypt -d dhanlaxmiro.services -d www.dhanlaxmiro.services -d api.dhanlaxmiro.services
```

All three domain names must resolve to this VPS before requesting the certificate. The certificate must include the api subdomain before enabling the supplied API server block. After issuance, replace only this site's bootstrap configuration with `nginx.conf`. Inspect the certificate paths, then run:

```sh
sudo nginx -t
sudo systemctl reload nginx
sudo certbot renew --dry-run
```

The finished config serves frontend pages directly from `/var/www/dhanlaxmi-ro/frontend/dist`, resolving direct URLs and refreshes with `try_files $uri $uri/index.html $uri/ =404`. It redirects www to the canonical HTTPS domain. The api subdomain forwards `/api/` and OPTIONS unchanged to Node, which supplies CORS headers. Ensure the host allows ports 80 and 443 while preserving existing SSH access. Use the distribution's certificate renewal timer.

After uploading the updated backend, restart it with `sudo systemctl restart dhanlaxmi-ro`. Verify `https://api.dhanlaxmiro.services/api/health` and an OPTIONS preflight to `/api/enquiries`; the latter must return 204 with `Access-Control-Allow-Origin: *`. For Apache frontend hosting, upload the complete dist directory including `.htaccess` and enable `mod_rewrite` and `AllowOverride` for that directory.

### aaPanel: live preflight returns 404 with no CORS header

Open Website → api.dhanlaxmiro.services → Config. Inside its HTTPS `server` block, paste the contents of `aapanel-api-location.conf`, replacing any existing `/api/` location. Keep existing SSL and other site configuration. Set its upstream port to the actual Node app port shown in aaPanel (the repository default is 3001). Save, test with `nginx -t` and reload Nginx. The supplied full VPS config includes this file from the repository deployment path; adjust the include path when installing elsewhere.

This block answers OPTIONS with 204 directly and adds exactly one set of CORS headers on success and error responses. It hides upstream CORS headers to prevent duplication and omits Origin on the server-to-server hop so an older Express origin allowlist cannot reject the public endpoint. Email sending still uses the existing Node/Nodemailer backend. If another Nginx layer adds CORS headers, remove that duplicate configuration.

Verify without sending email:

```sh
curl -i -X OPTIONS https://api.dhanlaxmiro.services/api/enquiries -H 'Origin: https://dhanlaxmiro.services' -H 'Access-Control-Request-Method: POST' -H 'Access-Control-Request-Headers: content-type'
```

Expect HTTP 204 and `Access-Control-Allow-Origin: *`. This workspace does not have a configured remote deployment session; local edits alone do not change aaPanel's running Nginx or Node processes.

## 4. Verify before accepting leads

From `frontend/`, run `npm run seo:live`. Confirm a missing page returns 404, not the homepage. Check the service form with an explicitly labelled test enquiry; successful delivery is required before advertising the website. Browser checks in this workspace use a fake mailer and do not send actual enquiries.

Submit `https://dhanlaxmiro.services/sitemap.xml` in the owner's verified Search Console property. Add the real Business Profile URL and accurate public opening hours when available. No Search Console or Business Profile account has been changed by this work.

For updates, build and verify the new frontend first, deploy its full output and restart `dhanlaxmi-ro` so the backend reloads the route manifest. Read application logs with `journalctl -u dhanlaxmi-ro`; SMTP passwords must never be logged.

## Lead acquisition priorities

The six service pages target distinct needs: purifier sales, servicing, repair, filter replacement, installation and AMC in Jaipur. They offer direct form, call and requirement-specific WhatsApp actions. Keep these pages aligned with the services actually available.

After launch, review Search Console queries and pages regularly. Compare those with actual phone/WhatsApp enquiries and emails, and ask customers how they found the business. Improve pages based on real questions. No analytics provider, advertising account, tracking cookie or paid campaign has been enabled by these changes.

Complete the verified Google Business Profile with consistent contact details, actual service coverage, public hours and genuine photos. Invite honest feedback from real customers and reply helpfully. Do not invent reviews, ratings, certifications, prices or locations; do not generate duplicate neighbourhood pages solely to target keywords.

References: [Google SEO guidance](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), [Google local ranking guidance](https://support.google.com/business/answer/7091).
