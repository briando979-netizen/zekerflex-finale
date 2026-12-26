import { z } from "zod";
import { loadLocalEnv } from "@/lib/config/load-env";
import { PLATFORM_NAAM } from "@/lib/platform/bedrijf";
import { UURTARIEF_VLOER_CENTS } from "@/lib/shifts/uurtarief";

// Pull the local .env into process.env first (no-op under Next, which already
// did it) so scripts / seed / tests are self-sufficient.
loadLocalEnv();

/**
 * Centralised, validated environment access. Import `env` instead of reading
 * `process.env` directly so that a misconfigured deployment fails fast at boot
 * rather than deep inside a request handler.
 */
const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  APP_BASE_URL: z.string().url().default("http://localhost:3000"),

  // Auth (NextAuth v5 + jose HS256 session tokens).
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  // Retired signing secret(s), comma-separated — verification-only, during a
  // key rotation. See lib/auth/session.ts.
  AUTH_SECRET_PREVIOUS: z.string().optional(),
  AUTH_URL: z.string().url().optional(),

  // Google OAuth (optional - provider is only registered when both are set).
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  AUTH_TRUST_HOST: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),

  // Shared secret for internal cron/scheduler endpoints. CRON_SECRET is the
  // name Vercel Cron auto-recognizes (auto-sends as a Bearer token when set);
  // INTERNAL_CRON_TOKEN is accepted too, for a non-Vercel scheduler.
  CRON_SECRET: z.string().min(16).optional(),
  INTERNAL_CRON_TOKEN: z.string().min(16).optional(),

  // de vaste .test-werker van de nachtelijke rondgang (lib/ops/rondgang-werker.ts); het wachtwoord maakt
  // deploy/scripts/env-aanvullen.sh. Zonder wachtwoord slaat de rondgang de werkerpagina's over.
  RONDGANG_WERKER_EMAIL: z.string().email().optional(),
  RONDGANG_WERKER_PASS: z.string().min(16).optional(),
  // de vaste .test-werkgever van de nachtelijke rondgang (lib/ops/rondgang-werkgever.ts); het account maakt een mens aan
  RONDGANG_WERKGEVER_EMAIL: z.string().email().optional(),
  RONDGANG_WERKGEVER_PASS: z.string().min(16).optional(),

  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),

  MATCHING_MIN_SCORE: z.coerce.number().min(0).max(1).default(0.55),
  MATCHING_MAX_TRAVEL_MINUTES: z.coerce.number().positive().default(75),
  MATCHING_WEIGHT_RELIABILITY: z.coerce.number().min(0).max(1).default(0.4),
  MATCHING_WEIGHT_TRAVEL: z.coerce.number().min(0).max(1).default(0.35),
  MATCHING_WEIGHT_SKILL: z.coerce.number().min(0).max(1).default(0.25),

  GOOGLE_MAPS_API_KEY: z.string().optional(),
  // Aparte sleutel voor Cloud Text-to-Speech (de voorlees-stem in de console).
  // Een Maps-Platform-sleutel mag géén TTS, dus dit staat los; valt terug op
  // GOOGLE_MAPS_API_KEY als het niet apart gezet is.
  GOOGLE_TTS_API_KEY: z.string().optional(),
  // Onze eigen stem-server (Piper, zie deploy/piper/ en lib/ai/piper.ts): een
  // Nederlandse stem op de VPS die niets per teken kost en geen sleutel nodig
  // heeft. Leeg = niet ingesteld, dan blijft de stem via Google lopen. In de
  // container: PIPER_URL=http://piper:8000 (intern netwerk, geen internet).
  PIPER_URL: z.string().url().optional(),
  OPENOV_BASE_URL: z.string().url().default("https://api.openov.nl"),

  // Push: self-hosted Web Push (VAPID / RFC 8291) is the only channel.
  // Generate a VAPID keypair with `npm run vapid:keys`.
  WEBPUSH_VAPID_PUBLIC_KEY: z.string().optional(),
  WEBPUSH_VAPID_PRIVATE_KEY: z.string().optional(),
  WEBPUSH_CONTACT: z.string().default("mailto:bounced@zekerflex.com"),

  // Self-hosted LLM (OpenAI-compatible: Ollama / vLLM / llama.cpp / LocalAI).
  // No Big-Tech SaaS dependency - points at a model running in the box.
  LLM_BASE_URL: z.string().url().default("http://localhost:11434/v1"),
  LLM_MODEL: z.string().default("llama3.1:8b"),
  // A small, fast model for greetings / short chat / routing. Falls back to
  // LLM_MODEL when unset. Tool work (RAG, console, orchestration) always uses
  // the full LLM_MODEL.
  LLM_FAST_MODEL: z.string().optional(),
  // More specialised models (lib/ai/models.ts) — each falls back to LLM_MODEL.
  LLM_REASONING_MODEL: z.string().optional(),
  LLM_CODE_MODEL: z.string().optional(),
  LLM_TRANSLATE_MODEL: z.string().optional(),
  LLM_API_KEY: z.string().optional(),
  // Reservemodel (lib/ai/client.ts): als het hoofdmodel (bv. Gemini op de gratis
  // laag) na de herhalingen nog 429/5xx geeft of onbereikbaar is, antwoordt dit
  // model, meestal de eigen Ollama op de server. Leeg = geen reserve.
  LLM_FALLBACK_BASE_URL: z.string().url().optional(),
  LLM_FALLBACK_MODEL: z.string().optional(),
  LLM_EMBED_MODEL: z.string().optional(),
  // Optional: embed via a DIFFERENT endpoint than chat. Lets chat run on a free
  // frontier model (LLM_BASE_URL, e.g. Gemini) while embeddings run on local
  // Ollama here — so bulk RAG-indexing doesn't hit the chat provider's
  // embedding quota. No API key is sent to this endpoint. Falls back to
  // LLM_BASE_URL when unset.
  LLM_EMBED_BASE_URL: z.string().url().optional(),
  // A vision-capable (multimodal) model for the KYC document/selfie review
  // (lib/kyc/vision.ts). Unset by default -> that review is skipped and
  // onboarding falls back to the text-only checks, never blocking on a
  // missing model. Tested on CPU-only hardware with `moondream`: 45s-150s per
  // call and unreliable JSON compliance — not production-ready without a GPU
  // and/or a stronger model. See lib/kyc/vision.ts before enabling.
  LLM_VISION_MODEL: z.string().optional(),
  LLM_VISION_TIMEOUT_MS: z.coerce.number().int().positive().default(60_000),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),

  // Self-hosted image generation (the marketing Studio). Optional - the Studio
  // shows setup instructions when no backend is configured. Supported backends:
  //   "a1111"  -> AUTOMATIC1111 / Forge  (POST {base}/sdapi/v1/txt2img)
  //   "openai" -> OpenAI-compatible      (POST {base}/images/generations)
  //   "comfyui" -> ComfyUI prompt API    (POST {base}/prompt, needs IMAGE_COMFY_WORKFLOW)
  //   "gemini" -> Google Nano Banana     (lib/ai/gemini-media.ts, IMAGE_API_KEY)
  // Staat IMAGE_ENABLED uit en draait de live AI op Gemini, dan maakt de Studio
  // zijn foto's vanzelf met Gemini (zie lib/ai/images.ts → beeldBackend()).
  IMAGE_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  IMAGE_BACKEND: z.enum(["a1111", "openai", "comfyui", "gemini", "cloudflare"]).default("a1111"),
  IMAGE_GEMINI_MODEL: z.string().optional(),
  // Gratis AI-video (LTX-2.3) via een Gradio-app: standaard de openbare Space
  // van Lightricks op Hugging Face; zelf draaien op een eigen GPU kan ook.
  // HF_TOKEN (gratis Hugging Face-account) geeft meer dagtegoed.
  VIDEO_GRADIO_URL: z.string().url().optional(),
  HF_TOKEN: z.string().optional(),
  // Gratis AI-foto's (FLUX.1 schnell) via Cloudflare Workers AI: 10.000 neurons
  // per dag gratis, ongeveer 170 foto's. Zie lib/ai/cloudflare-beeld.ts.
  CLOUDFLARE_ACCOUNT_ID: z.string().optional(),
  CLOUDFLARE_AI_TOKEN: z.string().optional(),
  IMAGE_BASE_URL: z.string().url().default("http://localhost:7860"),
  // Standaard mag de beeldserver alleen lokaal/privé zijn (data blijft binnen).
  // Zet dit op "true" ALLEEN om je EIGEN self-hoste server op afstand te
  // gebruiken (bv. je VPS via een Cloudflare-tunnel, net als de AI-node) — dan
  // kan ook de live app je eigen beeldgenerator bereiken. Nooit voor een
  // vreemde cloud-dienst.
  IMAGE_ALLOW_REMOTE: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  IMAGE_MODEL: z.string().optional(),
  IMAGE_API_KEY: z.string().optional(),
  IMAGE_TIMEOUT_MS: z.coerce.number().int().positive().default(300_000),
  IMAGE_STEPS: z.coerce.number().int().positive().max(60).default(28),
  IMAGE_CFG: z.coerce.number().positive().max(20).default(5.5),
  IMAGE_SAMPLER: z.string().default("DPM++ 2M Karras"),
  IMAGE_COMFY_WORKFLOW: z.string().optional(),

  // Outbound e-mail. Every message is ALWAYS captured in the local mailbox
  // (storage/mail, visible at /admin/mail) so registration never blocks.
  // Set SMTP_HOST to also deliver for real - a local catcher (Mailpit / MailHog
  // on :1025), a self-hosted Postfix, or an external relay.
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_TIMEOUT_S: z.coerce.number().int().positive().default(20),
  // Inbound mail (admin Mailbox "Postvak in") — reads the same real mailbox
  // the SMTP side sends as. Most providers (TransIP included) use one set of
  // credentials for both, so these fall back to SMTP_HOST/USER/PASS with
  // "smtp." swapped for "imap." when left unset; only set them explicitly if
  // the provider's IMAP endpoint actually differs.
  IMAP_HOST: z.string().optional(),
  IMAP_PORT: z.coerce.number().int().positive().default(993),
  IMAP_SECURE: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  IMAP_USER: z.string().optional(),
  IMAP_PASS: z.string().optional(),
  // Bonnetjes per mail: het authserv-id van onze eigen mailserver (eerste term van de Authentication-Results-kop), zodat alleen onze eigen SPF/DKIM-uitslag telt (lib/boekhouding/bonnen/mail.ts). Leeg = de bovenste regel.
  BONNEN_AUTHSERV_ID: z.string().optional(),
  // Bankkoppeling (lib/boekhouding/bank/koppeling): het app-id en de privésleutel (PEM) van de applicatie bij Enable Banking. Alleen in .env.production, nooit loggen.
  ENABLE_BANKING_APP_ID: z.string().optional(),
  ENABLE_BANKING_PRIVATE_KEY: z.string().optional(),
  // Check the mail server's TLS certificate (SMTP + IMAP). Loopback hosts
  // (Mailpit on localhost) are never checked; "false" only for a relay with
  // a self-signed certificate.
  MAIL_TLS_VERIFY: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  MAIL_FROM: z.string().default("noreply@zekerflex.com"),
  MAIL_FROM_NAME: z.string().default("ZekerFlex"),
  MAIL_ADMIN: z.string().default("info@zekerflex.com"),
  // Where human replies to system mail should land, and the sender identity for
  // uitzend-/payroll-related notifications. Both are addresses on the ZekerFlex
  // domain (mailbox or alias); the SMTP session still authenticates as SMTP_USER.
  MAIL_REPLY_TO: z.string().default("info@zekerflex.com"),
  MAIL_UITZEND_FROM: z.string().default("uitzendbureau@zekerflex.com"),
  MAIL_NIEUWSBRIEF_FROM: z.string().default("nieuwsbrief@zekerflex.com"),
  // Sender identity for the autonomous sales-recruiter outreach. An alias of the
  // authenticated SMTP mailbox; replies land here and a human reads them.
  MAIL_SALES_FROM: z.string().default("sales@zekerflex.com"),

  // ---- Sales-recruiter motor (lib/sales/engine.ts) ------------------------
  // Everything OFF by default. The motor never runs unless SALES_ENGINE_ENABLED
  // is true, and it never sends without a human unless a campaign is on
  // AUTOPILOT *and* SALES_AUTOPILOT_ENABLED is true.
  SALES_ENGINE_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  SALES_AUTOPILOT_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  // Hard ceiling on outreach mails sent per calendar day across all campaigns.
  SALES_DAILY_CAP_GLOBAL: z.coerce.number().int().positive().default(60),
  // Max pages the careers-page crawler fetches per domain per run.
  SALES_CRAWL_MAX_PAGES: z.coerce.number().int().positive().max(100).default(20),
  // How often the daemon pings the sales tick (informational; the daemon owns the schedule).
  SALES_ENGINE_TICK_MINUTES: z.coerce.number().int().positive().default(15),

  // Local speech-to-text for the Jarvis mic (optional, sovereign). An
  // OpenAI-compatible /audio/transcriptions endpoint: faster-whisper-server,
  // whisper.cpp server, speaches, LocalAI. When unset the console uses the
  // browser's built-in Web Speech API (Chrome / Edge).
  WHISPER_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  WHISPER_BASE_URL: z.string().url().default("http://localhost:8000/v1"),
  WHISPER_MODEL: z.string().default("Systran/faster-whisper-base"),
  WHISPER_API_KEY: z.string().optional(),

  // ---- Telefonie: ZekerFlex AI-beller (lib/telephony) ---------------------
  // Leeg = de beller draait in MOCK: hij legt oproepen vast en toont scripts,
  // maar belt niet echt. Vul een Twilio-account in om echt uit te bellen én
  // 24/7 inkomend te beantwoorden. Webhooks zijn Twilio-handtekening-gevalideerd.
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_FROM_NUMBER: z.string().optional(),
  // Sms voor spoedoproepen (lib/spoed): de afzender; leeg = TWILIO_FROM_NUMBER.
  TWILIO_SMS_FROM: z.string().optional(),
  // WhatsApp-brug voor spoedoproepen (deploy/whatsapp-brug): een los
  // containertje met een eigen WhatsApp-nummer. Leeg = geen WhatsApp; push en
  // sms blijven werken.
  WHATSAPP_BRUG_URL: z.string().url().optional(),
  WHATSAPP_BRUG_TOKEN: z.string().optional(),
  // Twilio <Say>-stem. Standaard een NEURALE, natuurlijke NL-stem (Amazon Polly
  // Laura-Neural). Alternatieven: "Polly.Ruben" (man, basis), "Google.nl-NL-Wavenet-D",
  // "Google.nl-NL-Standard-E". Neurale stemmen klinken veel menselijker dan de basis.
  TELEPHONY_VOICE: z.string().default("Polly.Laura-Neural"),
  // Koude B2B-oproepen (bedrijven, mét opt-out) toestaan. Standaard UIT: dan
  // mag de beller alleen nummers bellen met vastgelegde toestemming. Koud bellen
  // naar particulieren is in NL sowieso niet toegestaan zonder opt-in.
  TELEPHONY_ALLOW_B2B_COLD: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  // Nummer waar de AI-beller een inkomend gesprek naar doorschakelt als de beller
  // de baas / een mens wil spreken (of naar iemand bij naam vraagt). Leeg = niet
  // doorschakelen (de AI biedt dan een terugbelafspraak aan).
  TELEPHONY_FORWARD_NUMBER: z.string().optional(),
  // Hoe snel de beller reageert: seconden stilte voordat Twilio het gezegde
  // verwerkt. Lager = snapper (maar kapt iemand eerder af). Moet een heel getal zijn:
  // "auto" mag niet samen met een spraakmodel.
  // Live bij te stellen zonder redeploy (zet op "1" voor extra snel).
  TELEPHONY_SPEECH_TIMEOUT: z.string().default("2"),
  // Spraakherkenning van de beller. Deepgram verstond Nederlands aan de telefoon het
  // best in onze metingen. Twilio wijkt bij een storing niet uit naar een andere
  // aanbieder: zet dan "default" (Twilio kiest zelf) en herstart de app.
  TELEPHONY_SPEECH_MODEL: z.string().default("deepgram_nova-3"),

  // ---- TransIP-API: ZekerFlex Mail + domeinen ------------------------------
  // Leeg = mailboxen en domeinen draaien in MOCK: aanvragen worden vastgelegd,
  // maar er wordt niets bij TransIP aangemaakt. Sleutelpaar maken in het
  // TransIP-controlepaneel (Account → API) met het IP van de server op de
  // whitelist. Een domein registreren maakt een factuur: alleen na akkoord van
  // een beheerder, nooit automatisch.
  TRANSIP_LOGIN: z.string().optional(),
  // PEM-privésleutel; mag op één regel met \n in .env.production staan.
  TRANSIP_PRIVATE_KEY: z.string().optional(),

  // Verbinding (lib/netwerk): de VPN via Headscale, in een container op de eigen server.
  // Zonder sleutel staat de dienst uit (klanten kunnen zich dan alleen op de lijst zetten,
  // er wordt niets betaald). De wifi-server (RADIUS) is op 22 nov 2026 weggehaald.
  // HEADSCALE_URL is het openbare adres voor de Tailscale-apps (vpn.zekerflex.com);
  // de app zelf praat intern met de container.
  HEADSCALE_URL: z.string().url().optional(),
  HEADSCALE_API_URL: z.string().url().default("http://headscale:8080"),
  HEADSCALE_API_KEY: z.string().optional(),

  // ---- E-facturatie (UBL / Peppol, lib/efactuur) ---------------------------
  // De bedrijfsgegevens van het platform op de e-factuur (verkoper bij
  // platformkosten en uitzendfacturen). Leeg = alleen de naam; een e-factuur
  // via Peppol vraagt minstens het KVK- of btw-nummer.
  PLATFORM_LEGAL_NAME: z.string().default(PLATFORM_NAAM),
  PLATFORM_KVK: z.string().optional(),
  PLATFORM_VAT: z.string().optional(),
  PLATFORM_STREET: z.string().optional(),
  PLATFORM_POSTAL_CODE: z.string().optional(),
  PLATFORM_CITY: z.string().optional(),
  // Loonheffingennummer van de werkgever (van de accountant), op de loonstrook. Leeg = die regel blijft weg.
  PLATFORM_LOONHEFFINGENNUMMER: z.string().optional(),
  // Peppol-toegangspunt (access point) met een REST-koppeling: leeg = e-facturen
  // gaan per mail (UBL-bijlage) en zijn te downloaden; niet via het Peppol-netwerk.
  PEPPOL_AP_URL: z.string().url().optional(),
  PEPPOL_AP_TOKEN: z.string().optional(),
  // Ons eigen Peppol-adres bij dat toegangspunt, bijv. 0106:12345678
  PEPPOL_SENDER_ID: z.string().optional(),

  // ---- Alibaba.com Open Platform (lib/integrations/alibaba-openapi*.ts) --------
  // De app van de eigenaar op openapi.alibaba.com. Leeg = Winkel-AI leest alleen een productlink.
  ALIBABA_APP_KEY: z.string().optional(),
  ALIBABA_APP_SECRET: z.string().optional(),
  // De API-gateway (eindigt meestal op /rest) en de autorisatiepagina (…/oauth/authorize), zoals ze bij de app staan.
  ALIBABA_API_URL: z.string().url().optional(),
  ALIBABA_AUTH_URL: z.string().url().optional(),

  // ---- Roosterplanner (lib/planner) ------------------------------------------
  // Optionele rekendienst met Google OR-Tools (deploy/planner). Leeg = de
  // ingebouwde oplosser in TypeScript, die hetzelfde antwoordformaat geeft.
  PLANNER_URL: z.string().url().optional(),

  // ---- Routeplanner (lib/geo/route.ts) ---------------------------------------
  // Onze eigen Valhalla-server (deploy/route, dienst "routes"): echte routes voor
  // auto, fiets en lopen. Leeg, of de dienst draait niet = onze eigen schatting.
  ROUTE_BASE_URL: z.string().url().optional(),

  // ---- Foutopsporing en prestaties (lib/ops/apm) ------------------------------
  // Sentry-compatibele DSN van een eigen GlitchTip (infra/docker/docker-compose
  // .observability.yml). Leeg = alleen het eigen foutenlogboek.
  GLITCHTIP_DSN: z.string().url().optional(),
  // Vanaf hoeveel milliseconden een verzoek of databasequery als traag in het
  // foutenlogboek komt.
  APM_SLOW_REQUEST_MS: z.coerce.number().int().positive().default(2000),
  APM_SLOW_QUERY_MS: z.coerce.number().int().positive().default(500),

  // Fail-safe auto-retry so a brief Ollama hiccup (model load, restart) never
  // surfaces as "not reachable". Retries a connection error / 5xx with
  // exponential backoff up to LLM_RETRY_MAX times or LLM_RETRY_MAX_WAIT_MS total.
  LLM_RETRY_MAX: z.coerce.number().int().nonnegative().default(6),
  LLM_RETRY_BASE_MS: z.coerce.number().int().positive().default(600),
  LLM_RETRY_MAX_WAIT_MS: z.coerce.number().int().positive().default(120_000),
  // Passed to Ollama so the model stays resident between requests.
  LLM_KEEP_ALIVE: z.string().default("30m"),

  // Voice / TTS - 100% local. Browser speech synthesis is always available;
  // Piper (https://github.com/rhasspy/piper) gives a natural server-side voice.
  VOICE_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  PIPER_BIN: z.string().optional(),
  PIPER_MODEL: z.string().optional(),

  // StiPP-pensioenaangifte (UPA) voor de uitzendtak (lib/pensioen). Optioneel:
  // zonder leverkanaal blijft de aangifte een downloadbare export.
  STIPP_AANSLUITNUMMER: z.string().optional(),
  STIPP_UPA_ENDPOINT: z.string().url().optional(),
  STIPP_UPA_TOKEN: z.string().optional(),

  // Ziektewet/UWV/SFBO-melding voor de uitzendtak (lib/uitzend/ziekmelding). Optioneel.
  ZW_REPORT_ENDPOINT: z.string().url().optional(),
  ZW_REPORT_TOKEN: z.string().optional(),

  // Vertrouwde tijdstempel (RFC-3161 / eIDAS QTSA) voor modelovereenkomst-zegels. Optioneel.
  TSA_URL: z.string().url().optional(),
  TSA_TOKEN: z.string().optional(),

  // ICP-opgave levering (SBR/Digipoort) voor grensoverschrijdende btw. Optioneel.
  ICP_ENDPOINT: z.string().url().optional(),
  ICP_TOKEN: z.string().optional(),

  // Captcha op gevoelige endpoints (lib/security/captcha). Uit = standaard.
  CAPTCHA_PROVIDER: z.string().optional(), // "pow" | "turnstile" | "hcaptcha"
  CAPTCHA_SECRET: z.string().optional(),
  CAPTCHA_SITE_KEY: z.string().optional(),
  CAPTCHA_POW_BITS: z.string().optional(),

  // Local RAG / total memory (Float[] embeddings + JS cosine; no pgvector).
  RAG_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  RAG_EMBED_DIM: z.coerce.number().int().positive().default(768),
  RAG_MAX_CHUNKS: z.coerce.number().int().positive().default(8000),

  // AI budget governor - local throttling so a runaway loop can never grind
  // tokens or hit a provider limit. Local inference is free; these are guards.
  AI_MAX_CONCURRENCY: z.coerce.number().int().positive().default(2),
  AI_REQUESTS_PER_MIN: z.coerce.number().int().positive().default(30),
  AI_MIN_INTERVAL_MS: z.coerce.number().int().nonnegative().default(0),
  AI_DAILY_TOKEN_BUDGET: z.coerce.number().int().positive().default(3_000_000),
  AI_MAX_WAIT_MS: z.coerce.number().int().positive().default(45_000),
  AI_BUDGET_HARD: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  // When false (default) the governor refuses any non-local LLM_BASE_URL host.
  AI_ALLOW_REMOTE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),

  // Local upload storage root (relative to cwd or absolute).
  STORAGE_BACKEND: z.enum(["local", "s3", "db"]).default("local"),
  UPLOADS_DIR: z.string().default("./storage/uploads"),
  UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(25_000_000),
  STORAGE_S3_ENDPOINT: z.string().url().optional(),
  STORAGE_S3_REGION: z.string().default("auto"),
  STORAGE_S3_BUCKET: z.string().optional(),
  STORAGE_S3_ACCESS_KEY_ID: z.string().optional(),
  STORAGE_S3_SECRET_ACCESS_KEY: z.string().optional(),
  STORAGE_S3_FORCE_PATH_STYLE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  STORAGE_SIGNED_URL_TTL_S: z.coerce.number().int().positive().max(900).default(300),

  // Speak a status briefing on the first server activity after boot.
  JARVIS_BOOT_BRIEFING: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),

  SEPA_API_BASE_URL: z.string().url().optional(),
  SEPA_API_KEY: z.string().optional(),
  SEPA_CREDITOR_IBAN: z.string().optional(),
  SEPA_CREDITOR_NAME: z.string().default(PLATFORM_NAAM),

  // Stripe — online collection of employer invoices (Checkout Sessions).
  // Without a secret key, "Betaal nu" reports the provider as unconfigured.
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  /** Aparte signing-secret voor het Issuing-autorisatie-webhook (whsec_…). Valt terug op STRIPE_WEBHOOK_SECRET. */
  STRIPE_ISSUING_WEBHOOK_SECRET: z.string().optional(),
  /** pk_live_/pk_test_ key: lets Stripe Issuing Elements show a ZekerFlex Bank card number in the browser. */
  STRIPE_PUBLISHABLE_KEY: z.string().optional(),

  /** Optionele inkomende-webhook (Discord/Slack/Mattermost/generiek) waar owner-
   *  alerts óók naartoe gaan, naast push + MAIL_ADMIN. Leeg = alleen push/mail. */
  OPS_ALERT_WEBHOOK: z.string().optional(),

  /** Betaalrail voor de agentische betaalmotor. "off"/leeg = geen echt geld:
   *  betalingen worden goedgekeurd maar handmatig uitgevoerd. Pas zodra de
   *  eigenaar een echte rail aansluit (en de aansprakelijkheid accepteert)
   *  verplaatst een GOEDGEKEURDE betaling echt geld. */
  AGENT_PAY_RAIL: z.string().optional(),

  // Self-hosted TURN relay (coturn, docker-compose.prod.yml --profile turn) for
  // chat calls. Without it, calls fall back to STUN-only, which fails to
  // connect for peers behind symmetric NAT / strict corporate firewalls.
  // TURN_HOST must be a bare IP or DNS A-record with Cloudflare proxying OFF
  // (grey-cloud) — the tunnel only carries HTTP(S), not arbitrary UDP relay.
  TURN_HOST: z.string().optional(),
  TURN_SHARED_SECRET: z.string().min(16).optional(),
  TURN_REALM: z.string().default("zekerflex.com"),

  // Aanvalsbescherming (CrowdSec, deploy/crowdsec): de app leest alleen mee. Met de
  // bouncer-sleutel ziet hij welke adressen geblokkeerd zijn (/beveiliging, Admin →
  // Beveiliging); met de machine-login ook de meldingen, en kan hij een blokkade opheffen.
  CROWDSEC_LAPI_URL: z.string().url().optional(),
  CROWDSEC_BOUNCER_KEY: z.string().optional(),
  CROWDSEC_MACHINE_ID: z.string().optional(),
  CROWDSEC_MACHINE_PASSWORD: z.string().optional(),

  // Websites die klanten met ZekerFlex bouwen, op hun eigen domein (lib/sites/domain.ts):
  // de adressen die de klant in zijn DNS zet, en waar we na het koppelen controleren
  // of Caddy het certificaat voor dat domein heeft (op de VPS: de caddy-container).
  SITES_IPV4: z.string().default("37.97.226.24"),
  SITES_IPV6: z.string().default("2a01:7c8:fffd:26f:5054:ff:fe08:a3eb"),
  SITES_TLS_PROBE: z.string().default("caddy:443"),

  // KVKBase - Dutch Handelsregister company data & VAT validation.
  KVKBASE_API_URL: z.string().url().default("https://api.kvkbase.nl"),
  KVKBASE_API_KEY: z.string().optional(),

  // Browser-werker voor de bronnen (deploy/scraper, lib/bronnen/scraper.ts): Playwright in
  // een eigen container op het interne netwerk. Zonder token staat hij uit.
  SCRAPER_URL: z.string().url().default("http://scraper:4300"),
  SCRAPER_TOKEN: z.string().min(16).optional(),

  // Metabase (rapportages, lib/bi): de container op het interne netwerk, het publieke adres
  // voor de ingebedde dashboards (via Caddy), en de beheerder die ZekerFlex zelf aanmaakt.
  METABASE_URL: z.string().url().optional(),
  METABASE_PUBLIC_URL: z.string().url().optional(),
  METABASE_ADMIN_EMAIL: z.string().email().default("beheer@zekerflex.com"),
  METABASE_ADMIN_PASSWORD: z.string().min(12).optional(),
  METABASE_DB_HOST: z.string().default("postgres"),
  METABASE_DB_NAME: z.string().default("zekerflex"),

  // Kennisbank (Outline, lib/kennisbank) en "Inloggen met ZekerFlex" (lib/oidc): de container
  // op het interne netwerk, het publieke adres via Caddy, en het client-geheim van Outline
  // (door de uitrol aangemaakt, deploy/scripts/env-aanvullen.sh).
  OUTLINE_URL: z.string().url().optional(),
  OUTLINE_PUBLIC_URL: z.string().url().optional(),
  OIDC_OUTLINE_SECRET: z.string().min(16).optional(),
  // "Inloggen met ZekerFlex" voor de eigen side-apps (shop, eten, go, boodschappen):
  // elk een eigen client-geheim; leeg = die dienst mag (nog) niet inloggen.
  OIDC_SHOP_SECRET: z.string().min(16).optional(),
  OIDC_ETEN_SECRET: z.string().min(16).optional(),
  OIDC_GO_SECRET: z.string().min(16).optional(),
  OIDC_BOODSCHAPPEN_SECRET: z.string().min(16).optional(),

  // Eén-klik-beheer vanuit "Onze apps": gedeeld geheim om een kort kaartje te ondertekenen waarmee de beheerder
  // zonder opnieuw een code te typen in het beheer van een losse app komt. Leeg = die knoppen blijven directe links.
  BEHEER_SSO_SECRET: z.string().min(16).optional(),

  // Didit - KYC / identity verification.
  DIDIT_BASE_URL: z.string().url().default("https://verification.didit.me"),
  DIDIT_API_KEY: z.string().optional(),
  DIDIT_WEBHOOK_SECRET: z.string().optional(),
  DIDIT_WORKFLOW_ID: z.string().optional(),
  DIDIT_CALLBACK_URL: z.string().url().optional(),

  DBA_MAX_HOURS_PER_CLIENT: z.coerce.number().positive().default(1200),
  DBA_WARN_HOURS_PER_CLIENT: z.coerce.number().positive().default(900),
  DBA_MAX_CONSECUTIVE_WEEKS: z.coerce.number().positive().default(26),
  DBA_MAX_CLIENT_REVENUE_SHARE: z.coerce.number().min(0).max(1).default(0.7),

  // Employer platform fee: a flat amount per billable hour (NOT a % of gross).
  PLATFORM_FEE_PER_HOUR_CENTS: z.coerce.number().int().min(0).default(350),
  // Uitzendkracht track: the employer is billed gross wage + this markup (covers
  // werkgeverslasten — vakantiegeld, premies — that ZekerFlex pays as legal
  // employer, plus margin). Adjustable without a code change.
  UITZEND_MARKUP_RATE: z.coerce.number().min(0).default(0.35),
  // De ondergrens van het uurtarief van een klus: alleen tegen typfouten (26 dec 2026: geen minimum van ZekerFlex meer, het
  // bedrijf kiest zelf; was 1650). Een uitzendklus volgt het wettelijk minimumloon (lib/shifts/uurtarief.ts).
  MIN_SHIFT_RATE_CENTS: z.coerce.number().int().min(0).default(UURTARIEF_VLOER_CENTS),
  // Legacy percentage fee — kept for old invoices / config; per-hour is authoritative.
  PLATFORM_FEE_RATE: z.coerce.number().min(0).max(1).default(0.08),
  VAT_RATE_STANDARD: z.coerce.number().min(0).max(1).default(0.21),

  // Freelancer "laat sneller uitbetalen" fees, withheld from their payout.
  PAYOUT_INSTANT_FEE_RATE: z.coerce.number().min(0).max(1).default(0.04), // bij uren-goedkeuring
  PAYOUT_3DAY_FEE_RATE: z.coerce.number().min(0).max(1).default(0.02), // binnen 3 werkdagen
  // "wachten tot opdrachtgever betaalt" = 0%, binnen 30 dagen
  // Voorschot: fee on the advanced amount, settled against the next payout.
  ADVANCE_FEE_RATE: z.coerce.number().min(0).max(1).default(0.03),
  ADVANCE_MAX_RATE_OF_PENDING: z.coerce.number().min(0).max(1).default(0.8),
  // Uitzendkracht "instant advance payout": share of the expected GROSS wage
  // paid out within ~1 min on timesheet approval, reconciled by the weekly
  // payroll run. Kept conservatively below the expected net so reconciliation
  // never goes negative.
  PAYROLL_ADVANCE_RATE_OF_GROSS: z.coerce.number().min(0).max(0.8).default(0.5),
});

/**
 * A hosting dashboard (Vercel included) commonly stores an "unset" variable
 * as an empty string rather than omitting the key. zod's `.default()` only
 * kicks in for `undefined`, so a blank value would otherwise fail `.url()`,
 * enum, and `.coerce.number()` checks instead of falling back. Normalise
 * blanks to `undefined` before validation so declared defaults actually apply.
 */
function blankToUndefined(env: NodeJS.ProcessEnv): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(env)) {
    out[key] = value === "" ? undefined : value;
  }
  return out;
}

function loadEnv() {
  const parsed = schema.safeParse(blankToUndefined(process.env));
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return parsed.data;
}

export const env = loadEnv();
export type Env = z.infer<typeof schema>;
