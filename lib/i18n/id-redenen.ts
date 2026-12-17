import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, basisLocale, type Locale, type BasisLocale } from "@/lib/i18n/config";
import { vulIn } from "@/lib/i18n/vul-in";
import { isBasisLocale, serverVertaling } from "@/lib/i18n/serverteksten-lader";

// ---------------------------------------------------------------------------
// De redenen van een ID-controle in de app-taal van de werker (13 nov 2026). De werker-app is vijftalig, maar de controles
// (lib/onboarding/verify.ts, lib/kyc/gezicht/) schrijven Nederlands: een Poolse werker las "De naam op het document wijkt af
// van je accountnaam". Gemeten over 30 dagen (echte werkers): dit zijn de redenen die het vaakst faalden, plus de reden van de
// AI-beoordeling die bijna iedereen zag. rawPayload en het beheer houden de Nederlandse tekst; alleen wat naar de werker gaat
// (het antwoord van /api/onboarding, de kaart "Vorige poging") wordt vertaald. Zoals lib/i18n/fouten.ts: de Nederlandse tekst
// hier is gelijk aan die op de plek waar hij ontstaat (tests/id-redenen.test.ts bewaakt dat), een onbekende tekst blijft
// Nederlands. Een plaatshouder {x} komt in elke taal terug; vertaalIdTekst vult hem uit de Nederlandse tekst.
// Puur (geen prisma, geen kv), en niet in de client-bundel nodig: de server vertaalt.
// Machine-assisted translations: native-speaker review recommended.
// ---------------------------------------------------------------------------

// de vijf handgemaakte talen; een machinetaal krijgt het Engels (basisLocale)
type Tekst = Record<BasisLocale, string>;

/** De uitleg bij een controle die faalde (detail) en de redenen van de AI-beoordeling. */
export const ID_REDENEN = {
  "gezicht.twijfel": {
    nl: "Het gezicht op de selfie lijkt op de pasfoto, maar niet zeker genoeg. Een medewerker kijkt mee.",
    en: "The face in the selfie looks like the passport photo, but not certainly enough. A team member will take a look.",
    pl: "Twarz na selfie przypomina zdjęcie z dokumentu, ale nie na tyle pewnie. Sprawdzi to pracownik.",
    ro: "Fața din selfie seamănă cu fotografia din document, dar nu suficient de sigur. Un coleg va verifica.",
    uk: "Обличчя на селфі схоже на фото в документі, але недостатньо впевнено. Співробітник перевірить.",
  },
  // 17 dec 2026 (eigenaar): de gezichtscontrole zegt nooit "lijkt niet op de pasfoto" bij een storing, een ontbrekend gezicht of een
  // onduidelijke foto, en een werker met een lage score krijgt eerst zelf nog een keer een selfie (lib/kyc/gezicht/herkansing.ts)
  "gezicht.anders": {
    nl: "Het gezicht op de selfie kwam niet genoeg overeen met de pasfoto op het document. Dat kan ook aan het licht of een kleine, vage pasfoto liggen. Een medewerker kijkt mee.",
    en: "The face in the selfie did not match the photo on the document closely enough. That can also be down to the lighting or a small, blurry document photo. A team member will take a look.",
    pl: "Twarz na selfie nie była wystarczająco zgodna ze zdjęciem w dokumencie. Może to też wynikać ze światła albo z małego, nieostrego zdjęcia w dokumencie. Sprawdzi to pracownik.",
    ro: "Fața din selfie nu a corespuns suficient cu fotografia din document. Poate fi vorba și de lumină sau de o fotografie mică și neclară din document. Un coleg va verifica.",
    uk: "Обличчя на селфі недостатньо збіглося з фото в документі. Причиною може бути й освітлення чи маленьке, нечітке фото в документі. Співробітник перевірить.",
  },
  "gezicht.pasfotoGeen": {
    nl: "Op de voorkant van het document is geen gezicht gevonden. Maak de foto recht van boven, zonder glans, met de pasfoto goed in beeld.",
    en: "No face was found on the front of the document. Take the photo straight from above, without glare, with the document photo clearly in view.",
    pl: "Na przodzie dokumentu nie znaleziono twarzy. Zrób zdjęcie prosto z góry, bez odblasków, tak aby zdjęcie w dokumencie było dobrze widoczne.",
    ro: "Pe fața documentului nu a fost găsită nicio față. Fă fotografia drept de sus, fără reflexii, cu fotografia din document bine vizibilă.",
    uk: "На лицьовому боці документа обличчя не знайдено. Сфотографуй рівно згори, без відблисків, так щоб фото в документі було добре видно.",
  },
  "gezicht.pasfotoKlein": {
    nl: "De pasfoto op het document is te klein of te onscherp om te vergelijken. Maak de foto dichterbij en met goed licht.",
    en: "The photo on the document is too small or too blurry to compare. Take the photo closer and with good light.",
    pl: "Zdjęcie w dokumencie jest za małe lub za nieostre, aby je porównać. Zrób zdjęcie z bliższej odległości i przy dobrym świetle.",
    ro: "Fotografia din document este prea mică sau prea neclară pentru comparare. Fă fotografia mai de aproape și cu lumină bună.",
    uk: "Фото в документі надто маленьке або нечітке для порівняння. Сфотографуй ближче й за гарного освітлення.",
  },
  "gezicht.selfieGeen": {
    nl: "Op de selfie is geen gezicht gevonden. Houd je gezicht vol in beeld, met goed licht van voren.",
    en: "No face was found in the selfie. Keep your face fully in view, with good light from the front.",
    pl: "Na selfie nie znaleziono twarzy. Trzymaj twarz w całości w kadrze, przy dobrym świetle z przodu.",
    ro: "În selfie nu a fost găsită nicio față. Ține fața complet în cadru, cu lumină bună din față.",
    uk: "На селфі обличчя не знайдено. Тримай обличчя повністю в кадрі, за гарного освітлення спереду.",
  },
  "gezicht.selfieKlein": {
    nl: "Je gezicht is op de selfie te klein of te onscherp. Houd de telefoon dichterbij en zorg voor goed licht.",
    en: "Your face is too small or too blurry in the selfie. Hold the phone closer and make sure there is good light.",
    pl: "Twoja twarz na selfie jest za mała lub za nieostra. Trzymaj telefon bliżej i zadbaj o dobre światło.",
    ro: "Fața ta este prea mică sau prea neclară în selfie. Ține telefonul mai aproape și asigură-te că ai lumină bună.",
    uk: "Твоє обличчя на селфі надто маленьке або нечітке. Тримай телефон ближче й подбай про гарне освітлення.",
  },
  "gezicht.selfieMeer": {
    nl: "Er staat meer dan één gezicht op de selfie. Maak de selfie alleen.",
    en: "There is more than one face in the selfie. Take the selfie on your own.",
    pl: "Na selfie jest więcej niż jedna twarz. Zrób selfie samodzielnie.",
    ro: "În selfie apare mai mult de o față. Fă selfie-ul fără alte persoane.",
    uk: "На селфі більше ніж одне обличчя. Зроби селфі без сторонніх.",
  },
  "gezicht.nietVergelijkbaar": {
    nl: "Het gezicht was niet goed genoeg te vergelijken. Een medewerker kijkt mee.",
    en: "The face could not be compared well enough. A team member will take a look.",
    pl: "Twarzy nie udało się wystarczająco dobrze porównać. Sprawdzi to pracownik.",
    ro: "Fața nu a putut fi comparată suficient de bine. Un coleg va verifica.",
    uk: "Обличчя не вдалося порівняти достатньо добре. Співробітник перевірить.",
  },
  // de gezichtscontrole kon niet draaien (model, geheugen): nooit "lijkt niet", en de controle wordt straks vanzelf opnieuw geprobeerd
  "gezicht.later": {
    nl: "De automatische gezichtscontrole was even niet beschikbaar. We proberen het straks vanzelf opnieuw; lukt dat niet, dan kijkt een medewerker mee. Je hoeft niets te doen.",
    en: "The automatic face check was briefly unavailable. We will try again shortly on our own; if that does not work, a team member will take a look. You do not need to do anything.",
    pl: "Automatyczna kontrola twarzy była chwilowo niedostępna. Za chwilę spróbujemy ponownie automatycznie; jeśli się nie uda, sprawdzi to pracownik. Nie musisz nic robić.",
    ro: "Verificarea automată a feței a fost temporar indisponibilă. Vom încerca din nou în curând, automat; dacă nu merge, un coleg va verifica. Nu trebuie să faci nimic.",
    uk: "Автоматична перевірка обличчя була тимчасово недоступна. Незабаром ми спробуємо ще раз автоматично; якщо не вийде, співробітник перевірить. Тобі нічого робити не потрібно.",
  },
  // de antwoorden als de werker zelf nog een keer een selfie mag maken (hooguit twee keer), zie lib/onboarding/selfie-opnieuw.ts
  "gezicht.opnieuwLaag": {
    nl: "Je selfie kwam niet genoeg overeen met de pasfoto op je document. Maak de selfie nog een keer.",
    en: "Your selfie did not match the photo on your document closely enough. Please take the selfie again.",
    pl: "Twoje selfie nie było wystarczająco zgodne ze zdjęciem w dokumencie. Zrób selfie jeszcze raz.",
    ro: "Selfie-ul tău nu a corespuns suficient cu fotografia din document. Fă selfie-ul încă o dată.",
    uk: "Твоє селфі недостатньо збіглося з фото в документі. Зроби селфі ще раз.",
  },
  "gezicht.opnieuwOnduidelijk": {
    nl: "Je gezicht was op de selfie niet goed te zien. Maak de selfie nog een keer.",
    en: "Your face could not be seen clearly in the selfie. Please take the selfie again.",
    pl: "Twojej twarzy nie było dobrze widać na selfie. Zrób selfie jeszcze raz.",
    ro: "Fața ta nu se vedea bine în selfie. Fă selfie-ul încă o dată.",
    uk: "Твоє обличчя на селфі було погано видно. Зроби селфі ще раз.",
  },
  "gezicht.opnieuwBeweging": {
    nl: "Het draaien van je hoofd was niet goed te zien. Maak beide selfies nog een keer: kijk eerst recht in de camera en draai je hoofd dan rustig een klein stukje opzij.",
    en: "Turning your head could not be seen clearly. Please take both selfies again: first look straight into the camera, then calmly turn your head a little to the side.",
    pl: "Obrót głowy nie był dobrze widoczny. Zrób oba selfie jeszcze raz: najpierw patrz prosto w kamerę, a potem spokojnie odwróć głowę lekko w bok.",
    ro: "Întoarcerea capului nu s-a văzut bine. Fă ambele selfie-uri încă o dată: uită-te mai întâi drept în cameră, apoi întoarce calm capul puțin într-o parte.",
    uk: "Поворот голови було погано видно. Зроби обидва селфі ще раз: спершу дивись прямо в камеру, а потім спокійно поверни голову трохи вбік.",
  },
  "gezicht.tips": {
    nl: "Tips: zorg voor goed licht van voren, kijk recht in de camera en doe je bril en pet af.",
    en: "Tips: make sure there is good light from the front, look straight into the camera and take off your glasses and cap.",
    pl: "Wskazówki: zadbaj o dobre światło z przodu, patrz prosto w kamerę i zdejmij okulary oraz czapkę.",
    ro: "Sfaturi: asigură-te că ai lumină bună din față, uită-te drept în cameră și dă jos ochelarii și șapca.",
    uk: "Поради: подбай про гарне освітлення спереду, дивись прямо в камеру та зніми окуляри й кепку.",
  },
  "gezicht.opnieuwPoging": {
    nl: "Extra poging {n} van {max}. Lukt het dan niet, dan kijkt een medewerker mee.",
    en: "Extra attempt {n} of {max}. If it still does not work, a team member will take a look.",
    pl: "Dodatkowa próba {n} z {max}. Jeśli nadal się nie uda, sprawdzi to pracownik.",
    ro: "Încercare suplimentară {n} din {max}. Dacă tot nu merge, un coleg va verifica.",
    uk: "Додаткова спроба {n} з {max}. Якщо все одно не вийде, співробітник перевірить.",
  },
  "naam.wijktAf": {
    nl: "De naam op het document wijkt af van je accountnaam",
    en: "The name on the document differs from your account name",
    pl: "Imię i nazwisko na dokumencie różni się od nazwy Twojego konta",
    ro: "Numele de pe document diferă de numele contului tău",
    uk: "Ім'я в документі відрізняється від імені твого облікового запису",
  },
  "mrz.nietGevonden": {
    nl: "De code onderop het document is niet gevonden. Maak de foto recht van boven, zonder glans. Een medewerker kijkt mee.",
    en: "The code at the bottom of the document was not found. Take the photo straight from above, without glare. A team member will take a look.",
    pl: "Nie znaleziono kodu na dole dokumentu. Zrób zdjęcie prosto z góry, bez odblasków. Sprawdzi to pracownik.",
    ro: "Codul din partea de jos a documentului nu a fost găsit. Fă fotografia drept de sus, fără reflexii. Un coleg va verifica.",
    uk: "Код унизу документа не знайдено. Сфотографуй рівно згори, без відблисків. Співробітник перевірить.",
  },
  "beweging.nietGedraaid": {
    nl: "Je hoofd was op de tweede selfie niet duidelijk gedraaid. Draai het een klein stukje opzij, naar links of rechts, en maak de foto opnieuw.",
    en: "Your head was not clearly turned in the second selfie. Turn it slightly to the side, left or right, and take the photo again.",
    pl: "Na drugim selfie głowa nie była wyraźnie odwrócona. Odwróć ją lekko w bok, w lewo lub w prawo, i zrób zdjęcie ponownie.",
    ro: "Pe al doilea selfie capul nu era clar întors. Întoarce-l puțin într-o parte, la stânga sau la dreapta, și fă din nou fotografia.",
    uk: "На другому селфі голову не було чітко повернуто. Поверни її трохи вбік, ліворуч або праворуч, і зроби фото ще раз.",
  },
  "beweging.nietAangeleverd": {
    nl: "Er is geen tweede selfie met een gedraaid hoofd. Een medewerker kijkt mee.",
    en: "There is no second selfie with a turned head. A team member will take a look.",
    pl: "Brak drugiego selfie z odwróconą głową. Sprawdzi to pracownik.",
    ro: "Nu există un al doilea selfie cu capul întors. Un coleg va verifica.",
    uk: "Немає другого селфі з повернутою головою. Співробітник перевірить.",
  },
  "beweging.onnatuurlijk": {
    nl: "Het gezicht op de tweede selfie ziet er platgedrukt uit. Maak de foto opnieuw, draai alleen je hoofd en houd de camera recht voor je.",
    en: "The face in the second selfie looks flattened. Take the photo again, turn only your head and hold the camera straight in front of you.",
    pl: "Twarz na drugim selfie wygląda na spłaszczoną. Zrób zdjęcie ponownie, odwróć tylko głowę i trzymaj aparat prosto przed sobą.",
    ro: "Fața din al doilea selfie pare turtită. Fă din nou fotografia, întoarce doar capul și ține camera drept în fața ta.",
    uk: "Обличчя на другому селфі виглядає сплющеним. Зроби фото ще раз, повертай лише голову й тримай камеру рівно перед собою.",
  },
  "kvk.nietBereikbaar": {
    nl: "Het KVK-register was even niet bereikbaar. Een medewerker kijkt mee.",
    en: "The KVK business register was briefly unavailable. A team member will take a look.",
    pl: "Rejestr KVK był chwilowo niedostępny. Sprawdzi to pracownik.",
    ro: "Registrul KVK a fost temporar indisponibil. Un coleg va verifica.",
    uk: "Реєстр KVK був тимчасово недоступний. Співробітник перевірить.",
  },
  // tegoed op of minuutlimiet bij de KVK-dienst: de controle wacht en een cron probeert hem later (lib/kvk/herkansing.ts)
  "kvk.later": {
    nl: "We controleren je KVK-nummer later; je kunt verder met je aanmelding.",
    en: "We will check your KVK number later; you can continue with your sign-up.",
    pl: "Sprawdzimy Twój numer KVK później; możesz kontynuować rejestrację.",
    ro: "Îți vom verifica numărul KVK mai târziu; poți continua înregistrarea.",
    uk: "Ми перевіримо твій номер KVK пізніше; ти можеш продовжити реєстрацію.",
  },
  // zzp'er of flexwerker zonder KVK: mag sinds 13 nov later, vóór de eerste klus (lib/fiscal/eligibility.ts)
  "kvk.nogNiet": {
    nl: "Nog geen KVK-nummer ingevuld; dat komt vóór de eerste klus.",
    en: "No KVK number entered yet; that comes before your first job.",
    pl: "Nie wpisano jeszcze numeru KVK; będzie potrzebny przed pierwszym zleceniem.",
    ro: "Încă nu ai introdus un număr KVK; acesta vine înainte de prima lucrare.",
    uk: "Номер KVK ще не введено; він знадобиться до першої роботи.",
  },
  // het KVK-nummer staat al op een ander profiel (3 dec 2026; lib/onboarding/verify.ts): vaak dezelfde werker met een tweede account
  "kvk.dubbel": {
    nl: "Dit KVK-nummer is al geregistreerd bij een ander account. Ben jij dit waarschijnlijk zelf? Log dan in met dat account. Zo niet, neem dan contact op met ZekerFlex.",
    en: "This KVK number is already registered to another account. Is that probably you? Then log in with that account. If not, please contact ZekerFlex.",
    pl: "Ten numer KVK jest już zarejestrowany na innym koncie. Czy to prawdopodobnie Ty? Zaloguj się wtedy na to konto. Jeśli nie, skontaktuj się z ZekerFlex.",
    ro: "Acest număr KVK este deja înregistrat la alt cont. Probabil ești chiar tu? Atunci conectează-te cu acel cont. Dacă nu, contactează ZekerFlex.",
    uk: "Цей номер KVK уже зареєстровано в іншому акаунті. Мабуть, це ти? Тоді увійди в той акаунт. Якщо ні, зв'яжися з ZekerFlex.",
  },
  "vies.ongeldig": {
    nl: "{nummer} is volgens de EU-database (VIES) niet geldig.",
    en: "According to the EU database (VIES), {nummer} is not valid.",
    pl: "Według bazy danych UE (VIES) numer {nummer} jest nieważny.",
    ro: "Conform bazei de date a UE (VIES), {nummer} nu este valid.",
    uk: "За базою даних ЄС (VIES) номер {nummer} недійсний.",
  },
  // VIES even onbereikbaar: de werker vult het nummer later opnieuw in (PUT /api/me/fiscal controleert dan opnieuw live)
  "vies.onbereikbaar": {
    nl: "De EU-btw-controle (VIES) was niet bereikbaar voor {nummer}. Probeer het later opnieuw bij Zakelijke gegevens.",
    en: "The EU VAT check (VIES) was not available for {nummer}. Try again later under Business details.",
    pl: "Kontrola VAT UE (VIES) była niedostępna dla {nummer}. Spróbuj ponownie później w sekcji Dane firmy.",
    ro: "Verificarea TVA UE (VIES) nu a fost disponibilă pentru {nummer}. Încearcă din nou mai târziu la Datele firmei.",
    uk: "Перевірка ПДВ ЄС (VIES) була недоступна для {nummer}. Спробуй ще раз пізніше в розділі Дані компанії.",
  },
  "ai.nietBeschikbaar": {
    nl: "De automatische beoordeling was tijdelijk niet beschikbaar; een controleur kijkt ernaar.",
    en: "The automatic review was temporarily unavailable; a reviewer will look at it.",
    pl: "Automatyczna ocena była chwilowo niedostępna; sprawdzi to weryfikator.",
    ro: "Evaluarea automată a fost temporar indisponibilă; un verificator se va uita.",
    uk: "Автоматична перевірка була тимчасово недоступна; її перегляне перевіряльник.",
  },
  // de uitleg onder de overige controles die de werker ziet (13 nov 2026, ae)
  "werkrecht.vrij": {
    nl: "Nationaliteit uit de EU, de EER of Zwitserland: vrij om in Nederland te werken",
    en: "Nationality from the EU, the EEA or Switzerland: free to work in the Netherlands",
    pl: "Obywatelstwo UE, EOG lub Szwajcarii: możesz swobodnie pracować w Holandii",
    ro: "Cetățenie din UE, SEE sau Elveția: poți lucra liber în Țările de Jos",
    uk: "Громадянство ЄС, ЄЕЗ або Швейцарії: можна вільно працювати в Нідерландах",
  },
  "werkrecht.controle": {
    nl: "Nationaliteit buiten de EU/EER: een verblijfsdocument met 'arbeid vrij toegestaan' of een werkvergunning (TWV) is nodig. Een medewerker vraagt dit op.",
    en: "Nationality outside the EU/EEA: a residence document stating 'arbeid vrij toegestaan' (free to work) or a work permit (TWV) is required. A team member will ask you for it.",
    pl: "Obywatelstwo spoza UE/EOG: potrzebny jest dokument pobytowy z adnotacją 'arbeid vrij toegestaan' (praca bez ograniczeń) albo zezwolenie na pracę (TWV). Poprosi o to pracownik.",
    ro: "Cetățenie din afara UE/SEE: este nevoie de un document de ședere cu mențiunea 'arbeid vrij toegestaan' (munca permisă liber) sau de un permis de muncă (TWV). Un coleg ți-l va cere.",
    uk: "Громадянство поза ЄС/ЄЕЗ: потрібен документ на проживання з позначкою 'arbeid vrij toegestaan' (робота без обмежень) або дозвіл на роботу (TWV). Співробітник попросить його.",
  },
  "leeftijd.volwassen": {
    nl: "18 jaar of ouder",
    en: "18 or older",
    pl: "18 lat lub więcej",
    ro: "18 ani sau mai mult",
    uk: "18 років або більше",
  },
  "leeftijd.minderjarig": {
    nl: "16 of 17 jaar: werken mag, met de beperkingen van de Arbeidstijdenwet. Een medewerker kijkt mee.",
    en: "16 or 17 years old: you may work, within the limits of the Dutch Working Hours Act. A team member will take a look.",
    pl: "16 lub 17 lat: możesz pracować, z ograniczeniami holenderskiej ustawy o czasie pracy. Sprawdzi to pracownik.",
    ro: "16 sau 17 ani: poți lucra, cu limitele legii olandeze privind timpul de muncă. Un coleg va verifica.",
    uk: "16 або 17 років: працювати можна, з обмеженнями нідерландського закону про робочий час. Співробітник перевірить.",
  },
  "leeftijd.teJong": {
    nl: "Jonger dan 16: geen gewoon werk via ZekerFlex. Een medewerker kijkt mee.",
    en: "Younger than 16: no regular work through ZekerFlex. A team member will take a look.",
    pl: "Poniżej 16 lat: brak zwykłej pracy przez ZekerFlex. Sprawdzi to pracownik.",
    ro: "Sub 16 ani: nu există muncă obișnuită prin ZekerFlex. Un coleg va verifica.",
    uk: "Молодше 16 років: звичайної роботи через ZekerFlex немає. Співробітник перевірить.",
  },
  "leeftijd.minderjarigJongeren": {
    nl: "16 of 17 jaar: je kunt werken op klussen die geschikt zijn voor jouw leeftijd. Een medewerker kijkt mee.",
    en: "16 or 17 years old: you can work on shifts that are suitable for your age. A team member will take a look.",
    pl: "16 lub 17 lat: możesz pracować przy zleceniach odpowiednich dla Twojego wieku. Sprawdzi to pracownik.",
    ro: "16 sau 17 ani: poți lucra la ture potrivite pentru vârsta ta. Un coleg va verifica.",
    uk: "16 або 17 років: можна працювати на змінах, придатних для твого віку. Співробітник перевірить.",
  },
  "leeftijd.teJongJongeren": {
    nl: "Jonger dan 16: werken kan vanaf 13 jaar, met toestemming van je ouder of voogd en alleen op klussen die geschikt zijn voor jouw leeftijd. Een medewerker kijkt mee.",
    en: "Younger than 16: you can work from the age of 13, with permission from your parent or guardian and only on shifts that are suitable for your age. A team member will take a look.",
    pl: "Poniżej 16 lat: pracować można od 13 lat, za zgodą rodzica lub opiekuna i tylko przy zleceniach odpowiednich dla Twojego wieku. Sprawdzi to pracownik.",
    ro: "Sub 16 ani: poți lucra de la 13 ani, cu acordul părintelui sau tutorelui și doar la ture potrivite pentru vârsta ta. Un coleg va verifica.",
    uk: "Молодше 16 років: працювати можна з 13 років, за згодою одного з батьків або опікуна і лише на змінах, придатних для твого віку. Співробітник перевірить.",
  },
  "geboortedatum.klopt": {
    nl: "Komt overeen met je document",
    en: "Matches your document",
    pl: "Zgadza się z Twoim dokumentem",
    ro: "Corespunde cu documentul tău",
    uk: "Збігається з твоїм документом",
  },
  "geboortedatum.anders": {
    nl: "De geboortedatum die je invulde is een andere dan die op je document. Een medewerker kijkt mee.",
    en: "The date of birth you entered is different from the one on your document. A team member will take a look.",
    pl: "Podana data urodzenia różni się od tej w dokumencie. Sprawdzi to pracownik.",
    ro: "Data nașterii introdusă diferă de cea din document. Un coleg va verifica.",
    uk: "Указана дата народження відрізняється від дати в документі. Співробітник перевірить.",
  },
  "geboortedatum.nietVergeleken": {
    nl: "De geboortedatum die je invulde kon niet met je document worden vergeleken. Een medewerker kijkt mee.",
    en: "The date of birth you entered could not be compared with your document. A team member will take a look.",
    pl: "Podanej daty urodzenia nie udało się porównać z dokumentem. Sprawdzi to pracownik.",
    ro: "Data nașterii introdusă nu a putut fi comparată cu documentul. Un coleg va verifica.",
    uk: "Указану дату народження не вдалося порівняти з документом. Співробітник перевірить.",
  },
  "telefoon.binnen": {
    nl: "Je foto's kwamen via je telefoon binnen. Een medewerker kijkt mee voordat je verificatie rond is.",
    en: "Your photos came in via your phone. A team member will take a look before your verification is complete.",
    pl: "Twoje zdjęcia przyszły przez telefon. Pracownik sprawdzi je, zanim weryfikacja zostanie zakończona.",
    ro: "Fotografiile tale au venit prin telefon. Un coleg va verifica înainte ca verificarea ta să fie finalizată.",
    uk: "Твої фото надійшли через телефон. Співробітник перевірить їх, перш ніж перевірку буде завершено.",
  },
  "telefoon.eerder": {
    nl: "Je stuurde eerder foto's via je telefoon in. Een medewerker kijkt mee voordat je verificatie rond is.",
    en: "You sent photos via your phone earlier. A team member will take a look before your verification is complete.",
    pl: "Zdjęcia zostały wcześniej wysłane przez telefon. Pracownik sprawdzi je, zanim weryfikacja zostanie zakończona.",
    ro: "Ai trimis anterior fotografii prin telefon. Un coleg va verifica înainte ca verificarea ta să fie finalizată.",
    uk: "Фото раніше надіслано через телефон. Співробітник перевірить їх, перш ніж перевірку буде завершено.",
  },
  "nummer.formaatOk": {
    nl: "Formaat correct",
    en: "Format correct",
    pl: "Format poprawny",
    ro: "Format corect",
    uk: "Формат правильний",
  },
  "nummer.formaatFout": {
    nl: "Het documentnummer heeft niet het verwachte formaat",
    en: "The document number does not have the expected format",
    pl: "Numer dokumentu nie ma oczekiwanego formatu",
    ro: "Numărul documentului nu are formatul așteptat",
    uk: "Номер документа має неочікуваний формат",
  },
  "nummer.overeen": {
    nl: "Het getypte nummer staat ook op het document",
    en: "The number you typed is also on the document",
    pl: "Wpisany numer jest też na dokumencie",
    ro: "Numărul introdus apare și pe document",
    uk: "Введений номер є і в документі",
  },
  "nummer.wijktAf": {
    nl: "Het getypte documentnummer wijkt af van het nummer op het document",
    en: "The document number you typed differs from the number on the document",
    pl: "Wpisany numer dokumentu różni się od numeru na dokumencie",
    ro: "Numărul documentului introdus diferă de numărul de pe document",
    uk: "Введений номер документа відрізняється від номера в документі",
  },
  "geldig.tot": {
    nl: "Geldig tot {datum}",
    en: "Valid until {datum}",
    pl: "Ważny do {datum}",
    ro: "Valabil până la {datum}",
    uk: "Дійсний до {datum}",
  },
  "geldig.verlopen": {
    nl: "Het document lijkt verlopen of de datum is ongeldig",
    en: "The document appears to have expired or the date is invalid",
    pl: "Dokument wygląda na nieważny albo data jest nieprawidłowa",
    ro: "Documentul pare expirat sau data nu este validă",
    uk: "Документ, схоже, прострочений або дата недійсна",
  },
  "geldig.walletVerlopen": {
    nl: "Het document in de wallet lijkt verlopen",
    en: "The document in the wallet appears to have expired",
    pl: "Dokument w portfelu wygląda na nieważny",
    ro: "Documentul din portofel pare expirat",
    uk: "Документ у гаманці, схоже, прострочений",
  },
  "fotos.ok": {
    nl: "{soort}, {kb} kB samen",
    en: "{soort}, {kb} kB in total",
    pl: "{soort}, łącznie {kb} kB",
    ro: "{soort}, {kb} kB în total",
    uk: "{soort}, разом {kb} kB",
  },
  "fotos.onleesbaar": {
    nl: "Eén of meer foto's zijn niet leesbaar. Gebruik duidelijke, scherpe foto's (JPG, PNG of WebP, min. 8 kB per foto).",
    en: "One or more photos are not readable. Use clear, sharp photos (JPG, PNG or WebP, at least 8 kB per photo).",
    pl: "Co najmniej jedno zdjęcie jest nieczytelne. Użyj wyraźnych, ostrych zdjęć (JPG, PNG lub WebP, min. 8 kB na zdjęcie).",
    ro: "Una sau mai multe fotografii nu pot fi citite. Folosește fotografii clare și nete (JPG, PNG sau WebP, min. 8 kB pe fotografie).",
    uk: "Одне або кілька фото не читаються. Використовуй чіткі, різкі фото (JPG, PNG або WebP, щонайменше 8 kB на фото).",
  },
  "werkvorm.uitzend": {
    nl: "Uitzendkracht — geen KVK vereist. Verloning loopt via de payroll.",
    en: "Agency worker — no KVK needed. Your pay runs through payroll.",
    pl: "Pracownik tymczasowy — KVK nie jest wymagany. Wynagrodzenie idzie przez payroll.",
    ro: "Lucrător prin agenție — nu este nevoie de KVK. Salariul se face prin payroll.",
    uk: "Працівник через агенцію — KVK не потрібен. Зарплата йде через payroll.",
  },
  "thuisbasis.globaal": {
    nl: "Postcode kon niet exact worden gelokaliseerd; je kunt dit later bijwerken.",
    en: "The postcode could not be located exactly; you can update this later.",
    pl: "Nie udało się dokładnie zlokalizować kodu pocztowego; możesz to później zaktualizować.",
    ro: "Codul poștal nu a putut fi localizat exact; poți actualiza asta mai târziu.",
    uk: "Поштовий індекс не вдалося точно визначити; ти можеш оновити це пізніше.",
  },
  "naam.overeen": {
    nl: "Naam op document komt overeen met je account",
    en: "Name on the document matches your account",
    pl: "Imię i nazwisko na dokumencie zgadzają się z Twoim kontem",
    ro: "Numele de pe document corespunde cu contul tău",
    uk: "Ім'я в документі збігається з твоїм обліковим записом",
  },
  "naam.gelezen": {
    nl: "Gelezen van het document zelf",
    en: "Read from the document itself",
    pl: "Odczytano z samego dokumentu",
    ro: "Citit direct de pe document",
    uk: "Прочитано з самого документа",
  },
  "wallet.ok": {
    nl: "Cryptografisch geverifieerd bij een vertrouwde uitgever",
    en: "Cryptographically verified with a trusted issuer",
    pl: "Zweryfikowano kryptograficznie u zaufanego wydawcy",
    ro: "Verificat criptografic la un emitent de încredere",
    uk: "Криптографічно перевірено в довіреного видавця",
  },
} as const satisfies Record<string, Tekst>;

/** De namen van de controles bij die redenen (het uitslagscherm toont naam en uitleg samen). */
export const ID_LABELS = {
  "label.gezicht": {
    nl: "Gezicht komt overeen met de pasfoto op het document (gezichtscontrole)",
    en: "Face matches the photo on the document (face check)",
    pl: "Twarz zgadza się ze zdjęciem w dokumencie (kontrola twarzy)",
    ro: "Fața corespunde cu fotografia din document (verificarea feței)",
    uk: "Обличчя збігається з фото в документі (перевірка обличчя)",
  },
  "label.naam": {
    nl: "Naam komt overeen",
    en: "Name matches",
    pl: "Imię i nazwisko się zgadzają",
    ro: "Numele corespunde",
    uk: "Ім'я збігається",
  },
  "label.naamDocument": {
    nl: "Naam op het document komt overeen met je account",
    en: "Name on the document matches your account",
    pl: "Imię i nazwisko na dokumencie zgadzają się z Twoim kontem",
    ro: "Numele de pe document corespunde cu contul tău",
    uk: "Ім'я в документі збігається з твоїм обліковим записом",
  },
  "label.mrz": {
    nl: "Code op het document gelezen (MRZ)",
    en: "Code on the document read (MRZ)",
    pl: "Odczytano kod z dokumentu (MRZ)",
    ro: "Codul de pe document a fost citit (MRZ)",
    uk: "Код у документі прочитано (MRZ)",
  },
  "label.beweging": {
    nl: "Hoofd gedraaid op de tweede selfie (bewegingscontrole)",
    en: "Head turned in the second selfie (movement check)",
    pl: "Głowa odwrócona na drugim selfie (kontrola ruchu)",
    ro: "Capul întors pe al doilea selfie (verificarea mișcării)",
    uk: "Голову повернуто на другому селфі (перевірка руху)",
  },
  "label.kvk": {
    nl: "KVK Handelsregister",
    en: "KVK business register",
    pl: "Rejestr handlowy KVK",
    ro: "Registrul comerțului KVK",
    uk: "Торговий реєстр KVK",
  },
  "label.vies": {
    nl: "Btw-nummer (EU, VIES)",
    en: "VAT number (EU, VIES)",
    pl: "Numer VAT (UE, VIES)",
    ro: "Cod de TVA (UE, VIES)",
    uk: "Номер ПДВ (ЄС, VIES)",
  },
  // de overige namen van controles die de werker ziet (de interne, intern: true, gaan nooit naar de werker)
  "label.thuisbasis": {
    nl: "Thuisbasis",
    en: "Home base",
    pl: "Miejsce zamieszkania",
    ro: "Baza de acasă",
    uk: "Домашня база",
  },
  "label.werkvorm": {
    nl: "Werkvorm",
    en: "Work type",
    pl: "Forma pracy",
    ro: "Formă de muncă",
    uk: "Форма роботи",
  },
  "label.fotos": {
    nl: "Documentfoto's (voor-, achterkant, selfie)",
    en: "Document photos (front, back, selfie)",
    pl: "Zdjęcia dokumentu (przód, tył, selfie)",
    ro: "Fotografiile documentului (față, verso, selfie)",
    uk: "Фото документа (лицьовий бік, зворотний бік, селфі)",
  },
  "label.documentnummer": {
    nl: "Documentnummer",
    en: "Document number",
    pl: "Numer dokumentu",
    ro: "Numărul documentului",
    uk: "Номер документа",
  },
  "label.geldigheid": {
    nl: "Geldigheid document",
    en: "Document validity",
    pl: "Ważność dokumentu",
    ro: "Valabilitatea documentului",
    uk: "Чинність документа",
  },
  "label.nummerOvereen": {
    nl: "Documentnummer komt overeen met het document",
    en: "Document number matches the document",
    pl: "Numer dokumentu zgadza się z dokumentem",
    ro: "Numărul documentului corespunde cu documentul",
    uk: "Номер документа збігається з документом",
  },
  "label.echtheid": {
    nl: "Documentfoto-echtheid (beeldcontrole)",
    en: "Document photo authenticity (image check)",
    pl: "Autentyczność zdjęcia dokumentu (kontrola obrazu)",
    ro: "Autenticitatea fotografiei documentului (verificarea imaginii)",
    uk: "Справжність фото документа (перевірка зображення)",
  },
  "label.gezichtBeeld": {
    nl: "Gezicht komt overeen met document (beeldcontrole)",
    en: "Face matches the document (image check)",
    pl: "Twarz zgadza się z dokumentem (kontrola obrazu)",
    ro: "Fața corespunde cu documentul (verificarea imaginii)",
    uk: "Обличчя збігається з документом (перевірка зображення)",
  },
  "label.spoof": {
    nl: "Spoof-controle op de selfie (heuristisch, geen echte liveness-check)",
    en: "Spoof check on the selfie (heuristic, not a real liveness check)",
    pl: "Kontrola podróbki na selfie (heurystyczna, nie prawdziwa kontrola żywotności)",
    ro: "Verificare anti-falsificare a selfie-ului (euristică, nu o verificare reală a prezenței)",
    uk: "Перевірка селфі на підробку (евристична, не справжня перевірка живості)",
  },
  "label.chip": {
    nl: "Chip van het document gelezen (NFC)",
    en: "Document chip read (NFC)",
    pl: "Odczytano chip dokumentu (NFC)",
    ro: "Cipul documentului a fost citit (NFC)",
    uk: "Чип документа прочитано (NFC)",
  },
  "label.werkrecht": {
    nl: "Recht om te werken in Nederland",
    en: "Right to work in the Netherlands",
    pl: "Prawo do pracy w Holandii",
    ro: "Dreptul de a lucra în Țările de Jos",
    uk: "Право на роботу в Нідерландах",
  },
  "label.leeftijd": {
    nl: "Leeftijd",
    en: "Age",
    pl: "Wiek",
    ro: "Vârstă",
    uk: "Вік",
  },
  "label.geboortedatum": {
    nl: "Geboortedatum",
    en: "Date of birth",
    pl: "Data urodzenia",
    ro: "Data nașterii",
    uk: "Дата народження",
  },
  "label.telefoon": {
    nl: "Ingestuurd vanaf je telefoon",
    en: "Sent from your phone",
    pl: "Wysłano z telefonu",
    ro: "Trimis de pe telefon",
    uk: "Надіслано з телефона",
  },
  "label.telefoonEerder": {
    nl: "Eerder via je telefoon ingestuurd",
    en: "Sent earlier via your phone",
    pl: "Wcześniej wysłano przez telefon",
    ro: "Trimis anterior prin telefon",
    uk: "Раніше надіслано через телефон",
  },
  "label.wallet": {
    nl: "Digitale ID-wallet",
    en: "Digital ID wallet",
    pl: "Cyfrowy portfel ID",
    ro: "Portofel digital de identitate",
    uk: "Цифровий ID-гаманець",
  },
} as const satisfies Record<string, Tekst>;

export type IdRedenSleutel = keyof typeof ID_REDENEN | keyof typeof ID_LABELS;

/**
 * Oudere Nederlandse (of Engelse) teksten die al in rawPayload staan, met de sleutel van nu: een poging van vóór een
 * tekstwijziging wordt dan ook vertaald.
 */
const OUD: Record<string, IdRedenSleutel> = {
  // tot 17 dec 2026 zei de gezichtscontrole bij een lage score "lijkt niet op de pasfoto"
  "Het gezicht op de selfie lijkt niet op de pasfoto op het document. Een medewerker kijkt mee.": "gezicht.anders",
  "Je hoofd was op de tweede selfie niet duidelijk gedraaid. Draai het een kwartslag naar links of rechts en maak de foto opnieuw.": "beweging.nietGedraaid",
  // de technische melding van de KVK-dienst kwam tot 13 nov rechtstreeks bij de werker (in het Engels)
  "KVKBase rate limit reached, retry shortly": "kvk.nietBereikbaar",
  "KVKBase token quota exhausted": "kvk.nietBereikbaar",
};

const ALLES: Record<string, Tekst> = { ...ID_REDENEN, ...ID_LABELS };

/** De Nederlandse tekst van een sleutel: voor de plek waar de reden ontstaat (één bron, geen tweede kopie). */
export function idRedenNl(sleutel: keyof typeof ID_REDENEN): string {
  return ID_REDENEN[sleutel].nl;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Per sleutel een patroon van de Nederlandse tekst, met een groep per plaatshouder. */
const PATRONEN: { sleutel: IdRedenSleutel; namen: string[]; re: RegExp }[] = Object.entries(ALLES)
  .filter(([, t]) => /\{\w+\}/.test(t.nl))
  .map(([sleutel, t]) => {
    const namen = [...t.nl.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "");
    const re = new RegExp(`^${escape(t.nl).replace(/\\\{\w+\\\}/g, "(.+?)")}$`, "u");
    return { sleutel: sleutel as IdRedenSleutel, namen, re };
  });

/** Welke sleutel hoort bij deze (Nederlandse) tekst, met de waarden van de plaatshouders; null = onbekend. */
export function idRedenSleutel(nl: string): { sleutel: IdRedenSleutel; waarden: Record<string, string> } | null {
  const tekst = nl.trim();
  for (const [sleutel, t] of Object.entries(ALLES)) if (t.nl === tekst) return { sleutel: sleutel as IdRedenSleutel, waarden: {} };
  if (Object.hasOwn(OUD, tekst)) return { sleutel: OUD[tekst] as IdRedenSleutel, waarden: {} };
  for (const p of PATRONEN) {
    const m = p.re.exec(tekst);
    if (m) return { sleutel: p.sleutel, waarden: Object.fromEntries(p.namen.map((n, i) => [n, m[i + 1] ?? ""])) };
  }
  return null;
}

/** De tekst in de taal van de werker; een onbekende tekst (of Nederlands) blijft zoals hij is. */
export function vertaalIdTekst(nl: string, locale: Locale): string {
  if (locale === "nl") return nl;
  const gevonden = idRedenSleutel(nl);
  if (!gevonden) return nl;
  // een machinetaal (29 nov 2026): zijn vertaling (lib/i18n/serverteksten.ts), anders het Engels
  const machine = isBasisLocale(locale) ? undefined : serverVertaling(locale)?.idRedenen?.[gevonden.sleutel];
  const tekst = machine ?? ALLES[gevonden.sleutel]?.[basisLocale(locale)];
  return tekst ? vulIn(tekst, gevonden.waarden) : nl;
}

/** De app-taal uit de cookie van dit verzoek (zonder next/headers, dus ook los te testen); anders Nederlands. */
export function taalVanVerzoek(request: Request): Locale {
  for (const deel of (request.headers.get("cookie") ?? "").split(";")) {
    const i = deel.indexOf("=");
    if (i > 0 && deel.slice(0, i).trim() === LOCALE_COOKIE) {
      const waarde = deel.slice(i + 1).trim();
      return isLocale(waarde) ? waarde : DEFAULT_LOCALE;
    }
  }
  return DEFAULT_LOCALE;
}

interface Controle {
  label: string;
  ok: boolean;
  detail: string;
}

/**
 * Het antwoord van een ID-controle voor de werker: de naam en uitleg van elke controle en de redenen vertaald, met de
 * sleutel erbij (een client kan er zelf op vertalen). Al het andere blijft zoals het is.
 */
export function idUitslagVoorWerker<T extends { checks?: Controle[]; reasons?: string[] }>(uitslag: T, locale: Locale): T {
  if (locale === "nl") return uitslag;
  return {
    ...uitslag,
    ...(uitslag.checks
      ? {
          checks: uitslag.checks.map((c) => {
            const sleutel = idRedenSleutel(c.detail)?.sleutel;
            return { ...c, label: vertaalIdTekst(c.label, locale), detail: vertaalIdTekst(c.detail, locale), ...(sleutel ? { sleutel } : {}) };
          }),
        }
      : {}),
    ...(uitslag.reasons ? { reasons: uitslag.reasons.map((r) => vertaalIdTekst(r, locale)) } : {}),
  };
}
