import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/marketing/LegalPage";
import { canonical } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Privacybeleid",
  description: "Hoe ZekerFlex met je persoonsgegevens omgaat: wat we bewaren en waarom, hoe lang, met wie we ze delen en welke rechten je hebt.",
  ...canonical("/privacy", { title: "Privacybeleid" }),
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacybeleid"
      updated="17 december 2026"
      intro="In dit privacybeleid leggen we uit welke gegevens Zekerflex, Inc. ('ZekerFlex') verzamelt als je onze website of app gebruikt of je inschrijft, waarom we die nodig hebben, met wie we ze delen en hoe lang we ze bewaren. We volgen de AVG. Door onze diensten te gebruiken ga je akkoord met dit beleid. Dit beleid kan wijzigen; deze versie geldt sinds 17 december 2026 (toen kwam de video-opname bij de identiteitscontrole erbij; zie 'Video-opname bij de identiteitscontrole')."
      note={
        <>
          Vragen of een verzoek over je gegevens? Mail{" "}
          <a href="mailto:privacy@zekerflex.com" className="text-brand-600 underline">
            privacy@zekerflex.com
          </a>
          . Sommige gegevens pas je zelf aan in je account.
        </>
      }
    >
      <LegalSection
        heading="Wat doen we met jouw gegevens?"
        body="We verwerken persoonsgegevens om onze diensten te laten werken: je profiel tonen, het platform veilig houden, het gebruik analyseren en aan wettelijke verplichtingen voldoen. Afhankelijk van je rol kunnen we de volgende gegevens verwerken:"
        list={[
          "Naam, adres en woonplaats",
          "Geboortedatum, geslacht, nationaliteit en burgerlijke staat",
          "E-mailadres en telefoonnummer",
          "Burgerservicenummer (BSN)",
          "Kopie identiteitsbewijs en profielfoto",
          "Video-opname (beeld en geluid) van de identiteitscontrole",
          "CV, diploma's en informatie over opleidingen",
          "Arbeidsverleden, beschikbaarheid en verlof",
          "Bankrekeningnummer",
          "IP-adres",
        ]}
      />
      <LegalSection
        heading="De ZekerFlex-app voor Android en iPhone"
        body="De apps (Android via Google Play, pakket com.zekerflex.app; iPhone via de App Store, bundel com.zekerflex.app) openen het ZekerFlex-platform; ze verzamelen dezelfde gegevens als de website en niets extra's op de achtergrond. De app vraagt alleen om toestemming op het moment dat je een functie gebruikt, en je kunt elke toestemming weigeren of later intrekken in de instellingen van je telefoon:"
        list={[
          "Camera — om je identiteitsbewijs, selfie of certificaat te fotograferen tijdens verificatie. Foto's worden alleen geüpload als jij ze verstuurt. Tijdens de ID-controle nemen we ook een video op, zie 'Video-opname bij de identiteitscontrole'.",
          "Locatie — om in en uit te checken op een klus (GPS-check) en klussen bij jou in de buurt te tonen. Alleen tijdens gebruik, nooit op de achtergrond.",
          "Meldingen — voor nieuwe klussen, chatberichten, oproepen en goedgekeurde uren.",
          "Microfoon — als je een spraak- of video-oproep start in de chat, en tijdens de ID-controle voor het geluid van de video-opname (zie 'Video-opname bij de identiteitscontrole'). Weiger je de microfoon, dan gaat de ID-controle gewoon door.",
          "NFC — alleen als je tijdens je verificatie de chip van je ID-kaart of paspoort leest. De app leest dan de gegevens die ook in de leesregels onderaan je document staan (naam, documentnummer, nationaliteit, geboortedatum, geslacht en vervaldatum; bij een Nederlands document ook het BSN) en het echtheidszegel, nooit de pasfoto. We gebruiken die gegevens alleen voor de controle, wissen ze daarna en bewaren alleen de uitkomst; het BSN slaan we nooit op.",
        ]}
      />
      <LegalSection
        body="De app bevat geen advertenties en geen tracking-SDK's van derden, en we verkopen geen gegevens. Je account laten verwijderen doe je met een mail aan privacy@zekerflex.com, vanaf het e-mailadres van je account; we handelen dat binnen een maand af. Losse gegevens laten verwijderen zonder je account op te heffen via zekerflex.com/gegevens-verwijderen."
      />
      <LegalSection
        body="We verwerken deze gegevens om de diensten uit te voeren, op grond van ons gerechtvaardigd belang, omdat we een overeenkomst met je aangaan, omdat je toestemming hebt gegeven, of omdat het onze wettelijke verplichting is."
      />
      <LegalSection
        heading="Werken via een UBD-formulier"
        body="Wil je werken zonder btw-id, dan vragen we je BSN. Dat is nodig zodat de opdrachtgever een UBD-formulier voor de Belastingdienst kan invullen. ZekerFlex verwerkt deze gegevens als verwerker en deelt ze één keer per jaar, via de beveiligde ZekerFlex-omgeving, met de opdrachtgevers waarvoor je hebt gewerkt."
      />
      <LegalSection
        heading="Contactgegevens na een inplanning"
        body="Wordt een flexwerker ingepland voor een klus, dan deelt ZekerFlex zijn of haar telefoonnummer en e-mailadres met de opdrachtgever. Dat is nodig zodat opdrachtgever en flexwerker elkaar kunnen bereiken over praktische zaken rond de klus. De contactgegevens zijn zichtbaar voor de opdrachtgever tijdens de klus en tot 14 dagen na afloop. Daarna worden ze weer verborgen. De flexwerker ziet bij het reageren op een klus altijd een melding dat zijn of haar contactgegevens op deze manier worden gedeeld."
      />
      <LegalSection
        heading="Koppeling met roostersoftware van de opdrachtgever"
        body="Een opdrachtgever kan zijn roostersoftware (zoals Shiftbase) aan ZekerFlex koppelen. ZekerFlex haalt dan alleen de open diensten op die in dat rooster nog niemand hebben, met hun vestiging, functie, datum en tijden; gegevens over het eigen personeel van de opdrachtgever halen we niet op. Neem je zo'n klus aan, dan zet ZekerFlex je naam op de dienst in het rooster van die opdrachtgever, en na goedkeuring je gewerkte uren. Dat is nodig om de klus uit te voeren (uitvoering van de overeenkomst). Je e-mailadres, telefoonnummer, BSN en andere gegevens gaan niet naar het rooster. Wat in het rooster staat, valt onder de opdrachtgever en zijn roostersoftware. Ontkoppelt de opdrachtgever, dan wist ZekerFlex meteen de sleutel en haalt niets meer op."
      />
      <LegalSection
        heading="Contact met opdrachtgevers"
        body="We houden klantcontacten bij in onze eigen software. Meldt een opdrachtgever zich aan, dan gaat die akkoord met onze gebruiksvoorwaarden en wordt de contactpersoon toegevoegd aan ons systeem. We verwerken daarbij alleen naam, e-mailadres en telefoonnummer, om uitvoering te geven aan de gebruiksovereenkomst."
      />
      <LegalSection
        heading="Nieuwsbrief"
        body="Je kunt je aanmelden voor onze nieuwsbrief. We verwerken daarvoor je e-mailadres op basis van jouw toestemming (dubbele opt-in). Je meldt je op elk moment af via de link onderaan elke nieuwsbrief."
      />
      <LegalSection
        heading="De community"
        body="Op zekerflex.com/community kun je met je account een onderwerp starten, reageren en foto's delen. Wat je daar plaatst, is openbaar: iedereen kan het lezen, ook zonder account, en zoekmachines kunnen het vinden. We verwerken dit omdat je er zelf voor kiest iets te plaatsen, als uitvoering van de gebruiksovereenkomst. Dit is wat we tonen en hoe het werkt:"
        list={[
          "Openbaar zijn je berichten, je voornaam met de eerste letter van je achternaam, je profielfoto (als je die hebt), of je werker of bedrijf bent, en de foto's die je bij een bericht zet. Nooit je volledige achternaam, e-mailadres of telefoonnummer.",
          "Uit elke foto halen we de locatie en andere verborgen gegevens (zoals EXIF) voordat hij online komt.",
          "Je eigen bericht verwijder je zelf met de knop Verwijderen onder dat bericht. De tekst en de foto's zijn dan weg; er staat alleen nog dat het bericht is verwijderd.",
          "Verwijder je je account, dan gaan je berichten mee. Je reacties worden weggehaald (tekst en foto's). Een onderwerp van jou zonder reacties van anderen wordt weggehaald. Een onderwerp waarop anderen reageerden, blijft met alleen de titel staan, zodat hun antwoorden niet in de lucht hangen: jouw tekst en foto's gaan weg en als schrijver staat er 'Verwijderd account'. Je naam verdwijnt ook uit de knop Handig en uit meldingen die je deed.",
          "Iedereen kan een bericht melden, ook zonder account, met een reden en eventueel een korte toelichting. Meld je met een account, dan bewaren we dat de melding van jouw account kwam; zonder account bewaren we alleen een onherleidbare code van je IP-adres, om misbruik te beperken. De schrijver ziet niet wie meldde. Meldingen bekijkt het ZekerFlex-team; na meldingen van drie verschillende mensen is een bericht verborgen tot wij het hebben bekeken. Meer in de huisregels op zekerflex.com/community/regels.",
          "Je berichten in de community zitten in je gegevensexport.",
        ]}
      />
      <LegalSection
        heading="Diensten verbeteren"
        body="We meten hoe bezoekers het platform gebruiken om onze diensten te verbeteren en storingen te vinden, op grond van ons gerechtvaardigd belang: welke pagina's worden bekeken, waarop wordt geklikt, hoe ver iemand scrolt en hoe lang een pagina in beeld is. Dit gebeurt zonder cookies en zonder externe trackers, op onze eigen servers in Nederland; zie het cookiebeleid. Ben je ingelogd, dan koppelen we dit gebruik en je inlogmomenten aan je account, zodat we problemen in jouw situatie kunnen terugvinden en misbruik kunnen herkennen; wat je typt, leggen we niet vast. Deze gegevens zitten in je gegevensexport en gaan weg als je je account verwijdert. We bewaren bezoekstatistieken 13 maanden; daarna worden ze automatisch verwijderd."
      />
      <LegalSection
        heading="Advertenties"
        body="ZekerFlex toont geen advertenties en doet niet aan behavioural advertising. We delen je gegevens niet met advertentienetwerken."
      />
      <LegalSection
        heading="Fraude voorkomen"
        body="Frauderen we iemand aantreffen, dan verwijderen we die van het platform en houden we gegevens bij op een interne zwarte lijst, zodat opnieuw aanmelden niet mogelijk is. We verwerken hiervoor NAW-gegevens, e-mailadres, geboortedatum en bankrekeningnummer, plus IP-adressen om te bepalen vanaf welk apparaat malafide handelingen zijn verricht. Dit doen we op grond van ons gerechtvaardigd belang, voor een periode van tien jaar, omdat fraude langdurige risico's en een hoog risico op herhaling meebrengt. Word je verwijderd, dan krijg je daarvan bericht met de duur van de blokkade."
      />
      <LegalSection
        heading="Beveiliging en logbestanden"
        body="Om het platform te beschermen tegen inbraakpogingen, scanners en overbelasting houdt onze webserver een toegangslog bij: IP-adres, tijdstip, opgevraagde pagina en browsersoort. Cookies, wachtwoorden en sleutels uit links staan daar niet in. Een beschermingssysteem (CrowdSec) leest dit log en blokkeert adressen die zich als aanvaller gedragen, tijdelijk en automatisch. Van zo'n geblokkeerd adres melden we het IP-adres en het soort aanval aan het CrowdSec-netwerk, zodat bekende aanvallers ook elders geweerd worden; gegevens van gewone bezoekers, klanten en flexwerkers delen we niet. We bewaren het toegangslog zeven dagen, op grond van ons gerechtvaardigd belang om de dienst veilig te houden. Op zekerflex.com/beveiliging lees je hoe we de servers verder beschermen."
      />
      <LegalSection
        heading="DAC7"
        body="Ben je als freelancer boven een grenswaarde actief — meer dan € 2.000 aan opdrachten of meer dan dertig opdrachten in een rapportagejaar — dan zijn we op grond van DAC7 verplicht gegevens over jou te delen met de Belastingdienst: NAW-gegevens, btw-nummer, KvK-nummer, BSN en bankrekeningnummer. Ontbreken hiervoor gegevens, dan kunnen we je account blokkeren tot je die aanvult. Meer informatie staat op de website van de Belastingdienst."
      />
      <LegalSection
        heading="Profielfoto en identiteitsverificatie"
        body="Je bent verplicht een herkenbare profielfoto te hebben waaruit je identiteit duidelijk blijkt; je account delen mag niet. Zo weet de opdrachtgever dat de persoon die komt werken ook echt in Nederland mag werken. We verwerken je profielfoto op grond van ons gerechtvaardigd belang. Zorg voor een scherpe, goed belichte foto zonder zonnebril, pet of sjaal, en upload geen foto van een foto of scherm."
      />
      <LegalSection
        body="We vergelijken je profielfoto met de foto van je identiteitsverificatie bij registratie. Een medewerker beoordeelt de uitkomst; er komt geen uitsluitend geautomatiseerde beslissing aan te pas. Voor identiteitscontroles kunnen gespecialiseerde dienstverleners worden ingezet. Komt de foto niet overeen, dan vragen we je per e-mail om een nieuwe foto en blokkeren we je account tot je die hebt geüpload (reeds ingeplande klussen voer je nog uit, reageren op nieuwe kan niet). Stellen we accountfraude vast, dan annuleren we ingeplande opdrachten en blokkeren we je account voor onbepaalde tijd. Ben je het er niet mee eens, neem dan contact op met support."
      />
      <LegalSection
        heading="Video-opname bij de identiteitscontrole"
        body="Tijdens de ID-controle (je document en een selfie met een draai van je hoofd) nemen we een video met geluid op. Je leest dat vooraf op het scherm waar je je document kiest, en tijdens de opname zie je steeds een rood bolletje 'Opname'. De opname begint zodra je een document kiest en stopt als je de verificatie afrondt. Sluit je het scherm eerder, dan gooien we de opname weg en versturen we niets. Bij 'verder op je telefoon' neemt de telefoon op, want daar loopt de camera."
      />
      <LegalSection
        body="Waarom: om fraude tegen te gaan, bijvoorbeeld iemand die het identiteitsbewijs van een ander laat zien, ook op een tweede telefoon of scherm, en om misbruik van iemands identiteit te voorkomen. Dat is ons gerechtvaardigd belang (artikel 6, lid 1, onder f AVG) en dat van de echte eigenaar van het document. We gebruiken de video niet voor iets anders en nemen er geen geautomatiseerde besluiten mee: een medewerker beoordeelt een opname alleen als dat nodig is."
      />
      <LegalSection
        body="Wie kan hem zien: alleen platformbeheerders van ZekerFlex die identiteitscontroles beoordelen, via een eigen beveiligd scherm. Elke keer dat een opname wordt bekeken, komt er een regel in ons logboek met wie en wanneer. De video wordt versleuteld bewaard en heeft geen openbaar adres. We geven hem niet door aan anderen, behalve als de wet dat verplicht of de politie er met een wettelijke grondslag om vraagt."
      />
      <LegalSection
        body="Hoe lang: 30 dagen nadat de controle is goedgekeurd, 180 dagen nadat ze is afgewezen (bijvoorbeeld bij fraude) en 60 dagen als er nog niemand naar gekeken heeft. Een opname waarbij je nooit iets hebt ingediend, wissen we na 7 dagen. Daarna verwijdert een automatische ronde de video; ook als je je account laat verwijderen, gaat de video weg. Werkt opnemen niet op je toestel, of weiger je de microfoon, dan gaat de controle gewoon door; dat noteren we alleen bij je controle, het is nooit een reden om je af te wijzen. Je kunt inzage vragen of bezwaar maken via privacy@zekerflex.com."
      />
      <LegalSection
        heading="Toegang tot jouw gegevens"
        body="We delen je gegevens met partners die bij onze dienst betrokken zijn, zoals de partij die de identiteitscheck verzorgt. Zij mogen je gegevens alleen voor het afgesproken doel gebruiken en behandelen ze veilig. ZekerFlex is een onafhankelijk bedrijf zonder moeder- of dochterondernemingen; we geven je gegevens niet aan anderen zonder jouw toestemming, tenzij dit in dit privacybeleid staat."
      />
      <LegalSection
        heading="Jouw rechten"
        list={[
          "Informatie: weten waarom we je gegevens nodig hebben, wat ermee gebeurt en hoe lang we ze bewaren.",
          "Inzage: opvragen welke gegevens we van je hebben.",
          "Correctie: gegevens aanpassen of corrigeren, deels zelf in de app.",
          "Verwijdering: je gegevens laten verwijderen, deels via de app. Sommige gegevens (NAW, btw-nummer, KvK-nummer, geboortedatum, BSN, bankrekeningnummer) moeten we wettelijk langer bewaren voor onze rapportageverplichtingen.",
          "Toestemming intrekken: gaf je toestemming, dan kun je die altijd intrekken.",
          "Dataportabiliteit: je gegevens opvragen en laten overdragen.",
          "Bezwaar: bezwaar maken tegen de verwerking van je gegevens.",
        ]}
      />
      <LegalSection
        body="Heb je een klacht, laat het ons weten. Je kunt ook een klacht indienen bij de Autoriteit Persoonsgegevens."
      />
      <LegalSection
        heading="Bewaartermijnen"
        body="We bewaren je gegevens niet langer dan nodig, afhankelijk van het doel en wettelijke verplichtingen. Daarna verwijderen of anonimiseren we ze."
      />
      <LegalSection
        heading="Contact"
        list={[
          "Zekerflex, Inc. — afdeling Support",
          "Amsterdam, Nederland",
          "E-mail: privacy@zekerflex.com",
        ]}
      />
    </LegalPage>
  );
}
