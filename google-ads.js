/* Lumee Booth — shared Google Ads base tag.
   Keep one AW destination installation; do not install the same one via GTM too. */
(function () {
  'use strict';

  var id = 'AW-17838534837';
  var url = new URL(window.location.href);

  // Don't load advertising code on private setup/restore URLs or a Stripe
  // return containing its session identifier. Paid conversions must be
  // implemented separately after authoritative purchase verification.
  if (/^#setup=/i.test(url.hash) ||
      /\/restore(?:\/|$)/i.test(url.pathname) ||
      url.searchParams.has('session_id') ||
      url.searchParams.has('restore_token') ||
      url.searchParams.has('token')) return;

  if (window.__lumeeAdsLoaded) return;
  window.__lumeeAdsLoaded = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  // Keep ad attribution parameters without passing arbitrary URL parameters.
  var pageLocation = new URL(url.origin + url.pathname);
  ['gclid', 'gbraid', 'wbraid', 'dclid', 'utm_source', 'utm_medium',
   'utm_campaign', 'utm_id'].forEach(function (key) {
    if (url.searchParams.has(key)) {
      pageLocation.searchParams.set(key, url.searchParams.get(key));
    }
  });
  window.gtag('config', id, { page_location: pageLocation.href });

  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.appendChild(script);
})();
