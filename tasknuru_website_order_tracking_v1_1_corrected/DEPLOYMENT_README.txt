TASKNURU WEBSITE ORDER TRACKING V1.1
====================================

PACKAGE LAYOUT
--------------
public/                 Public website files only
  index.html             TaskNuru homepage with Track order link
  track-order.html       Customer order lookup page
  favicon.ico
  tasknuru-favicon.png
  robots.txt
  sitemap.xml
netlify/functions/      Server-side functions (outside public/)
netlify/database/       Database migration (outside public/)
netlify.toml            Netlify build configuration
package.json            Netlify Database dependency
tasknuru_sync_to_website.py
                         Read-only local order sync utility

IMPORTANT
---------
This package is not live until the correct GitHub repository is updated,
Netlify is configured, a successful deployment is completed, and tracking
is tested. Do not treat the tracking feature as operational before testing.

The public website directory is "public". The Netlify Functions directory
and database migrations remain outside it, so their source files are not
published as ordinary website files.

DEPLOYMENT CONFIGURATION
------------------------
Repository: tasknuruservices-stack/tasknuru-website
Branch: main
Base directory: leave blank
Build command: npm install --no-audit --no-fund (set in netlify.toml)
Publish directory: public
Functions directory: netlify/functions

Keep these two Netlify environment variables configured as secret values:
1. TASKNURU_SYNC_TOKEN
2. TASKNURU_PHONE_PEPPER

Use two different random values, each at least 32 characters. Do not put
them in GitHub, this README, or the local sync script. Do not share them
in chat. If either secret has been exposed, rotate it before using the
integration.

DATABASE
--------
The project includes @netlify/database and a SQL migration under
netlify/database/migrations/. Netlify documents automatic database
provisioning when the dependency is installed and automatic migration
application at deployment. Database usage consumes plan credits; check
Netlify's current usage and database availability before publishing.

LOCAL ORDER SYNC
----------------
The sync script reads tasknuru_orders.json and (optionally)
tasknuru_order_history.json from the same folder as the script. It sends
only the selected tracking fields to:
https://tasknuru.com/.netlify/functions/sync-orders

It does not edit local JSON files. Run it only after the Netlify function
has deployed successfully and the domain is pointing to this Netlify site.
Enter TASKNURU_SYNC_TOKEN when prompted. Never upload the private JSON
files or the full Pydroid project folder to GitHub.

PRIVACY DESIGN
--------------
The database stores order reference, a keyed hash of the phone number,
service, order status, payment status, created date, and status history.
It does not intentionally store customer names, raw phone numbers,
descriptions, wallet balances, payment references, admin credentials,
or free-text fulfilment notes.

LIMITATIONS
-----------
This is an initial order-tracking feature, not a full customer account
system. It does not process payments or fulfil airtime, data, or bills.
Use a non-sensitive test order first. Confirm correct phone-number matching,
status display, and failure handling before announcing the feature.

ROLLBACK
--------
Do not delete the old Netlify deployment. If the new deployment fails,
use Netlify's deploy history to restore the previous known-good production
deploy. Do not remove or rename the existing tasknuru.com domain.
