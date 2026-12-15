# ZekerFlex Go voor iPhone

De app van ZekerFlex Go: een eigen venster om https://go.zekerflex.com (rit, huren en parkeren: taxi, deelvoertuigen en parkeerplekken, voor klanten, chauffeurs, verhuurders en monteurs).

- Naam onder het icoon: "ZF Go". Bundel-ID `com.zekerflex.go`, iOS 16+, alleen iPhone.
- Bouwen: Codemagic-workflow `ios-go`, gestart door een git-tag `go-<versie>` (XcodeGen maakt het Xcode-project uit `project.yml`). Alleen uploaden naar TestFlight; indienen bij de App Store doet de eigenaar.
- Ondertekenen: het App Store-profiel `ondertekenen/ZekerFlex_Go_App_Store.mobileprovision` (uuid 61a1f2fd-31bf-4b5a-b1fa-c5818ab789b7, geldig tot 10 november 2027), met het distributiecertificaat dat in Codemagic staat. Een profiel is geen geheim; certificaat en sleutels staan niet in de repo.
- Wat de app zelf doet: alleen pagina's van go.zekerflex.com blijven in de app. Links naar buiten (de betaalpagina van Stripe, bellen, e-mail, kaarten, zekerflex.com) gaan naar Safari of de juiste app. Terug vegen vanaf de rand werkt. Een eigen scherm bij geen verbinding, en omlaag trekken laadt de pagina opnieuw. De eigen site mag de camera gebruiken zonder dat de app het elke keer opnieuw vraagt (iPhone vraagt het de eerste keer zelf); de microfoon blijft geweigerd.
- Toestemmingen (teksten in `ZekerGo/Info.plist`, in het Nederlands): locatie bij gebruik (voertuigen, parkeerplekken en de taxi op de kaart, de rit van een chauffeur), camera en fotobibliotheek (schadefoto's, documenten van chauffeurs, de monteur-app). De app vraagt bij het openen nergens om; iPhone vraagt het pas als een pagina het nodig heeft. Er is geen microfoon en geen achtergrondlocatie.
- Icoon: `ZekerGo/Assets.xcassets/AppIcon.appiconset/icon-1024.png` (1024x1024, zonder doorzichtigheid), gemaakt uit `Documents\app-iconen\merken\go.svg`.
- Uit te proberen op een echte iPhone (hier is geen Mac): het locatieverzoek op de kaart, foto's van een voertuig en een document, een Stripe-betaalpagina die in Safari opent.
