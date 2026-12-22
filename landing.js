
/* ==========================================================
   LUMEE BOOTH — LANDING.JS
   Interactive Landing Experience + Google Ads / GTM Tracking

   GTM Container: GTM-M7MK57ZW
   Google Ads: AW-17838534837

   Preserves existing MyBishBash application compatibility.
   No personal information is sent to advertising platforms.
========================================================== */

(function(global){
"use strict";

var ENTRANCE_KEY = "mybishbashPhotoboothEntranceSeenV1";
var EVENT = global.MyBishBashEvent || null;
var DEFAULT_THEME_ID = "pop";
var currentThemeId = DEFAULT_THEME_ID;

var initialized = false;
var demoStarted = false;
var pricingViewed = false;

/* ==========================================================
   GOOGLE TAG MANAGER / GOOGLE ADS
========================================================== */

global.dataLayer = global.dataLayer || [];

var PLAN_VALUES = {
  ONE_EVENT: 44,
  PERSONAL_6_MONTH: 122,
  PERSONAL_12_MONTH: 222,
  FOUNDING_LIFETIME: 377
};

function track(eventName, parameters){

  try {

    var payload = {
      event: eventName,
      platform: "lumee_booth",
      product: "diy_photobooth",
      page_path: global.location.pathname,
      currency: "USD"
    };

    if(parameters){
      Object.keys(parameters).forEach(function(key){
        payload[key] = parameters[key];
      });
    }

    global.dataLayer.push(payload);

  } catch(error){
    // Tracking must never interrupt photobooth functionality.
  }

}

function pageType(){

  if(/(?:^|\/)business\/?$/.test(global.location.pathname)){
    return "business";
  }

  if(/(?:^|\/)photobooth\/?$/.test(global.location.pathname)){
    return "photobooth";
  }

  return "personal";

}

/* ==========================================================
   UTILITIES
========================================================== */

function byId(id){
  return document.getElementById(id);
}

function text(value,max){
  return String(value || "").trim().slice(0,max || 100);
}

function title(value){
  return text(value,64) || "Your Event";
}

function metaLine(location,date){
  return [
    text(location,48),
    text(date,32)
  ].filter(Boolean).join(" · ");
}

/* ==========================================================
   THEME ENGINE
========================================================== */

function themeFor(value){

  if(EVENT && typeof EVENT.resolveTheme === "function"){
    return EVENT.resolveTheme(value);
  }

  var registry = EVENT && EVENT.THEMES || {};

  return registry[value] ||
         registry[DEFAULT_THEME_ID] ||
         null;

}

function themeInk(background){

  return EVENT &&
    typeof EVENT.safeForeground === "function"
      ? EVENT.safeForeground(background)
      : "";

}

/* ==========================================================
   EVENT CONFIGURATION
========================================================== */

function demoConfig(){

  var theme = themeFor(currentThemeId);

  return {

    eventType:
      text(
        byId("landingEventType") &&
        byId("landingEventType").value,
        24
      ) || "party",

    eventTitle:
      title(
        byId("landingEventName") &&
        byId("landingEventName").value
      ),

    location:
      text(
        byId("landingEventLocation") &&
        byId("landingEventLocation").value,
        48
      ),

    date:
      text(
        byId("landingEventDate") &&
        byId("landingEventDate").value,
        32
      ),

    datePrecision: "exact",

    eventLine:
      text(
        byId("landingEventLine") &&
        byId("landingEventLine").value,
        72
      ),

    themeId: theme && theme.id || DEFAULT_THEME_ID,
    themeName: theme && theme.name || "",
    themeTagline: theme && theme.tagline || "",
    themePrimary: theme && theme.primary || "",
    themeSecondary: theme && theme.secondary || "",
    themeHighlight: theme && theme.highlight || "",
    themeBackground: theme && theme.background || "",
    themeForeground: theme && theme.foreground || "",
    themeButton: theme && theme.button || "",
    themeButtonInk: theme && theme.buttonInk || "",
    themeBorder: theme && theme.border || "",
    themeDecoration: theme && theme.decoration || "",
    themeTypography: theme && theme.typography || "",
    themeStripFrame: theme && theme.stripFrame || "",
    themeStripFilter: theme && theme.stripFilter || "",
    themeMagazineTemplate:
      theme && theme.magazineTemplate || "",

    stripFrame:
      theme && theme.stripFrame || "white",

    stripFilter:
      theme && theme.stripFilter || "original",

    magazineTemplate:
      theme && theme.magazineTemplate || "keepsake"

  };

}

/* ==========================================================
   APPLY EVENT THEME
========================================================== */

function applyTheme(node,value){

  var theme = themeFor(value);

  if(!node || !theme) return;

  node.setAttribute("data-theme",theme.id);
  node.setAttribute("data-decoration",theme.decoration);
  node.setAttribute("data-typography",theme.typography);

  node.style.setProperty("--event-primary",theme.primary);
  node.style.setProperty("--event-secondary",theme.secondary);
  node.style.setProperty("--event-highlight",theme.highlight);
  node.style.setProperty("--event-shape",theme.highlight);
  node.style.setProperty("--event-surface",theme.background);

  node.style.setProperty(
    "--event-ink",
    theme.foreground || themeInk(theme.background)
  );

  node.style.setProperty("--event-accent",theme.primary);

  node.style.setProperty(
    "--event-accent-ink",
    themeInk(theme.primary)
  );

  node.style.setProperty("--event-button",theme.button);

  node.style.setProperty(
    "--event-button-ink",
    theme.buttonInk || themeInk(theme.button)
  );

  node.style.setProperty("--event-border",theme.border);

}

/* ==========================================================
   HYDRATE THEME CARDS
========================================================== */

function hydrateThemeCards(){

  document.querySelectorAll(
    ".theme-card[data-theme]"
  ).forEach(function(card){

    var theme = themeFor(
      card.getAttribute("data-theme")
    );

    if(!theme) return;

    card.setAttribute("data-decoration",theme.decoration);
    card.setAttribute("data-typography",theme.typography);

    card.style.setProperty("--theme-primary",theme.primary);
    card.style.setProperty("--theme-secondary",theme.secondary);
    card.style.setProperty("--theme-highlight",theme.highlight);
    card.style.setProperty("--theme-background",theme.background);

    card.style.setProperty(
      "--theme-foreground",
      theme.foreground || themeInk(theme.background)
    );

    card.style.setProperty("--theme-button",theme.button);

    card.style.setProperty(
      "--theme-button-ink",
      theme.buttonInk || themeInk(theme.button)
    );

    card.style.setProperty("--theme-border",theme.border);

  });

}

/* ==========================================================
   LIVE EVENT PREVIEW
========================================================== */

function renderDemo(){

  var config = demoConfig();

  var preview = byId("landingEventPreview");
  var previewLine = byId("landingPreviewLine");
  var compareLine = byId("personalCompareMeta");
  var compareTitle = byId("personalCompareTitle");
  var compareLabel = byId("personalCompareLabel");

  var line = metaLine(
    config.location,
    config.date
  );

  if(byId("landingPreviewTitle")){
    byId("landingPreviewTitle").textContent =
      config.eventTitle;
  }

  if(byId("landingPreviewMeta")){
    byId("landingPreviewMeta").textContent = line;
  }

  if(previewLine){
    previewLine.textContent = config.eventLine;
    previewLine.hidden = !config.eventLine;
  }

  if(compareTitle){
    compareTitle.textContent = config.eventTitle;
  }

  if(compareLabel){
    compareLabel.textContent = config.eventTitle;
  }

  if(compareLine){
    compareLine.textContent = line;
  }

  applyTheme(preview,currentThemeId);

  var example = document.querySelector(
    ".personal-welcome-browser .booth-example"
  );

  applyTheme(example,currentThemeId);

}

/* ==========================================================
   THEME SELECTION
========================================================== */

function chooseTheme(input,userInitiated){

  var theme =
    input &&
    input.checked &&
    themeFor(input.value);

  if(!theme) return;

  var previousTheme = currentThemeId;

  currentThemeId = theme.id;

  renderDemo();

  if(userInitiated && previousTheme !== theme.id){

    track("theme_selected",{
      theme_id: theme.id
    });

  }

}

/* ==========================================================
   DISPATCH EVENT PREVIEW
========================================================== */

function dispatchPreview(){

  var config = demoConfig();

  // Never send event titles, dates, locations or custom text.
  track("event_preview",{
    theme_id: config.themeId
  });

  global.dispatchEvent(
    new CustomEvent("mybishbash:preview-event",{
      detail: config
    })
  );

}

/* ==========================================================
   EXPERIENTIAL SITE ENTRANCE
========================================================== */

function entranceAllowed(){

  if(/(?:^|\/)business\/?$/.test(global.location.pathname)){
    return false;
  }

  if(global.location.hash){
    return false;
  }

  try {

    return global.sessionStorage.getItem(
      ENTRANCE_KEY
    ) !== "1";

  } catch(error){

    return true;

  }

}

function rememberEntrance(){

  try {

    global.sessionStorage.setItem(
      ENTRANCE_KEY,
      "1"
    );

  } catch(error){}

}

function revealSite(){

  var entrance = byId("siteEntrance");
  var landing = byId("landing");

  if(
    !entrance ||
    entrance.hidden ||
    entrance.classList.contains("revealing")
  ){
    return;
  }

  rememberEntrance();

  track("entrance_completed",{
    page_type: pageType()
  });

  entrance.classList.add("revealing");

  document.body.classList.remove("entrance-open");

  if(landing){

    landing.removeAttribute("aria-hidden");

    try {
      landing.inert = false;
    } catch(error){}

  }

  var reduce =
    global.matchMedia &&
    global.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

  global.setTimeout(function(){

    entrance.hidden = true;

    entrance.classList.remove(
      "active",
      "revealing"
    );

    var target = document.querySelector(".hero-start");

    if(target && typeof target.focus === "function"){
      target.focus({preventScroll:true});
    }

  },reduce ? 160 : 720);

}

function initEntrance(){

  var entrance = byId("siteEntrance");
  var button = byId("siteEntranceStart");
  var landing = byId("landing");

  if(!entrance || !button || !entranceAllowed()){
    return;
  }

  entrance.hidden = false;

  document.body.classList.add("entrance-open");

  if(landing){

    landing.setAttribute("aria-hidden","true");

    try {
      landing.inert = true;
    } catch(error){}

  }

  global.requestAnimationFrame(function(){

    entrance.classList.add("active");

    button.focus({preventScroll:true});

  });

  track("entrance_view",{
    page_type: pageType()
  });

  button.addEventListener(
    "click",
    revealSite,
    false
  );

}

/* ==========================================================
   INITIALIZE EVENT DEMO
========================================================== */

function initDemo(){

  var form = byId("landingEventForm");

  hydrateThemeCards();

  if(form){

    form.addEventListener("input",function(event){

      if(!demoStarted){

        demoStarted = true;

        track("event_demo_started",{
          page_type: pageType()
        });

      }

      if(
        event.target &&
        event.target.hasAttribute("data-landing-theme")
      ){

        chooseTheme(event.target,true);

      } else {

        renderDemo();

      }

    },false);

  }

  var preview = byId("previewCreatedBooth");

  if(preview){

    preview.addEventListener(
      "click",
      dispatchPreview,
      false
    );

  }

  var selected = document.querySelector(
    '[name="landingTheme"]:checked'
  );

  if(selected){

    chooseTheme(selected,false);

  } else {

    renderDemo();

  }

}

/* ==========================================================
   GOOGLE ADS — CUSTOMER JOURNEY TRACKING

   Delegated listeners support dynamically rendered buttons.
   No existing click behavior is modified.
========================================================== */

function initMarketingTracking(){

  document.addEventListener("click",function(event){

    var target = event.target;

    if(!target || typeof target.closest !== "function"){
      return;
    }

    /* Paid plan selected */

    var checkout = target.closest(
      "[data-checkout-plan]"
    );

    if(checkout){

      if(checkout.disabled) return;

      var plan = checkout.getAttribute(
        "data-checkout-plan"
      );

      if(
        !Object.prototype.hasOwnProperty.call(
          PLAN_VALUES,
          plan
        )
      ){
        return;
      }

      var value = PLAN_VALUES[plan];

      // Clear previous ecommerce data.
      global.dataLayer.push({
        ecommerce: null
      });

      track("begin_checkout",{

        plan_id: plan,

        value: value,

        ecommerce: {
          currency: "USD",
          value: value,
          items: [
            {
              item_id: plan,
              item_name: plan,
              item_category: "DIY Photobooth",
              price: value,
              quantity: 1
            }
          ]
        }

      });

      return;

    }

    /* Free photobooth */

    var start = target.closest(
      "[data-start-photobooth]"
    );

    if(start){

      if(start.disabled) return;

      track("photobooth_start",{
        plan_id: "FREE",
        value: 0,
        page_type: pageType()
      });

      return;

    }

    /* Business inquiry */

    var contact = target.closest(
      "[data-business-contact]"
    );

    if(contact){

      track("business_contact_click",{
        product_type: "business_photobooth",
        page_type: pageType()
      });

      return;

    }

    /* Business navigation */

    var business = target.closest(
      '[data-product-route="business"]'
    );

    if(business){

      track("business_page_click",{
        destination: "business"
      });

      return;

    }

    /* Personal setup */

    var setup = target.closest(
      "#openPersonalSetup, #openPersonalSetupSecondary"
    );

    if(setup){

      track("personal_setup_started",{
        plan_id: "ONE_EVENT"
      });

      return;

    }

    /* Example booth preview */

    var example = target.closest(
      "#previewExampleBooth"
    );

    if(example){

      track("example_booth_preview",{
        theme_id: currentThemeId
      });

    }

  },true);

}

/* ==========================================================
   PRICING VISIBILITY TRACKING
========================================================== */

function initPricingTracking(){

  var pricing = byId("pricing");

  if(!pricing) return;

  if(!("IntersectionObserver" in global)){
    return;
  }

  var observer = new IntersectionObserver(
    function(entries){

      entries.forEach(function(entry){

        if(
          entry.isIntersecting &&
          !pricingViewed
        ){

          pricingViewed = true;

          track("pricing_view",{
            page_type: pageType()
          });

          observer.disconnect();

        }

      });

    },{
      threshold: 0.1
    }
  );

  observer.observe(pricing);

}

/* ==========================================================
   INITIALIZATION
========================================================== */

function init(){

  if(initialized) return;

  initialized = true;

  track("landing_view",{
    page_type: pageType()
  });

  initDemo();

  initEntrance();

  initMarketingTracking();

  initPricingTracking();

}

if(document.readyState === "loading"){

  document.addEventListener(
    "DOMContentLoaded",
    init,
    false
  );

} else {

  init();

}

/* ==========================================================
   PUBLIC API — EXISTING APPLICATION COMPATIBILITY
========================================================== */

global.MyBishBashLanding = {

  demoConfig: demoConfig,

  renderDemo: renderDemo,

  revealSite: revealSite

};

})(window);
