import { parseHtml } from "./htmlParser";

export interface TechStack {
  frontend: string[];
  backend: string[];
  analytics: string[];
  hosting: string[];
  cms: string[];
  other: string[];
}

interface TechSignature {
  name: string;
  category: keyof TechStack;
  patterns: (string | RegExp)[];
}

const TECH_SIGNATURES: TechSignature[] = [
  // Frontend Frameworks
  { name: "React", category: "frontend", patterns: [/__react/i, /reactroot/i, /data-reactroot/i, /_next\/static/i, /react\.js/i, /react-dom/i] },
  { name: "Next.js", category: "frontend", patterns: [/_next\/static/i, /__NEXT_DATA__/i, /next\.js/i, /__next/i] },
  { name: "Vue.js", category: "frontend", patterns: [/__vue/i, /data-v-/i, /vue\.js/i, /vue\.min\.js/i, /vuejs/i] },
  { name: "Nuxt.js", category: "frontend", patterns: [/__nuxt/i, /__NUXT__/i, /nuxt\.js/i] },
  { name: "Angular", category: "frontend", patterns: [/ng-version/i, /angular\.js/i, /ng-app/i, /\[ng-/i] },
  { name: "Svelte", category: "frontend", patterns: [/svelte/i, /__svelte/i] },
  { name: "Gatsby", category: "frontend", patterns: [/gatsby/i, /___gatsby/i] },
  { name: "Remix", category: "frontend", patterns: [/remix\.run/i, /__remix/i] },
  { name: "Astro", category: "frontend", patterns: [/astro/i, /astro-island/i] },
  { name: "Ember.js", category: "frontend", patterns: [/ember\.js/i, /ember-source/i] },
  { name: "Backbone.js", category: "frontend", patterns: [/backbone\.js/i, /backbone\.min/i] },
  { name: "jQuery", category: "frontend", patterns: [/jquery/i, /jQuery/] },
  { name: "Alpine.js", category: "frontend", patterns: [/alpinejs/i, /x-data=/i] },
  { name: "Stimulus", category: "frontend", patterns: [/stimulus/i, /data-controller=/i] },
  { name: "HTMX", category: "frontend", patterns: [/htmx/i, /hx-get/i, /hx-post/i] },
  { name: "Tailwind CSS", category: "frontend", patterns: [/tailwindcss/i, /tailwind\.css/i] },
  { name: "Bootstrap", category: "frontend", patterns: [/bootstrap\.css/i, /bootstrap\.min\.css/i, /cdn\.jsdelivr\.net\/npm\/bootstrap/i] },
  { name: "Webflow", category: "frontend", patterns: [/webflow\.com/i, /wf-/i, /webflow-badge/i] },
  { name: "Framer", category: "frontend", patterns: [/framer\.com/i, /framerusercontent/i] },

  // Backend / Language indicators
  { name: "Ruby on Rails", category: "backend", patterns: [/rails/i, /ruby/i, /csrf-param.*authenticity_token/i] },
  { name: "Django", category: "backend", patterns: [/django/i, /csrfmiddlewaretoken/i] },
  { name: "Laravel", category: "backend", patterns: [/laravel/i, /XSRF-TOKEN/i, /laravel_session/i] },
  { name: "WordPress", category: "backend", patterns: [/wp-content/i, /wp-includes/i, /wordpress/i, /wp-json/i] },
  { name: "PHP", category: "backend", patterns: [/\.php/i, /phpsessid/i] },
  { name: "Python", category: "backend", patterns: [/python/i, /flask/i, /fastapi/i] },
  { name: "Node.js", category: "backend", patterns: [/node\.js/i, /express/i] },
  { name: "Shopify", category: "backend", patterns: [/shopify/i, /cdn\.shopify/i, /myshopify\.com/i] },
  { name: "Wix", category: "backend", patterns: [/wix\.com/i, /wixsite\.com/i, /wixstatic/i] },
  { name: "Squarespace", category: "backend", patterns: [/squarespace/i, /sqspcdn/i] },
  { name: "Ghost", category: "backend", patterns: [/ghost\.org/i, /content\/images/i, /ghost-editor/i] },
  { name: "HubSpot CMS", category: "backend", patterns: [/hubspot/i, /hs-sites/i, /hs-analytics/i] },

  // Analytics
  { name: "Google Analytics", category: "analytics", patterns: [/google-analytics\.com/i, /googletagmanager\.com/i, /gtag\(/i, /UA-\d{6,}/i, /G-[A-Z0-9]+/i] },
  { name: "Segment", category: "analytics", patterns: [/segment\.com/i, /segment\.io/i, /analytics\.js/i] },
  { name: "Mixpanel", category: "analytics", patterns: [/mixpanel/i, /cdn\.mxpnl\.com/i] },
  { name: "Amplitude", category: "analytics", patterns: [/amplitude/i, /amplitude\.com/i] },
  { name: "Heap", category: "analytics", patterns: [/heap/i, /heapanalytics\.com/i] },
  { name: "Hotjar", category: "analytics", patterns: [/hotjar/i, /hjid/i] },
  { name: "FullStory", category: "analytics", patterns: [/fullstory/i, /fs\.com\/rec/i] },
  { name: "Posthog", category: "analytics", patterns: [/posthog/i, /ph\.js/i] },
  { name: "Plausible", category: "analytics", patterns: [/plausible\.io/i] },
  { name: "Fathom", category: "analytics", patterns: [/usefathom\.com/i] },
  { name: "Clarity", category: "analytics", patterns: [/clarity\.ms/i] },
  { name: "Facebook Pixel", category: "analytics", patterns: [/connect\.facebook\.net/i, /fbq\(/i] },

  // Hosting / CDN
  { name: "Vercel", category: "hosting", patterns: [/vercel/i, /x-vercel/i, /\.vercel\.app/i] },
  { name: "Netlify", category: "hosting", patterns: [/netlify/i, /\.netlify\.com/i] },
  { name: "Cloudflare", category: "hosting", patterns: [/cloudflare/i, /cf-ray/i] },
  { name: "AWS", category: "hosting", patterns: [/amazonaws\.com/i, /cloudfront\.net/i, /s3\.amazonaws/i] },
  { name: "Google Cloud", category: "hosting", patterns: [/googleapis\.com/i, /storage\.googleapis/i, /google-cloud/i] },
  { name: "Azure", category: "hosting", patterns: [/azure/i, /azurewebsites/i, /azureedge\.net/i] },
  { name: "Fastly", category: "hosting", patterns: [/fastly/i, /x-fastly/i] },
  { name: "GitHub Pages", category: "hosting", patterns: [/github\.io/i, /githubusercontent\.com/i] },
  { name: "Heroku", category: "hosting", patterns: [/heroku/i, /herokuapp\.com/i] },
  { name: "Render", category: "hosting", patterns: [/render\.com/i, /onrender\.com/i] },
  { name: "Fly.io", category: "hosting", patterns: [/fly\.io/i, /flycast/i] },

  // CMS
  { name: "Contentful", category: "cms", patterns: [/contentful/i, /ctfassets\.net/i] },
  { name: "Sanity", category: "cms", patterns: [/sanity\.io/i, /sanitycdn/i] },
  { name: "Strapi", category: "cms", patterns: [/strapi/i] },
  { name: "Prismic", category: "cms", patterns: [/prismic\.io/i, /prismicio/i] },
  { name: "Storyblok", category: "cms", patterns: [/storyblok/i, /a\.storyblok/i] },
  { name: "WordPress", category: "cms", patterns: [/wp-content/i, /wp-includes/i, /wordpress/i] },

  // Other / Integrations
  { name: "Stripe", category: "other", patterns: [/stripe/i, /js\.stripe\.com/i] },
  { name: "Intercom", category: "other", patterns: [/intercom/i, /intercomcdn/i, /widget\.intercom\.io/i] },
  { name: "Zendesk", category: "other", patterns: [/zendesk/i, /zdassets\.com/i] },
  { name: "Crisp", category: "other", patterns: [/crisp\.chat/i, /client\.crisp\.chat/i] },
  { name: "Drift", category: "other", patterns: [/drift\.com/i, /js\.driftt\.com/i] },
  { name: "HubSpot", category: "other", patterns: [/hubspot/i, /hs-scripts\.com/i] },
  { name: "Salesforce", category: "other", patterns: [/salesforce/i, /pardot/i, /force\.com/i] },
  { name: "Twilio", category: "other", patterns: [/twilio/i, /sendgrid/i] },
  { name: "Auth0", category: "other", patterns: [/auth0/i, /\.auth0\.com/i] },
  { name: "Clerk", category: "other", patterns: [/clerk/i, /clerk\.dev/i, /accounts\.clerk/i] },
  { name: "Supabase", category: "other", patterns: [/supabase/i, /supabase\.co/i] },
  { name: "Firebase", category: "other", patterns: [/firebase/i, /firebaseapp\.com/i, /googleapis\.com\/firebase/i] },
  { name: "Algolia", category: "other", patterns: [/algolia/i, /algolia\.net/i] },
  { name: "Recaptcha", category: "other", patterns: [/recaptcha/i, /google\.com\/recaptcha/i] },
];

// Plain-text patterns used when only Jina-extracted text is available (no script tags)
const TEXT_TECH_SIGNATURES: TechSignature[] = [
  { name: "React", category: "frontend", patterns: [/\breact\.js\b/i, /\breactjs\b/i, /built with react/i] },
  { name: "Next.js", category: "frontend", patterns: [/\bnext\.js\b/i, /\bnextjs\b/i, /powered by next/i] },
  { name: "Vue.js", category: "frontend", patterns: [/\bvue\.js\b/i, /\bvuejs\b/i] },
  { name: "Nuxt.js", category: "frontend", patterns: [/\bnuxt\.js\b/i, /\bnuxtjs\b/i] },
  { name: "Angular", category: "frontend", patterns: [/\bangular\.js\b/i, /\bangularjs\b/i] },
  { name: "Svelte", category: "frontend", patterns: [/\bsvelte\b/i] },
  { name: "Webflow", category: "frontend", patterns: [/\bwebflow\b/i, /made in webflow/i, /built with webflow/i] },
  { name: "Framer", category: "frontend", patterns: [/\bframer\b/i, /powered by framer/i, /built with framer/i] },
  { name: "Tailwind CSS", category: "frontend", patterns: [/\btailwind\b/i, /tailwind css/i] },
  { name: "WordPress", category: "backend", patterns: [/\bwordpress\b/i, /powered by wordpress/i] },
  { name: "Shopify", category: "backend", patterns: [/\bshopify\b/i] },
  { name: "Wix", category: "backend", patterns: [/\bwix\b/i, /wix\.com/i] },
  { name: "Squarespace", category: "backend", patterns: [/\bsquarespace\b/i] },
  { name: "Ghost", category: "backend", patterns: [/\bghost\b.*blog/i, /powered by ghost/i] },
  { name: "Google Analytics", category: "analytics", patterns: [/google analytics/i] },
  { name: "Segment", category: "analytics", patterns: [/\bsegment\.com\b/i] },
  { name: "Mixpanel", category: "analytics", patterns: [/\bmixpanel\b/i] },
  { name: "Hotjar", category: "analytics", patterns: [/\bhotjar\b/i] },
  { name: "Posthog", category: "analytics", patterns: [/\bposthog\b/i] },
  { name: "Plausible", category: "analytics", patterns: [/\bplausible\b/i] },
  { name: "Vercel", category: "hosting", patterns: [/\bvercel\b/i, /hosted on vercel/i] },
  { name: "Netlify", category: "hosting", patterns: [/\bnetlify\b/i] },
  { name: "AWS", category: "hosting", patterns: [/amazon web services/i, /\baws\b.*cloud/i] },
  { name: "Stripe", category: "other", patterns: [/\bstripe\b/i] },
  { name: "Intercom", category: "other", patterns: [/\bintercom\b/i] },
  { name: "HubSpot", category: "other", patterns: [/\bhubspot\b/i] },
  { name: "Supabase", category: "other", patterns: [/\bsupabase\b/i] },
  { name: "Firebase", category: "other", patterns: [/\bfirebase\b/i] },
];

export function detectTechStack(
  html: string,
  headers: Record<string, string>,
  plainText?: string
): TechStack {
  const stack: TechStack = {
    frontend: [],
    backend: [],
    analytics: [],
    hosting: [],
    cms: [],
    other: [],
  };

  const seen = new Set<string>();
  const combined = html + JSON.stringify(headers);

  for (const sig of TECH_SIGNATURES) {
    if (seen.has(sig.name)) continue;

    for (const pattern of sig.patterns) {
      const match =
        typeof pattern === "string"
          ? combined.toLowerCase().includes(pattern.toLowerCase())
          : pattern.test(combined);

      if (match) {
        if (!stack[sig.category].includes(sig.name)) {
          stack[sig.category].push(sig.name);
        }
        seen.add(sig.name);
        break;
      }
    }
  }

  // Detect from headers
  const server = headers["server"] || headers["x-powered-by"] || "";
  if (server) {
    if (/nginx/i.test(server) && !seen.has("Nginx")) {
      stack.hosting.push("Nginx");
      seen.add("Nginx");
    }
    if (/apache/i.test(server) && !seen.has("Apache")) {
      stack.hosting.push("Apache");
      seen.add("Apache");
    }
    if (/php/i.test(server) && !seen.has("PHP")) {
      stack.backend.push("PHP");
      seen.add("PHP");
    }
    if (/node/i.test(server) && !seen.has("Node.js")) {
      stack.backend.push("Node.js");
      seen.add("Node.js");
    }
  }

  // Secondary scan: plain text mentions (useful when Jina returned text with no script tags)
  if (plainText && plainText.length > 100) {
    for (const sig of TEXT_TECH_SIGNATURES) {
      if (seen.has(sig.name)) continue;
      for (const pattern of sig.patterns) {
        const match =
          typeof pattern === "string"
            ? plainText.toLowerCase().includes(pattern.toLowerCase())
            : pattern.test(plainText);
        if (match) {
          if (!stack[sig.category].includes(sig.name)) {
            stack[sig.category].push(sig.name);
          }
          seen.add(sig.name);
          break;
        }
      }
    }
  }

  return stack;
}
