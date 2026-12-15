# ZekerFlex Shop voor iPhone

De app van ZekerFlex Shop: een eigen venster om https://shop.zekerflex.com (de webshop van ZekerFlex, voor klanten en voor verkopers met een eigen webshop).

- Naam onder het icoon: "ZF Shop". Bundel-ID `com.zekerflex.shop`, iOS 16+, alleen iPhone.
- Bouwen: Codemagic-workflow `ios-shop`, gestart door een git-tag `shop-<versie>` (XcodeGen maakt het Xcode-project uit `project.yml`). Alleen uploaden naar TestFlight; indienen bij de App Store doet de eigenaar als de app getest is.
- Ondertekenen: het App Store-profiel `ondertekenen/ZekerFlex_Shop_App_Store.mobileprovision` (uuid 69daa8ea-44fa-444a-a02c-593828ae062a, geldig tot 10 november 2027), met hetzelfde distributiecertificaat als de andere apps.
- Wat de app zelf doet: alleen pagina's van shop.zekerflex.com blijven in de app. Links naar buiten (de betaalpagina van Stripe, bellen, e-mail, zekerflex.com) gaan naar Safari of de juiste app. Zonder verbinding toont de app een eigen scherm met "Opnieuw proberen".
- Toestemmingen (teksten in `ZekerShop/Info.plist`, in het Nederlands): alleen camera en fotobibliotheek, voor een productfoto van een verkoper, een retour of een beoordeling. De shop gebruikt geen locatie, dus de app vraagt daar niet om.
- Icoon: `ZekerShop/Assets.xcassets/AppIcon.appiconset/icon-1024.png` (1024x1024, zonder doorzichtigheid), gemaakt uit `Documents\app-iconen\merken\shop.svg` (het icoon van de shop zelf, public/app/icoon.svg).
