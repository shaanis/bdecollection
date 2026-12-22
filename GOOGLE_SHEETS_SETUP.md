# ECHONIX Collection Control — Google Sheets Two-Way Sync Setup (V7)

This update connects **ECHONIX BDE & BDM Collection Control** to a Google Sheet with **full two-way sync** across two tabs:
- **`Projects`** — all 244+ projects (cost, received, balance, status, BDE, BDM, month, year, etc.)
- **`Payments`** — all daily collection transactions

When connected:
- **Site → Google Sheet:** Adding, updating, changing status, deleting a project, or recording/deleting a daily collection updates the Google Sheet (and Google Sheets mobile app) immediately.
- **Google Sheet → Site:** Adding, editing, or deleting rows directly inside Google Sheets (browser or mobile app) reflects on the site automatically every **10 seconds**, whenever you return to the tab, or when you click **Sync Now**.

---

## Step 1: Create a Google Sheet
1. Go to [Google Sheets](https://sheets.google.com) and create a new spreadsheet.
2. Name it e.g. `ECHONIX Collection Control`.

## Step 2: Paste `Code.gs`
1. In the Google Sheet, click **Extensions → Apps Script**.
2. Delete any default code in `Code.gs`.
3. Copy the entire contents of `google-apps-script/Code.gs` from this folder and paste it in.
4. Press **Ctrl+S** (Save).
5. In the top dropdown, choose **`setupSheets`** and click **Run** once.
   - Approve permissions: **Review permissions → select your account → Advanced → Go to ... → Allow**.
   - This creates and formats both **`Projects`** and **`Payments`** tabs.

## Step 3: Deploy as Web App
1. Click **Deploy → New deployment**.
2. Click the gear icon next to "Select type" → select **Web app**.
3. Configure:
   - **Description**: `ECHONIX Collection Sync`
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
4. Click **Deploy**.
5. Copy the **Web app URL** (looks like `https://script.google.com/macros/s/AKfy.../exec`).

## Step 4: Connect Website & Upload Existing 244 Projects
1. Open the website (`index.html` or your deployed URL).
2. In the **Google Sheet Two-Way Sync** bar at the top, paste the Web app URL and click **Save & Connect**.
3. On your first connection (when the Google Sheet is empty), click **Push Local Data → Sheet**.
   - All **244 existing projects** (and any local payments) upload in a single fast request!
4. *(Optional — permanent default for all BDE/BDM devices)*: Open `index.html`, find:
   ```js
   const DEFAULT_SCRIPT_URL = "";
   ```
   and paste your Web app URL inside the quotes before deploying to Cloudflare Pages / Netlify / GitHub Pages.

---

## Tips for Editing in Google Sheets (Web or Mobile App)
- Edit projects in the **`Projects`** tab and payments in the **`Payments`** tab.
- **Leave `id` and `updatedAt` blank** when adding a new row directly in Sheets — they are auto-generated automatically!
- Keep Row 1 headers intact.
- Dates in `Payments` work best as `YYYY-MM-DD` (`DD-MM-YYYY` is also automatically handled).
- If you edit `received` or `balance` directly in the `Projects` tab, the site displays those exact updated numbers on the next sync.
- If you set `const API_KEY = 'your-secret';` in `Code.gs` and redeploy a **New version**, enter the same key in the website's **API Key (optional)** box.
