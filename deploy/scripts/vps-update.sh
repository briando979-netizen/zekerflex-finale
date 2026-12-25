#!/usr/bin/env bash
# Werkt de draaiende VPS-installatie (docker-compose.vps.yml) bij met de code die
# net in ~/zekerflex is uitgepakt. Draai met nohup, zodat een verbroken ssh de
# update niet raakt:
#   nohup bash ~/zekerflex/deploy/scripts/vps-update.sh > /tmp/zf-deploy.log 2>&1 &
# Een mislukte build laat de draaiende container met rust; de vorige versie
# blijft als zekerflex-app:rollback staan. Eerste installatie: deploy-vps.sh.
# ZF_MIGREER=1 past wachtende database-wijzigingen toe na de build en vóór de start.
# De Admin-knop "Live zetten" (deploy/bouwer/zf-live.py) gebruikt dit script ook.
cd "$(dirname "$0")/../.." || { echo "DEPLOY_EXIT=2"; exit 2; }
C="docker compose -f docker-compose.vps.yml --env-file .env.production"
# Eén uitrol tegelijk: sessies en de Admin-knop delen deze vergrendeling, een tweede
# stopt meteen. zf-live.py houdt hem zelf al vast en zet dan ZF_DEPLOY_LOCKED. De
# Bouwer ziet hem (alleen-lezen mount) en wacht met zware stappen tot de uitrol klaar is.
mkdir -p .zf-slot
if [ -z "${ZF_DEPLOY_LOCKED:-}" ]; then
  exec 9>.zf-slot/deploy.lock
  flock -n 9 || { echo "DEPLOY_BEZIG: er loopt al een uitrol, probeer het straks opnieuw"; echo "DEPLOY_EXIT=3"; exit 3; }
fi
# geheimen die alleen op deze server hoeven te bestaan (browser-werker, kennisbank, Metabase): één keer
# maken. Met sudo: .env.production is van root (600) en moet dat blijven.
sudo bash deploy/scripts/env-aanvullen.sh .env.production
# De terugzetversie (zekerflex-app:rollback) is de versie die vóór deze uitrol draaide. Hij wordt pas ná het
# bouwen en migreren vastgelegd, en alleen als de app echt veranderde. Eerst gebeurde het meteen vóór het bouwen: een
# uitrol die hetzelfde image oplevert (zelfde code opnieuw, of alleen wijzigingen buiten de app) overschreef zo de
# echte vorige versie met de draaiende, en "Vorige versie terugzetten" deed dan niets (13 nov: rollback == latest).
# Deze Docker gebruikt de containerd-opslag: een image zonder naam bestaat dan niet meer. De draaiende versie houden
# we daarom vast met een tijdelijke naam (zekerflex-app:voor-uitrol) en taggen nooit op id (de eerste poging, via het id,
# faalde live met "No such image").
# --- rollback-vastleggen begin ---
VOOR_UITROL=""
# vóór het bouwen: de draaiende versie een tijdelijke naam geven
voor_uitrol_vastleggen() {
  if sudo docker tag zekerflex-app:latest zekerflex-app:voor-uitrol 2>/dev/null; then VOOR_UITROL=1; else VOOR_UITROL=""; fi
  return 0
}
# alleen de tijdelijke naam weghalen (nooit het image zelf: dat houdt zijn andere naam, latest of rollback)
voor_uitrol_weg() {
  if [ -n "$VOOR_UITROL" ]; then sudo docker rmi zekerflex-app:voor-uitrol > /dev/null 2>&1; VOOR_UITROL=""; fi
  return 0
}
# na het bouwen en migreren: is de app echt veranderd, dan wordt de draaiende versie van vóór de uitrol de terugzetversie
rollback_vastleggen() {
  local voor nieuw
  [ -n "$VOOR_UITROL" ] || return 0
  voor=$(sudo docker image inspect -f '{{.Id}}' zekerflex-app:voor-uitrol 2>/dev/null || true)
  nieuw=$(sudo docker image inspect -f '{{.Id}}' zekerflex-app:latest 2>/dev/null || true)
  if [ -n "$voor" ] && [ -n "$nieuw" ] && [ "$nieuw" != "$voor" ]; then
    sudo docker tag zekerflex-app:voor-uitrol zekerflex-app:rollback && echo "rollback: de vorige versie is bewaard"
  else
    echo "rollback: de app is niet veranderd, de bewaarde vorige versie blijft staan"
  fi
  return 0
}
# bij een mislukte migratie: de draaiende versie weer als latest; de terugzetversie is dan nog niet aangeraakt
migratie_mislukt_herstel() {
  if [ -n "$VOOR_UITROL" ]; then
    sudo docker tag zekerflex-app:voor-uitrol zekerflex-app:latest
  else
    sudo docker tag zekerflex-app:rollback zekerflex-app:latest
  fi
}
# --- rollback-vastleggen eind ---
voor_uitrol_vastleggen
# Het eigen taalmodel (Ollama, ±3,5 GB met gemma3:4b + granite-embedding) en de build (±4 GB) pasten
# samen niet in de 8 GB van deze server: op 7 nov liep de load naar 138 en was de site 20 minuten
# weg. Sinds de upgrade naar 16 GB (7 nov) blijft Ollama draaien (dan blijft de AI-chat werken tijdens
# een uitrol); alleen als er vóór het bouwen minder dan 6 GB vrij is, staat hij stil en start hij aan
# het eind weer, ook als het bouwen mislukt (trap). Het model laadt daarna vanzelf (cron ai/warm).
# Sinds 17 nov telt ook het vrije wisselgeheugen mee: vier uitrollen draaiden die dag met een vol wisselgeheugen
# (4095/4095 MB, vooral stille diensten: whisper, metabase, ollama, valhalla). Er was ±8 GB vrij, dus Ollama bleef
# aan, maar tijdens het bouwen zakte het vrije geheugen naar 2,3 GB. Zonder vrij wisselgeheugen is er dan geen uitwijk
# meer en doodt de kernel een proces (postgres of de app) in plaats van traag te worden. Daarom staat Ollama ook stil
# als vrij geheugen en vrij wisselgeheugen samen onder 9 GB zitten: een build vraagt ±5,7 GB extra, de rest is marge.
# Bijdiensten (25 dec 2026, eigenaar: "ja"): op 22 dec liet de eigenaar ze stoppen (server naar 8,7 GB, kosten omlaag), maar
# de regel `up -d` hieronder zette ze bij elke uitrol weer aan. Daarna was er te weinig geheugen vrij en wachtte de volgende
# Auto-uitrol ("Te weinig vrij geheugen om te bouwen"). Een uitrol houdt ze nu alleen bij (nieuwe mem_limit of omgeving) als
# ze vóór de uitrol al draaiden. Weer aanzetten: `sudo docker start zekerflex-<naam>-1`; de volgende uitrol neemt hem dan mee.
# --- bijdiensten begin ---
BIJDIENSTEN=""
for d in coturn headscale vpn-uitgang metabase outline whisper forgejo ollama; do
  if sudo docker ps --format '{{.Names}}' | grep -qx "zekerflex-$d-1"; then BIJDIENSTEN="$BIJDIENSTEN $d"; fi
done
echo "bijdiensten die draaien:${BIJDIENSTEN:- geen}"
bijdienst_aan() { case " $BIJDIENSTEN " in *" $1 "*) return 0 ;; esac; return 1; }
# --- bijdiensten eind ---
OLLAMA_WAS_AAN=""
VRIJ_MB=$(awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo)
WISSEL_VRIJ_MB=$(awk '/SwapFree/ {print int($2/1024)}' /proc/meminfo)
echo "geheugen vrij vóór het bouwen: ${VRIJ_MB} MB, wisselgeheugen vrij: ${WISSEL_VRIJ_MB:-0} MB"
if { [ "${VRIJ_MB:-0}" -lt 6144 ] || [ $(( ${VRIJ_MB:-0} + ${WISSEL_VRIJ_MB:-0} )) -lt 9216 ]; } && sudo docker ps --format '{{.Names}}' | grep -qx zekerflex-ollama-1; then
  OLLAMA_WAS_AAN=1
  sudo docker stop -t 10 zekerflex-ollama-1 > /dev/null && echo "ollama: stil tijdens het bouwen"
fi
ollama_terug() {
  if [ -n "$OLLAMA_WAS_AAN" ]; then sudo docker start zekerflex-ollama-1 > /dev/null 2>&1 && echo "ollama: weer gestart"; fi
}
trap 'ollama_terug; voor_uitrol_weg' EXIT
for i in 1 2 3; do
  if sudo $C build app; then
    # Migreren met de Prisma uit het nieuwe image, vóór de nieuwe app start. Mislukt
    # dat, dan blijft de oude app draaien en wijst latest weer naar de vorige versie.
    if [ -n "${ZF_MIGREER:-}" ]; then
      if ! sudo $C run --rm --no-deps -T app node node_modules/prisma/build/index.js migrate deploy; then
        migratie_mislukt_herstel
        echo "MIGRATIE_MISLUKT: de vorige versie blijft draaien"
        echo "DEPLOY_EXIT=5"
        exit 5
      fi
    fi
    rollback_vastleggen
    # de back-updienst heeft een eigen klein image (postgres + scp/curl): gecacht, seconden
    sudo $C build -q backup > /dev/null 2>&1 || echo "backup: image bouwen mislukt, het oude blijft"
    # eigen databases voor Metabase en Outline (bestaan ze al, dan gebeurt er niets)
    bash deploy/scripts/databases-aanmaken.sh
    # crowdsec: de aanvalsbescherming (deploy/crowdsec) gaat mee in elke uitrol; de
    # firewall-bouncer op de host haalt de blokkades bij hem op en hoeft niet mee
    # de bijdiensten (forgejo, de eigen Git-server; ollama; metabase; …) alleen als ze vóór de uitrol draaiden (BIJDIENSTEN,
    # 25 dec 2026). Zo maakt een nieuwe mem_limit of omgeving ze opnieuw aan (18 nov: ollama 5632m → 6656m); was ollama voor
    # het bouwen gestopt, dan start hij hier weer (de trap `ollama_terug` doet dan niets meer)
    # shellcheck disable=SC2086 # BIJDIENSTEN is bewust een lijst met spaties
    sudo $C up -d app backup crowdsec $BIJDIENSTEN
    # de WhatsApp-brug (deploy/whatsapp-brug, eigen compose-bestand): alleen als hij is ingericht (sleutel in
    # .env.production); bouwen is gecacht en een mislukte build laat de oude draaien
    if sudo grep -q '^WHATSAPP_BRUG_TOKEN=' .env.production 2>/dev/null; then
      sudo docker compose -f docker-compose.vps.yml -f docker-compose.whatsapp.yml --env-file .env.production up -d --build whatsapp-brug > /dev/null 2>&1 || echo "whatsapp-brug: bouwen of starten mislukt, de oude blijft"
    fi
    # de browser-werker (deploy/scraper): eigen image, gecacht; een mislukte build laat de oude draaien
    sudo $C build -q scraper > /dev/null 2>&1 && sudo $C up -d scraper || echo "scraper: image bouwen mislukt, de oude blijft (of hij staat nog uit)"
    # de routeplanner (deploy/route): pas als zijn tegels gebouwd zijn (haal-route.sh); zonder
    # tegels zou hij blijven herstarten. Mislukt het, dan rekent de app de reistijd zelf uit.
    if [ -s route-data/actief/valhalla_tiles.tar ]; then
      sudo $C up -d routes || echo "routes: starten mislukt, de app rekent de reistijd zelf uit"
    fi
    # coturn leest zijn opstartscript via een bind-mount en tar vervangt dat bestand
    # (nieuwe inode): alleen bij een gewijzigd script opnieuw aanmaken. Niet altijd,
    # want lopende gesprekken via de relay vallen dan even weg. Alleen als coturn draait (25 dec 2026): bij een gestopte
    # coturn leest exec niets, lijkt het script dus altijd gewijzigd en zette dit blok hem bij elke uitrol weer aan.
    if bijdienst_aan coturn && [ "$(sudo docker exec zekerflex-coturn-1 cat /zf-turn.sh 2>/dev/null | sha256sum)" != "$(sha256sum < deploy/coturn/entrypoint.sh)" ]; then
      sudo $C up -d --force-recreate coturn
    fi
    # De Bouwer (AI-programmeur, deploy/bouwer/werker) leest zijn code via een map-mount:
    # alleen herstarten als die code veranderde, want een herstart breekt lopend werk af.
    if [ -f deploy/bouwer/werker/server.mjs ]; then
      # gecachte build (seconden): alleen echt werk als deploy/bouwer/werker/Dockerfile veranderde,
      # anders bleef een gewijzigd image stil hangen; een nieuw image maakt de container opnieuw
      sudo $C build -q bouwer > /dev/null 2>&1 || echo "bouwer: image bouwen mislukt, het oude blijft"
      sudo $C up -d bouwer
      # zonder \r: een archief van een Windows-pc heeft CRLF, de live-zetter LF; dezelfde code
      BOUWER_HASH="$(cat deploy/bouwer/werker/*.mjs | tr -d '\r' | sha256sum)"
      if [ "$BOUWER_HASH" != "$(cat .zf-bouwer.hash 2>/dev/null)" ]; then
        sudo $C restart bouwer && echo "$BOUWER_HASH" > .zf-bouwer.hash
      fi
    fi
    # De live-zetter (deploy/bouwer/zf-live.py) laadt nieuwe code pas bij een herstart. Na een
    # uitrol via de knop doet hij dat zelf; bij een handmatige uitrol doet dit script het, als
    # zijn code veranderde. Nooit als dit script ín de live-zetter draait (ouderproces), want
    # dan zou hij zichzelf midden in de uitrol afbreken.
    if systemctl is-active -q zf-live 2>/dev/null && ! ps -o args= -p "$PPID" 2>/dev/null | grep -q "zf-live.py"; then
      LIVE_HASH="$(tr -d '\r' < deploy/bouwer/zf-live.py | sha256sum)"
      if [ "$LIVE_HASH" != "$(cat .zf-live.hash 2>/dev/null)" ]; then
        sudo systemctl restart zf-live && echo "$LIVE_HASH" > .zf-live.hash && echo "live-zetter: nieuwe versie geladen"
      fi
    fi
    # de crontab wordt bij het starten gemaakt: herstarten neemt nieuwe taken mee
    sudo $C restart cron
    # Caddy: eerst de nieuwe Caddyfile valideren in een losse container, want een
    # kapotte Caddyfile legt de hele site plat. Pas dan (her)maken als de compose-
    # instellingen veranderden, en herladen zonder onderbreking (de map-mount laat
    # de draaiende caddy de nieuwe versie zien). Ongeldig = de vorige blijft actief.
    if sudo $C run --rm --no-deps -T caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile > /tmp/zf-caddy-validate.log 2>&1; then
      sudo $C up -d caddy
      if sudo docker exec zekerflex-caddy-1 caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile > /tmp/zf-caddy-reload.log 2>&1; then
        echo "caddy: Caddyfile actief"
      else
        echo "CADDY_HERLADEN_MISLUKT: de vorige Caddyfile blijft actief"; tail -3 /tmp/zf-caddy-reload.log
      fi
    else
      echo "CADDY_ONGELDIG: de vorige Caddyfile blijft actief"; tail -3 /tmp/zf-caddy-validate.log
    fi
    # Elke build laat ~1,7 GB cache achter. BuildKit markeert die als "gedeeld",
    # en een gewone prune (ook met until=72h of --keep-storage) slaat die over:
    # op 3 nov 2026 stond de schijf zo op 89% (68 GB cache). Daarom -a: alle
    # cache die 20 minuten niet gebruikt is gaat weg; wat deze build net gebruikte
    # (npm ci) blijft. Getagde images (latest + rollback) blijven staan.
    # Eerst was dat 2 uur, maar met uitrollen om de 10-20 minuten werd cache nooit
    # zo oud: dezelfde avond weer 94% (59 GB). Blijft de schijf daarna op 85% of
    # hoger, dan gaat alle buildcache weg (de volgende build duurt dan wat langer).
    sudo docker image prune -f > /dev/null
    sudo docker builder prune -af --filter until=20m > /dev/null 2>&1
    if [ "$(df --output=pcent / | tail -n 1 | tr -dc '0-9')" -ge 85 ]; then
      sudo docker builder prune -af > /dev/null 2>&1
    fi
    echo "DEPLOY_EXIT=0 (poging $i)"
    exit 0
  fi
  echo "build mislukt, poging $i"
  sleep 20
done
echo "DEPLOY_EXIT=1"
exit 1
