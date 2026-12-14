# ZekerFlex Bezorger voor iPhone

De app voor inpakkers en bezorgers van Zeker Boodschappen (boodschappen.zekerflex.com/werk).
Bundel-ID `com.zekerflex.bezorger`, iOS 16+, alleen iPhone.

- Bouwen: Codemagic, workflow `ios-bezorger`, met een git-tag `bezorger-<versie>`.
- Ondertekenen: het distributiecertificaat staat in Codemagic; het profiel staat in `ondertekenen/` (geen geheim).
- Wat de app zelf doet: de plek van de iPhone voor de route en het volgen door de klant, het scherm blijft aan,
  links naar bellen, WhatsApp en een kaarten-app gaan naar het systeem, een eigen scherm bij geen verbinding.
- Tap to Pay (pas tegen de iPhone van de bezorger): `ZekerBezorger/PinBrug.swift` met Stripe Terminal 6.2.0
  (Swift-pakket, zie `project.yml`). De werkpagina vraagt erom via `window.webkit.messageHandlers.tapToPay`
  met alleen het bestel-id; het bedrag komt van de server (`/api/werk/tap/...`). De pagina ziet aan
  `window.zbApp.tapToPay` of de brug er is. Het recht van Apple staat in `ZekerBezorger.entitlements`;
  `ZB_TAP_TO_PAY` in `project.yml` zet het aan of uit. De QR-code blijft altijd bestaan.
