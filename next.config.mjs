/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Lean, self-contained build for the production Docker image (deploy/).
  // Harmless for local `next dev` / `next start`.
  output: "standalone",
  compress: true,
  images: {
    // Alleen WebP: AVIF-omzetting liep op de VPS blijvend vast (2 nov 2026: elke
    // volgende aanvraag voor die foto wachtte eeuwig op de eerste) en kost veel CPU.
    formats: ["image/webp"],
    // Local images may carry a cache-busting ?v= (marketing photos) — allow it.
    localPatterns: [{ pathname: "/**" }],
    minimumCacheTTL: 2678400,
  },
  // Keep native / Node-only packages out of the RSC bundle (stable in Next 15).
  // ssh2 laadt optionele native modules (cpu-features, sshcrypto) die webpack niet moet bundelen.
  // tesseract.js (eigen OCR, lib/ocr/engine.ts) start een worker-thread uit zijn
  // eigen map en laadt wasm: niet bundelen, als gewoon pakket laten.
  // onnxruntime-node (gezichtscontrole, lib/kyc/gezicht) is een native pakket met een .node-bestand: ook niet bundelen.
  // heic-decode (HEIC-foto's van een iPhone, lib/profile/foto-omzetten.ts) laadt een grote wasm-bundel: niet meebundelen.
  serverExternalPackages: ["ioredis", "ssh2", "tesseract.js", "tesseract.js-core", "onnxruntime-node", "onnxruntime-common", "heic-decode", "libheif-js"],
  // The RAG brain reads lib/rag/knowledge/*.md at runtime (lib/rag/corpus.ts) —
  // ship them with every server function, not only the routes that import them.
  // De OCR-worker en zijn hulppakketten worden via new Worker(pad) geladen, wat
  // de tracer niet ziet: expliciet meenemen in de standalone-build.
  outputFileTracingIncludes: {
    "/**": [
      "./lib/rag/knowledge/**/*.md",
      "./node_modules/tesseract.js/**/*",
      "./node_modules/tesseract.js-core/**/*",
      "./node_modules/bmp-js/**/*",
      "./node_modules/idb-keyval/**/*",
      "./node_modules/is-url/**/*",
      "./node_modules/node-fetch/**/*",
      "./node_modules/whatwg-url/**/*",
      "./node_modules/tr46/**/*",
      "./node_modules/webidl-conversions/**/*",
      "./node_modules/regenerator-runtime/**/*",
      "./node_modules/wasm-feature-detect/**/*",
      "./node_modules/zlibjs/**/*",
      // onnxruntime-node kiest zijn .node-bestand met een berekend pad, dat de tracer niet ziet. Het pakket weegt
      // 294 MB omdat alle platformen erin zitten; alleen de JavaScript en de Linux x64-bestanden gaan mee.
      "./node_modules/onnxruntime-node/package.json",
      "./node_modules/onnxruntime-node/dist/**/*",
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/**/*",
      "./node_modules/onnxruntime-common/**/*",
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
    // Met middleware kapt Next elke request-body standaard af op 10 MB (stil,
    // alleen een waarschuwing in het log). Video's voor de video-editor (tot
    // 200 MB) en de Site-ontwerper (tot 80 MB) kwamen daardoor kapot binnen.
    // De routes zelf begrenzen de grootte per soort bestand.
    middlewareClientMaxBodySize: "210mb",
  },
  logging: {
    fetches: { fullUrl: false },
  },
  async redirects() {
    return [
      // 29 nov 2026 (onderzoek "is ZekerFlex af"): wie de Nederlandse adressen intypt, kwam op een 404. Tijdelijk (307), met
      // de querystring (?callbackUrl, ?type=bedrijf) vanzelf mee.
      { source: "/inloggen", destination: "/login", permanent: false },
      { source: "/registreren", destination: "/register", permanent: false },
      { source: "/aanmelden", destination: "/register", permanent: false },
      // 15 dec 2026 (eigenaar: "maak de webshop weer die wij eerder hadden ... ook met de doorverwijslink onder zekerflex.com"):
      // de webshop is terug als eigen dienst op shop.zekerflex.com (container zekerflex-shop, zie deploy/caddy/Caddyfile).
      // Oude links naar /shop, een productpagina, een bestelling of een partnerlink gaan daarheen. Foto's in public/shop
      // (paden met een punt) laden gewoon.
      // 17 dec 2026: voorgoed (308) in plaats van tijdelijk (307). De shop staat er sinds 16 dec en blijft er, en een 307 laat
      // Google en Bing de oude adressen steeds opnieuw ophalen. /shop/<woord> is bijna altijd een oude productnaam: dat wordt
      // een zoekopdracht in de shop (/zoeken?q=<woord>, public/winkel.js in de shop leest ?q=), de rest gaat naar de voorpagina
      // van de shop. /webshop gaf een 404 en gaat nu ook naar de shop.
      ...[
        ["/shop", "https://shop.zekerflex.com/"],
        ["/webshop", "https://shop.zekerflex.com/"],
        ["/shop/bestelling/:id", "https://shop.zekerflex.com/"],
        ["/shop/p/:code", "https://shop.zekerflex.com/"],
      ].map(([van, naar]) => ({ source: van, destination: naar, permanent: true })),
      { source: "/shop/:slug([^./]+)", destination: "https://shop.zekerflex.com/zoeken?q=:slug", permanent: true },
      // 22 nov 2026 (fase C, eigenaar: "ruim op"): de websitestudio, het websitebeheer, de klantsites en de
      // ontwerpvoorstellen zijn uit de code. Oude links (bladwijzers, mails) naar de studio of het websitebeheer gaan naar
      // het werkgeversdashboard, een voorstel naar de voorpagina. Tijdelijk (307). /site/<naam> geeft gewoon een 404.
      ...[
        ["/studio", "/werkgever"],
        ["/studio/:rest*", "/werkgever"],
        ["/werkgever/website", "/werkgever"],
        ["/werkgever/website/:rest*", "/werkgever"],
        ["/voorstel/:rest*", "/"],
        ["/websitevoorstel/:rest*", "/bedrijven"],
        // ook de werkruimtes rijschool en horeca en de losse onderdelen buiten flexwerk (Google-reviews, wifi, op locatie,
        // mailbox, WhatsApp, branche, afspraken en de klantenkaart). Telefonie (de AI-beller) blijft (eigenaar, 22 nov 2026). De openbare pagina's van rijscholen,
        // horecazaken en boekpagina's (/rijschool, /horeca, /boeken, /scherm, /personeel) geven gewoon een 404.
        ...["rijschool", "horeca", "google-reviews", "netwerk", "op-locatie", "mail", "whatsapp", "branche", "afspraken", "klanten"].flatMap((d) => [
          [`/werkgever/${d}`, "/werkgever"],
          [`/werkgever/${d}/:rest*`, "/werkgever"],
        ]),
      ].map(([van, naar]) => ({ source: van, destination: naar, permanent: false })),
      // 16 nov: het eigen 5G-netwerk staat niet meer in het aanbod (vergunning en apparatuur per terrein, owner-todo)
      { source: "/aanbod/eigen-5g-netwerk", destination: "/aanbod", permanent: true },
      // 21 nov: de oude pagina over ZekerFlex als uitzender is weg (eigenaar: "haal dit per direct weg"); oude links gaan naar
      // de nieuwe uitleg /starten-als-uitzendkracht (werken via een uitzendbureau, in de app). Tijdelijk (307).
      { source: "/uitzendbureau", destination: "/starten-als-uitzendkracht", permanent: false },
      // 22 nov 2026 (eigenaar: "verwijder de shop en apps enzo, we zijn voor zzp, uitzend en flexwerk gegaan"): de oude
      // verkooppagina's (apps en spelletjes, websites, rijschool-software, partnerplatform, producten en de aanbodpagina's van
      // de pijlers online en branche) sturen door naar de flexwerkpagina voor bedrijven, de apps naar de ZekerFlex-app.
      // Eerst tijdelijk (307); sinds 30 nov 2026 voorgoed (308): ze komen niet terug (eigenaar: "weg is weg"), en een 307 liet
      // Google en Bing deze adressen steeds opnieuw ophalen (22% van de bezoekjes van bingbot). Ook de hulpmiddelen
      // website-check, review-check, logo-maker, advertentie op maat, domeinnaam en abonnementen: gemeten op 22 nov had geen enkel echt bedrijf ze ooit gebruikt of ervoor betaald (alleen
      // test- en eigen accounts), dus de eigenaar koos "gooi weg". /aanbod (overzicht met alleen flexwerk) en de
      // personeel/geld-functiepagina's blijven.
      // Later op 22 nov zijn de pagina's zelf uit de code gehaald (de webshop ook); deze omleidingen vangen de oude links op.
      // De manifesten en iconen onder /apps/<id>/ blijven bestaan.
      // Alleen exacte paden of paginapaden zonder punt: foto's in public/aanbod, public/voorbeeldsites
      // en public/shop blijven gewoon laden (public/rijschool-software is op 7 dec 2026 weggehaald). Sinds 15 dec 2026 gaan /shop en
      // de oude shoplinks naar de nieuwe webshop op shop.zekerflex.com (bovenaan deze lijst).
      ...[
        ["/apps", "/app"],
        ["/apps/:id", "/app"],
        ["/apps-en-spelletjes", "/app"],
        ["/online", "/bedrijven"],
        ["/website-maken", "/bedrijven"],
        ["/rijschool-software", "/bedrijven"],
        ["/verkopen", "/bedrijven"],
        ["/verkopen/:rest*", "/bedrijven"],
        ["/producten", "/bedrijven"],
        ["/producten/:slug", "/bedrijven"],
        ["/starters", "/bedrijven"],
        ["/voorbeeldsites", "/bedrijven"],
        ["/nieuwe-home", "/"],
        // /voorbeeld (de demo) is op 29 nov terug; zonder demo stuurt de pagina zelf door naar /app (app/voorbeeld/page.tsx)
        ["/website-check", "/bedrijven"],
        ["/review-check", "/bedrijven"],
        ["/logo-maker", "/bedrijven"],
        ["/logo-maker/:id", "/bedrijven"],
        ["/advertentie-op-maat", "/bedrijven"],
        ["/advertentie-op-maat/:id", "/bedrijven"],
        ["/domeinnaam", "/bedrijven"],
        ["/abonnementen", "/bedrijven"],
        // de aanbodpagina's van de pijlers online en branche (lib/marketing/aanbod.ts); personeel en geld blijven
        ...["website", "webshop", "domeinnaam", "website-check", "advertentie-op-maat", "logo-maker", "starters", "review-check", "google-reviews", "telefonie", "zakelijke-mail", "horeca", "rijschool"].map((s) => [`/aanbod/${s}`, "/bedrijven"]),
        // de netwerk- en op-locatiepakketten: hun werkgeversschermen zijn bij de opruiming van fase C weggehaald
        ...["wifi-op-de-werkvloer", "veilige-werkplek", "portofoon-in-de-app", "toegang-op-kenteken", "sleutelkluis", "badges-en-labels-printen"].map((s) => [`/aanbod/${s}`, "/bedrijven"]),
      ].map(([van, naar]) => ({ source: van, destination: naar, permanent: true })),
      // 22 nov 2026 (gebruikersonderzoek; eigenaar: "samenvoegen tot één"): /voor-bedrijven en /bedrijven vertelden bijna
      // hetzelfde. /bedrijven blijft (de zoekterm "personeel inhuren" en de Homepage in de Site-ontwerper); /voor-bedrijven
      // stuurt voorgoed door (308). Een anker (#dba, #matching) neemt de browser mee. De omleidingen hierboven gaan meteen
      // naar /bedrijven, zonder tussenstap.
      { source: "/voor-bedrijven", destination: "/bedrijven", permanent: true },
      // 22 nov 2026: de uitlegpagina "nog in de opbouwfase" klopt niet meer (de app is er, de voorbeeldaccounts zijn gewist); oude
      // links (mails, de melding op het werkgeversstartscherm) gaan voorgoed (308) naar de voorpagina.
      { source: "/opbouwfase", destination: "/", permanent: true },
      // Browsers, pdf-viewers en de linkvoorvertoning van Apple vragen deze vaste adressen in de root, ook al staat het
      // pictogram in de pagina-kop (13 nov: 17× /favicon.ico en 7× een apple-touch-icon als 404 in 2 dagen)
      { source: "/favicon.ico", destination: "/icons/icon-192.png", permanent: true },
      { source: "/apple-touch-icon.png", destination: "/icons/apple-touch-icon.png", permanent: true },
      { source: "/apple-touch-icon-precomposed.png", destination: "/icons/apple-touch-icon.png", permanent: true },
    ];
  },
  async headers() {
    // The Content-Security-Policy is set per request in middleware.ts so
    // `script-src` can carry a fresh nonce instead of 'unsafe-inline'
    // (lib/security/csp.ts). Everything below is request-independent and stays
    // here as a static header.
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Permissions-Policy",
            value:
              "camera=(self), microphone=(self), geolocation=(self), display-capture=(self), payment=(), usb=()",
          },
          // Strict-Transport-Security zet Caddy, alleen op de eigen domeinen: deze
          // koppen gaan ook mee naar klantdomeinen (/site-domein/…) en HSTS met
          // includeSubDomains+preload hoort niet op het domein van een klant.
        ],
      },
      {
        // The service worker must be revalidated on every load (so a new
        // sw.js ships immediately) and allowed to control the whole origin.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
          { key: "Content-Type", value: "text/javascript; charset=utf-8" },
        ],
      },
      {
        source: "/.well-known/assetlinks.json",
        headers: [
          { key: "Content-Type", value: "application/json" },
          { key: "Cache-Control", value: "public, max-age=3600" },
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600" }],
      },
      {
        // Self-hosted fonts (app/fonts.css): the file names carry a content hash,
        // so they may be cached for good, as next/font's own files were.
        source: "/fonts/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // Foto's van de eigen site (paginacheck 15 nov): ook die kwamen met max-age=0, dus elk bezoek vroeg ze opnieuw
        // op (bv. /shifts/logistiek.jpg, 221 kB, op / en /bedrijven). Alleen bestanden met een beeld-extensie, nooit een
        // pagina zoals /shop/<product>. Geen hash in de naam: een dag bewaren, op de achtergrond verversen.
        source: "/:map(marketing|paskamer|shop|shifts|chat-stickers|werk|icons|aanbod|welkom|voorbeeldsites|sites|videos)/:pad*/:bestand.:ext(webp|png|jpg|jpeg|svg|gif|avif|mp4|webm)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
