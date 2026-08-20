# CoralAI Research — Website

Marketing and research site for CoralAI Research, with a built-in admin dashboard that
edits site content live. Content (team, products, featured work, timeline) is stored in
Firestore and read in real time, so an edit in the admin dashboard appears on every open
browser immediately. Images upload to Firebase Storage.

Built with **Vite + React 18** and **Firebase** (Firestore, Auth, Storage).

---

## 1. Prerequisites

- **Node.js 18+** and npm (developed on Node 26 / npm 11)
- A **Firebase project** — free Spark plan is enough to start

## 2. Clone and install

```bash
git clone https://github.com/whoburhan/coralai-website.git
cd coralai-website
npm install
```

## 3. Create your Firebase project

The credentials are **not** committed to this repo. Create your own project:

1. Go to the [Firebase Console](https://console.firebase.google.com/) → **Add project**.
2. In the project, enable the three services this site uses:
   - **Build → Firestore Database** → *Create database* (start in production mode; rules are set in step 5)
   - **Build → Authentication** → *Get started* → enable the **Email/Password** provider
   - **Build → Storage** → *Get started*
3. Register a web app: **Project settings (⚙) → Your apps → Web (`</>`)**. Give it a nickname
   and register it. Firebase shows you a `firebaseConfig` object — keep that screen open.

## 4. Wire up your credentials

Copy the example env file and paste in the values from the `firebaseConfig` object:

```bash
cp .env.example .env
```

Then fill in `.env`:

```
VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=617...
VITE_FIREBASE_APP_ID=1:617...:web:...
```

`.env` is gitignored — never commit it. All six variables are required; the app logs an
error naming any that are missing.

> **Note on the API key:** a Firebase *web* API key is a public project identifier, not a
> secret — it ships inside any built bundle and is safe to expose. What actually protects
> your data are the security rules in step 5. It is kept in `.env` here so that anyone
> cloning this repo points at their own project rather than at CoralAI's.

## 5. Set the security rules

This matters — without it your database is open to the world.

**Firestore** → Rules tab → paste and publish:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /site_data/{doc} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

**Storage** → Rules tab → paste and publish:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /images/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

Net effect: **anyone can read the site; only a signed-in admin can change it.**

## 6. Create your admin user

**Authentication → Users → Add user.** Enter an email and password — that is the login for
the admin dashboard. There is no public sign-up, so add users only from this console.

## 7. Run it

```bash
npm run dev      # dev server, usually http://localhost:5173
npm run build    # production build into dist/
npm run preview  # serve the built dist/ locally
```

---

## Using the admin dashboard

The admin dashboard is a separate route in the same app. Reach it by putting `admin`
anywhere in the URL path, query, or hash:

```
http://localhost:5173/?admin
```

Sign in with the Firebase email/password user from step 6.

**On a brand-new project the Firestore collection is empty.** Once signed in, use the
**"Publish All Defaults to Cloud"** button in the dashboard — it writes the bundled default
team, products, featured, and timeline content into Firestore. After that, every visitor
reads that content, and any edit you make saves instantly and propagates to all open
browsers.

## Data layout

Everything lives in one Firestore collection, `site_data`, with one document per content
type (`team`, `products`, `featured`, `timeline`). Each document holds an `items` array and
an `updatedAt` timestamp. Uploaded images go to Firebase Storage under
`images/<section>/<id>_<field>_<timestamp>`, and the resulting download URL is stored in
Firestore. See [`src/db.js`](src/db.js) for the read/write helpers.

## Deploying

The repo includes [`netlify.toml`](netlify.toml), configured for Netlify with an SPA
fallback redirect, asset caching, and security headers:

- Build command: `npm run build`
- Publish directory: `dist`

Set the six `VITE_FIREBASE_*` variables in **Site settings → Environment variables** before
your first deploy — the build reads them at compile time, so a deploy without them produces
a bundle with no Firebase config.

Any static host works the same way: build with the env vars set, then serve `dist/`.

Finally, add your production domain under **Firebase Console → Authentication → Settings →
Authorized domains**, or admin sign-in will be rejected there.

## Project structure

```
index.html          entry HTML
netlify.toml        Netlify build, redirect, and header config
vite.config.js      Vite + React plugin
public/             static assets copied verbatim (logos, og-image, robots.txt, sitemap.xml)
src/
  main.jsx          React entry point
  App.jsx           public site + admin dashboard, split by the `admin` route check
  firebase.js       Firebase init, reads VITE_FIREBASE_* from the environment
  db.js             Firestore read/write and Storage upload helpers
  index.css         global styles
```

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| Console: `Missing Firebase config: ...` | `.env` missing or incomplete — recheck step 4, then restart the dev server (Vite only reads `.env` at startup) |
| Site loads but shows no content | Firestore is empty — sign in to the admin dashboard and click *Publish All Defaults to Cloud* |
| `auth/invalid-credential` on login | The user does not exist in **your** Firebase project — create it in Authentication → Users |
| `Missing or insufficient permissions` | Security rules from step 5 not published, or you are not signed in |
| Login fails only on the deployed site | Production domain not in Authentication → Settings → Authorized domains |
| Deployed site has no Firebase config | Env vars not set on the host before the build ran |
