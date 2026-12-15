# ZekerFlex Eten voor iPhone

De app van ZekerFlex Eten: een eigen venster om https://eten.zekerflex.com (eten bestellen bij zaken uit de buurt, voor klanten, restaurants en bezorgers).

- Naam onder het icoon: "ZF Eten". Bundel-ID `com.zekerflex.eten`, iOS 16+, alleen iPhone.
- Bouwen: Codemagic-workflow `ios-eten`, gestart door een git-tag `eten-<versie>` (XcodeGen maakt het Xcode-project uit `project.yml`). Alleen uploaden naar TestFlight; indienen bij de App Store doet de eigenaar.
- Ondertekenen: het App Store-profiel `ondertekenen/ZekerFlex_Eten_App_Store.mobileprovision` (uuid bda8d688-85a0-4b82-845b-e5c88fd42de6, geldig tot 10 november 2027), met het distributiecertificaat dat in Codemagic staat. Een profiel is geen geheim; certificaat en sleutels staan niet in de repo.
- Wat de app zelf doet: alleen pagina's van eten.zekerflex.com blijven in de app. Links naar buiten (de betaalpagina van Stripe, bellen, e-mail, kaarten, zekerflex.com) gaan naar Safari of de juiste app. Terug vegen vanaf de rand werkt. Een eigen scherm bij geen verbinding, en omlaag trekken laadt de pagina opnieuw.
- Toestemmingen (teksten in `ZekerEten/Info.plist`, in het Nederlands): locatie bij gebruik (de bezorger laat de klant zien waar hij is; de klantkant zoekt nu op postcode en gebruikt geen locatie, dus de tekst belooft niets meer dan de site doet), camera en fotobibliotheek (foto's van gerechten, beoordelingen, klachten en bezorgingen). De app vraagt bij het openen nergens om; iPhone vraagt het pas als een pagina het nodig heeft. Er is geen microfoon en geen achtergrondlocatie.
- Icoon: `ZekerEten/Assets.xcassets/AppIcon.appiconset/icon-1024.png` (1024x1024, zonder doorzichtigheid), gemaakt uit `Documents\app-iconen\merken\eten.svg`.
- Uit te proberen op een echte iPhone (hier is geen Mac): foto kiezen en maken op het formulier voor een gerecht, het locatieverzoek bij de bezorger (op de bezorgerspagina), een Stripe-betaalpagina die in Safari opent.
