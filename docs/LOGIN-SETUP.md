# Login setup: one-tap Google and the 6-digit email code

The Gold Ledger (`/ledger`) signs people in through Supabase Auth. The email sign-in link works today, and once someone is in, that browser stays signed in. Two quicker ways in are built and switched off, because each needs steps only the owner can do in a dashboard:

| Way in | Vercel env var | What it needs first |
|---|---|---|
| Google, one tap | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | A Google client ID, saved in Supabase too (Part A) |
| 6-digit code from the email | `NEXT_PUBLIC_EMAIL_CODE=1` | Custom SMTP in Supabase, and the code added to two email templates (Part B) |

Google is the smoothest of the two: someone already signed in to Google gets a small "Continue as..." prompt on the page and one tap opens the ledger. They never leave offrampgold.com.

Do the dashboard steps first and set the flag last. A flag set early shows a button that fails.

Facts used below:

- Supabase project ref: `cbqqtyenksrbhtzfxika`
- Site: `https://offrampgold.com`. The sign-in page is `/ledger`.

Menu names are as of December 2026. Google and Supabase rename menus now and then; the words to look for are in bold.

---

## Part A. Google, one tap (about 15 minutes)

### A1. Create the Google project

1. Go to `https://console.cloud.google.com` and sign in as `michael@offrampgold.com` (the Offramp Workspace account, so Offramp owns the project).
2. Click the project picker in the top bar, then **New project**.
3. Project name: `Offramp`. Click **Create**, then select the new project in the picker.

### A2. Set up the consent screen (what people see when Google asks "Sign in to Offramp?")

1. In the left menu open **APIs & Services**, then **OAuth consent screen**. Google may show this as **Google Auth Platform**. Click **Get started**.
2. **App name:** `Offramp`. **User support email:** `hello@offrampgold.com`. Click **Next**.
3. **Audience:** choose **External**. Click **Next**.
4. **Contact information:** `michael@offrampgold.com`. Click **Next**, agree to the policy, click **Create**.
5. Open **Branding**. Under **Authorized domains** add `offrampgold.com`. Set **Application home page** to `https://offrampgold.com`, **Privacy policy** to `https://offrampgold.com/privacy` and **Terms of service** to `https://offrampgold.com/terms`. Click **Save**.
6. Open **Data access**, click **Add or remove scopes**, and tick only these three: `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`. Click **Update**, then **Save**. These are basic scopes and need no Google review.
7. Open **Audience** and click **Publish app**, then **Confirm**. Until it is published, only test users you list can sign in.

### A3. Create the OAuth client

1. Open **Clients** (older menus: **Credentials**, then **Create credentials**, then **OAuth client ID**). Click **Create client**.
2. **Application type:** **Web application**. **Name:** `Offramp website`.
3. **Authorized JavaScript origins:** click **Add URI** and enter `https://offrampgold.com`. Add `https://www.offrampgold.com` as well. For local testing, add both `http://localhost` and `http://localhost:3000`.
4. **Authorized redirect URIs:** leave empty. The page gets Google's answer directly, so nothing is redirected.
5. Click **Create** and copy the **Client ID**. It ends in `.apps.googleusercontent.com`. It isn't a secret: it shows in the page. The client secret isn't used on the site.

### A4. Turn on Google in Supabase

1. Go to `https://supabase.com/dashboard/project/cbqqtyenksrbhtzfxika`.
2. Left menu: **Authentication**, then **Sign In / Providers** (older menus: **Providers**).
3. Click **Google**. Turn on **Enable Sign in with Google**.
4. Paste the client ID into **Client IDs**. If Supabase won't save without a **Client Secret**, paste the one Google showed you, there and nowhere else. Leave "Skip nonce checks" off.
5. Click **Save**.

### A5. Check where Supabase may send people back

1. Still under **Authentication**, open **URL Configuration**.
2. **Site URL** should be `https://offrampgold.com`.
3. Under **Redirect URLs**, make sure `https://offrampgold.com/**` is listed. Add it if it isn't. The sign-in link returns to `/ledger?session=...`, so the entry needs the `**` wildcard. For local testing, add `http://localhost:3000/**`.
4. Click **Save**.

### A6. Show the button

1. Go to Vercel, project `offramp-site`, then **Settings**, then **Environment Variables**.
2. Add `NEXT_PUBLIC_GOOGLE_CLIENT_ID` with the client ID as its value, for **Production**. Click **Save**.
3. **Deployments**, the newest one, the **...** menu, then **Redeploy**. The value is read when the site is built, so the button appears only after a new build.

### A7. Test it

1. Open `https://offrampgold.com/ledger` in a browser where you're signed in to Google. A small Google prompt appears, and **Continue with Google** sits above the email field.
2. Tap it. The ledger opens on the same page.
3. "Google sign-in didn't go through" means the client ID in Supabase (A4) doesn't match the one in Vercel (A6). No button at all means the site's address is missing from A3 step 3, or the site hasn't been redeployed.

To switch it off again: delete the Vercel variable and redeploy.

---

## Part B. The 6-digit code (about 30 minutes, after Resend exists)

Today the sign-in email holds a link only. A link breaks when a mail scanner opens it first, or when the email is read on a different device. A code typed into the page fixes both. Supabase will not let the email templates be edited while the project uses its built-in mailer, and that mailer is limited to a few emails an hour, so custom SMTP comes first.

### B1. Send Supabase's emails through Resend

1. In Resend (`https://resend.com`): **Domains**, then **Add domain**, enter `offrampgold.com`, add the DNS records it lists at Namecheap, and wait for **Verified**.
2. **API Keys**, then **Create API key**. Name `supabase-auth`, permission **Sending access**. Copy the key.
3. In Supabase: **Authentication**, then **Emails**, then the **SMTP Settings** tab. Turn on **Enable custom SMTP**.
4. Fill in: **Sender email** `hello@offrampgold.com`, **Sender name** `Offramp`, **Host** `smtp.resend.com`, **Port** `465`, **Username** `resend`, **Password** the API key from step 2. Click **Save**.
5. **Authentication**, then **Rate Limits**: raise **Rate limit for sending emails** from the default to about `30` an hour. Click **Save**.

### B2. Put the code in the two templates

A returning person gets the "Magic Link" email. A first-time person gets the "Confirm signup" email. Both need the code.

1. **Authentication**, then **Emails**, then the **Templates** tab. Click **Magic Link**.
2. **Subject:** `Your Offramp sign-in code`
3. Replace the body with:

   ```html
   <h2>Sign in to your Gold Ledger</h2>
   <p>Your code: <strong>{{ .Token }}</strong></p>
   <p>Type it on the page you came from. Or open your ledger with this link:
      <a href="{{ .ConfirmationURL }}">Sign in to Offramp</a></p>
   <p>The code and the link each work once and expire in an hour.
      If you didn't ask for this, you can ignore it.</p>
   <p>Offramp, 500 W 2nd St Ste 1900, Austin, TX 78701</p>
   ```

4. Click **Save**.
5. Click **Confirm signup**, use the same subject and body, and click **Save**.

`{{ .Token }}` is the code. `{{ .ConfirmationURL }}` is the link. Keep both so either one works.

### B3. Check the code length

1. **Authentication**, then **Sign In / Providers**, then **Email**.
2. **Email OTP Length** must be `6`: the page accepts exactly six digits. **Email OTP Expiration** can stay at `3600` seconds.
3. Click **Save**.

### B4. Show the code box

1. Vercel, project `offramp-site`, **Settings**, **Environment Variables**: add `NEXT_PUBLIC_EMAIL_CODE` with value `1`. Click **Save**.
2. Redeploy, as in A6 step 3.

### B5. Test it

1. Open `https://offrampgold.com/ledger` in a private window. The button now reads **Email me a link and a code**.
2. Enter an address you can read. The email should arrive from Offramp with a six-digit code.
3. Type the code and click **Open my ledger**. Then sign out and try the link from a fresh email, to confirm both ways work.
4. A code that "didn't match" on the first try usually means B2 was saved on only one of the two templates.

---

## Why passkeys aren't here yet

Passkeys (Face ID or a fingerprint) would be smoother still, but Supabase's support was marked experimental when this was written in December 2026. Google and an email link need nothing from the visitor to set up. Look again when Supabase calls passkeys stable.

## Why there is no Facebook or Instagram sign-in

- Instagram has no sign-in for websites. Its login exists to give apps access to business and creator accounts, and the consumer version was shut down in December 2024.
- Facebook Login needs Meta's app review, business verification and a data-deletion callback, and it does not always hand over an email address. The ledger attaches saved pieces by verified email, so a sign-in without one is a dead end.
- Google and an email code already cover nearly everyone. Every extra provider is one more dashboard to keep working, and one more way for the same person to end up with two ledgers.

---

## What the code does with these flags

- `src/app/ledger/SignIn.tsx` reads both flags when the site is built.
- Google: `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } })`.
- Code: `supabase.auth.signInWithOtp(...)` sends the email, then `supabase.auth.verifyOtp({ email, token, type: "email" })` checks the six digits.
- All three ways end in the same place: a Supabase session, then `/api/ledger/claim` attaches only the save the person came from.

Not tested yet, because each needs a real inbox or the dashboards above: a Google sign-in round trip, a code arriving by email, and a click on a real sign-in link.
