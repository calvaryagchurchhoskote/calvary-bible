# Calvary Bible — Believer Registration: Deploy Guide

For Ganga. One-time setup, about 10 minutes. Registration data will be saved
in **your own Google Sheet** in your Google account. Free.

What this gives:
- **Register** form in the Calvary Bible app: Name, Mobile/WhatsApp, Email
  (with **email OTP verification**), Address, Age, Baptism (Yes/No + date),
  Family members (number + names), Prayer request.
- **Admin panel** at `admin.html` (link in app footer): password login,
  see/search all believers, call / WhatsApp / email tap buttons, CSV download.

---

## Step 1 — Create the Google Sheet
1. Sign in to Google with your account (rgangadhar833@gmail.com).
2. Go to <https://sheets.new> — a new spreadsheet opens.
3. Rename it (top-left) to: **Calvary Bible Believers**

## Step 2 — Add the backend code
1. In that Sheet, click **Extensions → Apps Script**.
2. Delete any code already in the editor.
3. Open `backend/Code.gs` (Billu will give you this file / it is in the
   GitHub repo under `backend/`), copy **all** of it, paste into the editor.
4. Click the 💾 Save icon. Name the project **Calvary Bible Registration** if asked.

## Step 3 — Set your admin password (you only)
1. In the code, find `setAdminPassword()` near the top.
2. Replace `'CHANGE_ME_STRONG_PASSWORD'` with your own strong password
   (8+ characters — do not share it with anyone, not even in chat).
3. At the top of the editor, select function **setAdminPassword** and click
   **▶ Run**.
4. Google will ask permission — choose your account, click
   **Advanced → Go to Calvary Bible Registration (unsafe) → Allow**.
   (This warning is normal for your own script.)
5. After it runs successfully, **delete your password text from the code**
   and put back `'CHANGE_ME_STRONG_PASSWORD'`, then Save.
   Only a scrambled hash of the password is stored — the real password is
   nowhere in the code or the app.

## Step 4 — Deploy as Web app
1. Click **Deploy → New deployment**.
2. Click the ⚙ gear → choose **Web app**.
3. Set:
   - Description: `Calvary Bible registration`
   - **Execute as: Me**
   - **Who has access: Anyone**
4. Click **Deploy**, allow permission if asked again.
5. Copy the **Web app URL** — it looks like
   `https://script.google.com/macros/s/AKfyc.../exec`

## Step 5 — Give the URL to Billu
Send that `/exec` URL to Billu. Billu will paste it into `REGISTER_API_URL`
in `app.js` **and** `admin.js`, publish to GitHub Pages, and test:
- Register with a test email → OTP arrives by email → verify → submit.
- Open admin panel → login with your password → believer shows in list.
- Check the row appears in your **Believers** sheet tab.

> Important: every time you change `Code.gs` later, use
> **Deploy → Manage deployments → ✏ Edit → Version: New version → Deploy**,
> otherwise the old code keeps running. The URL stays the same.

---

## How it works / safety notes
- **OTP:** 6-digit code emailed from your Google account, valid 10 minutes,
  max 5 wrong tries, resend only after 60 seconds. Only a scrambled hash of
  the OTP is stored in the `OTPs` tab. After verification, a signed token
  (30 minutes) is required to submit — nobody can register a fake email.
- **Duplicates:** same email or same mobile cannot register twice; the app
  shows "already registered".
- **Data privacy:** names, mobiles, emails, addresses and prayer requests
  stay in **your** Google Sheet. Do not share that Sheet with "anyone with
  the link". Share it only with trusted church admins, if needed.
- **Admin password:** keep it strong and private. Anyone with it can see all
  believer details in the admin panel. To change it, repeat Step 3.
- **Email quota:** Gmail/Apps Script free accounts can send about
  100 emails/day. That means roughly 100 OTP emails per day — enough for
  normal church registration. If OTPs stop arriving, check spam first, then
  quota.
- The admin page is not linked prominently (small "Admin" link in footer)
  and asks search engines not to index it, but the password is the real lock.
- Believers' details are personal data: use them only for church follow-up
  and prayer, as the form promises.
