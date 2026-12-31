# SSLLC learning portal

Next.js App Router, React, MongoDB Node driver. Node 24 and a dedicated MongoDB database are recommended. The single administrator creates student accounts. There is no public signup.

## Setup

1. Run `npm ci` and copy `.env.example` to `.env.local`.
2. Set `MONGODB_URI` including the database name. Use a dedicated database user with read/write and index privileges. Protect production access with TLS and network restrictions.
3. Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 14 characters locally. Run `npm run bootstrap` against the intended database once, then remove both admin values. Repeating the command does not reset the account.
4. Run `npm run dev`, or `npm run build && npm start` for production. Expose the production application over HTTPS. The runtime needs only MONGODB_URI as a secret. On Vercel select the Next.js preset, Node 24 and add the secret via project settings. Never use NEXT_PUBLIC for credentials.

## First production sign-in on Vercel

Instead of running the CLI bootstrap, set MONGODB_URI, ADMIN_EMAIL and ADMIN_PASSWORD (14–128 characters) in Production and deploy. Allow the deployment network in Atlas. Sign in once using the configured credentials. The server creates the administrator only when the users collection is empty and the credentials match. Preview deployments cannot use this path. Remove ADMIN_PASSWORD and ADMIN_EMAIL from Vercel and redeploy after the first successful login. Changing these variables never resets an existing password.

## Workflow

- Create a student under Students. Deliver credentials privately and have the student change the password under Account. Sessions last 12 hours. A new sign-in replaces the previous session on the next server check.
- Create a course, open it, and add individual embeddable YouTube lectures, text assignments and multiple-choice exams in teaching order. Modules are labels. Each exam line uses `Question | choice A | choice B | choice C | choice D | B`. The last field is the correct letter. Exams allow retries until passed. Students self-report lecture completion.
- Grant access through an inclusive date in India Standard Time under Enrollments. Record offline payments in INR separately. Review written answers under Review. Once all items pass, issue a certificate in Enrollments. Anyone with its verification link sees the name, course and issue date. Issued certificates remain available after enrollment expires.
- Students can write private notes and send support requests. Overview shows global notices. Activity shows the last 100 recorded actions.

## Verification

Run `npm test` and `npm run build`. For the browser test use a **fresh disposable** database named ssllc_test, bootstrap it with the same .env.local, install Chromium with `npx playwright install chromium`, start the production server on port 3000, then run `node --env-file=.env.local tests/browser.mjs`. It creates test records. Set CHROMIUM_PATH to use a local binary. The test blocks outbound YouTube frames.

## Before real enrollment

Unlisted YouTube URLs can be shared and continue working outside SSLLC. The open lecture page rechecks access every 30 seconds in active tabs. This offers no DRM, screen capture protection or independent video revocation. No private playlist import or shared Google credentials. Review YouTube terms before charging for courses. Never sell access to embedded YouTube playback.

Use a staging environment with real lecture embeds and test device compatibility, recovery, backups, rate limiting at the edge, admin security and 500 concurrent sessions before launch. The current release loads lists in memory and needs pagination and load testing at scale. No automated emails, spreadsheet imports, video resume, timed exams, native apps or payment gateway.

### Preflight before deployment

Use `npm run check:env` from a trusted machine with the intended .env.local. This read-only check verifies the database name, connectivity, and active super admin without printing secrets. On first setup, bootstrap the admin and run the check again. This does not test connectivity from Vercel or grant database access. Only MONGODB_URI is required at runtime. YouTube iframe playback needs no API key. The sample lecture is a browser test fixture only and is never published automatically.

### Lecture previews

Course cards and lesson lists request thumbnail images through an authenticated route that validates active enrollment. Only the static YouTube thumbnail is fetched by SSLLC; the video stream is still served by YouTube. The lecture player uses the supported `rel=0` and `playsinline=1` parameters. YouTube's recommendation controls cannot be removed through its supported embed configuration; related recommendations may still appear from the same channel. The selected lecture's ID remains visible to the browser and the thumbnail endpoint cannot revoke videos on YouTube itself.
