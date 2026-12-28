# Lumee Booth DIY — Google Ads direct-tag patch

Target: https://diy.lumeebooth.com
Ads destination: AW-17838534837

This ZIP contains only replacement/new files. Extract it and merge the files
into the root of the existing Custom-booth project (keeping all other project
files). It is not a complete deployable repository by itself.

## What changed
- index.html: one shared Ads loader; removes the old GTM-M7MK57ZW snippet in
  this direct-tag variant. Restores the ordered, existing classic scripts
  that the missing main.js entry was meant to load.
- privacy.html, terms.html, refunds.html, 404.html, safari.html: load the
  same Ads loader. Privacy text now discloses Ads measurement and cookies.
- google-ads.js: new common Google tag loader for the requested AW ID.
  Guards against duplicate initialization, preserves supported attribution
  parameters, and skips private Setup Pass and checkout-session/restore URLs.
- sw.js: cache version bumped and shared loader cached.
- app.js: makes service worker registration root-relative.
- landing.js, marketing.js: update outdated tag-ID comments only;
  their existing dataLayer events are unchanged.
- tests: adds tag checks and adjusts script-order check for root-relative URLs.

## Important before deploying
This is the direct AW-tag variant. Review the existing GTM-M7MK57ZW
container in Google Tag Manager. If it contains other destinations or custom
tags that must continue running, do not discard those configurations.
Instead, keep GTM as the tag delivery mechanism and configure the correct
AW destination in it, or migrate its required tags appropriately. Do not
install both base tags for the same destination.

Review the website privacy policy and configure appropriate consent controls
before using advertising measurement where consent is required. No consent
management platform or extra remarketing feature is installed by this patch.
Other existing legal text, pricing and product behavior were not audited
or rewritten.

## After deploying
1. Deploy Vercel and open a fresh browser session.
2. In https://tagassistant.google.com/ test /, /business, /photobooth,
   /privacy.html, /terms.html, /refunds.html, /safari.html and the 404 document.
3. Confirm that AW-17838534837 is detected on normal public URLs only once.
   Private setup/restore and Stripe session-ID URLs intentionally skip loading.
4. Test campaign conversion actions separately. The base tag does not itself
   record a purchase. Existing begin_checkout and demo events are not sales.
   Configure the purchase action's actual Google Ads conversion label and fire
   it only after server-verified payment, using actual value, currency and a
   stable transaction ID. Never treat checkout=success as proof of payment.
5. Review cross-domain attribution if users arrive from lumeebooth.com or
   pay on Stripe. Do not assume WordPress Site Kit covers this separate app.

## Validation
New tag tests: 4/4 pass. Before patch: 98/107 project tests passed (9 failures).
After patch: 103/111 pass (8 pre-existing failures in routing/demo/pricing/
service-worker/entitlement assertions). Browser runtime and live Google Ads
verification could not be run in the current environment. No live site has
been changed.
