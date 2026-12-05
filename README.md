# NFToken Studio

Apple-inspired Liquid Glass web app for GitHub Pages paired with a Cloudflare Worker + KV cloud vault.

## Files

- `index.html`, `styles.css`, `liquid-glass.js`, `app.js`: Static GitHub Pages web interface with analytical Liquid Glass optical refraction, spring motion, passcode gate, cloud vault ledger, and light/dark appearance.
- `worker.js`: Cloudflare Worker API + `COOKIES_KV` cloud storage.
- `nftoken generator.py`: Original desktop/CLI Python utility.

## Deployment Steps

### 1. Cloudflare Worker + KV
1. Sign in to Cloudflare Dashboard → **Storage & Databases** → **KV** → Create a namespace (e.g., `COOKIES_KV`).
2. Go to **Workers & Pages** → **Create** → **Create Worker** → deploy, then click **Edit code**, replace with the contents of `worker.js`, and **Deploy**.
3. Open your Worker's **Settings** → **Bindings** → **Add** → **KV Namespace**:
   - Variable name: `COOKIES_KV`
   - KV namespace: select the namespace you created.
4. Under **Settings** → **Variables and Secrets** → **Add** → choose **Secret**:
   - Variable name: `PIN`
   - Value: your private 6-digit passcode (stored encrypted on Cloudflare; never committed to Git).
5. *(Recommended for 24/7 Auto-Check & Clean)* Under **Settings** → **Trigger Events** → **Cron Triggers** → **Add Cron Trigger**, enter `0 */2 * * *` (every 2 hours) or `0 * * * *` (every hour). Cloudflare will automatically check stored profiles in parallel, remove dead or unsubscribed accounts, and sort/normalize labels in the background.
6. Copy your Worker URL (for example `https://nftoken-worker.yourname.workers.dev`).

### 2. GitHub Pages
1. Upload `index.html`, `styles.css`, `liquid-glass.js`, and `app.js` to your GitHub repository.
2. Open repository **Settings** → **Pages** → Source: **Deploy from a branch** → select `main` / `/ (root)` → **Save**.
3. Open your GitHub Pages URL, configure your Cloudflare Worker URL if needed, and unlock using your private `PIN` secret.
   *(Tip: You can also append `?worker=https://your-worker.workers.dev` once to auto-save the Worker URL on a new device.)*
