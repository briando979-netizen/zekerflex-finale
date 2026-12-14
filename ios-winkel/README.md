# ZekerFlex Boodschappen voor iPhone

De klanten-app van Zeker Boodschappen: een eigen venster om https://boodschappen.zekerflex.com (de winkel).

- Bundel-ID: `com.zekerflex.boodschappen`
- Bouwen: Codemagic-workflow `ios-winkel` (XcodeGen maakt het Xcode-project uit `project.yml`).
- Ondertekenen: het App Store-profiel in `ondertekenen/` (geldig tot 10 november 2027), met het certificaat van de ZekerFlex-app.
- De app vraagt bij het openen niet om je locatie en houdt het scherm niet aan (dat doet alleen de bezorgers-app).
