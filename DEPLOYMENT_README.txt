TASKNURU WEBSITE ORDER TRACKING V1.0
===================================

IMPORTANT
This package adds customer order tracking only. It does not process payments or fulfil services. It is not live until deployed, configured and tested.

PACKAGE LAYOUT
- index.html and existing static assets: website root
- track-order.html: customer tracking page
- netlify/functions/track-order.mjs: private phone-verified lookup
- netlify/functions/sync-orders.mjs: protected order sync endpoint
- netlify/database/migrations/20261209200000_create_tasknuru_tracking.sql: database schema
- tasknuru_sync_to_website.py: read-only local order sync helper

LAPTOP UPLOAD
Upload/extract the CONTENTS of this ZIP into the root of the tasknuru-website GitHub repository. Preserve the folders exactly. In particular, do not move the two .mjs files or the SQL migration out of their netlify subfolders. Do not upload tasknuru_orders.json, tasknuru_order_history.json, wallet files, backups, credentials, or the full local TaskNuru project.

NETLIFY CONFIGURATION
1. Ensure the existing Netlify site is linked to this GitHub repository and production branch.
2. Confirm Netlify Database is enabled for the site. The migration under netlify/database/migrations is applied by Netlify during deploy.
3. In Netlify site environment variables, add TASKNURU_PHONE_PEPPER and TASKNURU_SYNC_TOKEN. Generate two different long random secrets. Do not put either secret in GitHub or send it in chat.
4. Deploy. Review the deploy log and database migration result before testing.
5. If tasknuru.com is not the custom domain attached to this Netlify site, set TASKNURU_SYNC_URL on the local computer to the correct Netlify site's function URL.

SYNCING ORDERS
Place tasknuru_sync_to_website.py beside the local tasknuru_orders.json and tasknuru_order_history.json files. Set TASKNURU_SYNC_TOKEN in the computer's environment and, if needed, TASKNURU_SYNC_URL. Run the Python script. It reads local JSON and sends only order reference, phone (over HTTPS to be hashed server-side), service, status, payment status, date and status history. It does not modify local files.

The sync script supports common field names, but the exact local JSON schema must be checked before the first real sync. Run against a small test dataset first. Do not upload customer JSON files to GitHub.

PRIVACY / SECURITY
- Public database stores only a keyed hash of the customer's phone number, not the raw phone number.
- Do not add customer names, free-text descriptions, wallet balances, payment references, admin credentials or passwords to the tracking database.
- Never store bank PINs, card CVVs or one-time passwords.
- Keep the sync token and phone pepper private. Rotate them if exposed.
- Use HTTPS only. Limit access to Netlify and GitHub accounts with strong authentication.

TESTING CHECKLIST
- Confirm the deploy succeeds and migration is applied.
- Sync one test order.
- Confirm correct reference + phone returns only that order.
- Confirm wrong phone and unknown reference return no order details.
- Confirm no private customer JSON files exist in GitHub.
- Confirm duplicate sync does not create duplicate status events.

No customer order data has been included in this ZIP.
