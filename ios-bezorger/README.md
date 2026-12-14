# ZekerFlex Bezorger voor iPhone

De app voor inpakkers en bezorgers van Zeker Boodschappen (boodschappen.zekerflex.com/werk).
Bundel-ID `com.zekerflex.bezorger`, iOS 16+, alleen iPhone.

- Bouwen: Codemagic, workflow `ios-bezorger`, met een git-tag `bezorger-<versie>`.
- Ondertekenen: het distributiecertificaat staat in Codemagic; het profiel staat in `ondertekenen/` (geen geheim).
- Wat de app zelf doet: de plek van de iPhone voor de route en het volgen door de klant, het scherm blijft aan,
  links naar bellen, WhatsApp en een kaarten-app gaan naar het systeem, een eigen scherm bij geen verbinding.
- Nog niet: Tap to Pay (pas tegen de iPhone van de bezorger). Dat vraagt een recht van Apple
  (Tap to Pay on iPhone) en de Stripe Terminal-bibliotheek; tot dan betaalt de klant met de QR-code.
