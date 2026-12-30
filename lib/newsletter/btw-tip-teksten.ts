import { type BasisLocale } from "@/lib/i18n/config";

// De eenmalige mail aan uitzendkrachten (30 dec 2026, eigenaar: "wist je dat je ook kan werken met een belastingnummer … dat je
// meer klussen te zien krijgt"): op de meeste klussen reageren alleen zelfstandigen; met een KVK-inschrijving (± € 85) en het
// btw-nummer dat de Belastingdienst daarna vanzelf stuurt, of de KOR met alleen het KVK-nummer, kan dat wel. Bewust niet
// "gratis aanvragen bij de Belastingdienst": een btw-nummer komt in Nederland via de KVK-inschrijving (Ondernemersplein, KVK).
// De links staan op de basislijn van tests/gratis-dekking.test.ts (www.kvk.nl, www.belastingdienst.nl): alleen een link, geen koppeling.
// In de vijf handgemaakte talen; een andere taal krijgt Engels (lib/i18n/config.ts, basisLocale). {naam} wordt per werker
// ingevuld. Puur bestand.
// Machine-assisted translations: native-speaker review recommended.

export interface BtwTipMailTekst {
  subject: string;
  /** Platte tekst met één plaatshouder {naam}; newsletterBroadcastEmail maakt er HTML van (en de adressen klikbaar). */
  body: string;
}

const KVK = "https://www.kvk.nl/inschrijven/";
const KOR = "https://www.belastingdienst.nl/kor";
const APP = "https://zekerflex.com/dashboard/fiscaal";

export const BTW_TIP_MAIL: Record<BasisLocale, BtwTipMailTekst> = {
  nl: {
    subject: "Wist je dat je op ZekerFlex op meer klussen kunt reageren?",
    body:
      "Hoi {naam},\n\n" +
      "Je staat bij ZekerFlex als uitzendkracht. Op de meeste klussen kun je daardoor niet reageren: die zijn voor zelfstandigen. Met een KVK-nummer kan dat wel, en dan krijg je die klussen ook vanzelf aangeboden.\n\n" +
      "Zo regel je dat:\n" +
      "1. Schrijf je in bij de KVK als eenmanszaak. Dat kost eenmalig ongeveer € 85.\n" +
      "2. De Belastingdienst stuurt je daarna vanzelf en gratis je btw-nummer.\n" +
      "3. Verdien je niet meer dan € 20.000 per jaar? Vraag dan gratis de kleineondernemersregeling (KOR) aan bij de Belastingdienst. Je rekent dan geen btw en doet geen btw-aangifte. Op ZekerFlex heb je dan alleen je KVK-nummer nodig.\n" +
      "4. Kies in de app bij je werkvorm Flexwerker (met de KOR) of ZZP'er (met je btw-nummer) en vul je KVK-nummer in.\n\n" +
      "Woon je in een ander EU-land en heb je daar al een btw-nummer? Dan kun je dat meteen gebruiken.\n\n" +
      "Goed om te weten: als zelfstandige werk je voor jezelf. Je regelt je eigen belasting en bij ziekte word je niet doorbetaald. Twijfel je? Blijf dan gewoon uitzendkracht, dat mag altijd.\n\n" +
      `Inschrijven bij de KVK: ${KVK}\n` +
      `De KOR aanvragen: ${KOR}\n` +
      `Je werkvorm in de app: ${APP}\n\n` +
      "Team ZekerFlex",
  },
  en: {
    subject: "Did you know you can apply for more jobs on ZekerFlex?",
    body:
      "Hi {naam},\n\n" +
      "You are registered on ZekerFlex as a temp worker. Because of that, you can't apply for most jobs: they are for self-employed workers. With a Dutch KVK number you can, and those jobs will also be offered to you automatically.\n\n" +
      "How it works:\n" +
      "1. Register at the KVK (Chamber of Commerce) as a sole trader. This costs a one-off fee of about € 85.\n" +
      "2. The Dutch Tax Administration (Belastingdienst) then sends you your VAT number automatically and free of charge.\n" +
      "3. Do you earn no more than € 20,000 a year? Then apply for the small business scheme (KOR) at the Belastingdienst, free of charge. You don't charge VAT and don't file VAT returns. On ZekerFlex you then only need your KVK number.\n" +
      "4. In the app, choose Flexwerker (with the KOR) or ZZP'er (with your VAT number) as your type of work and enter your KVK number.\n\n" +
      "Do you live in another EU country and already have a VAT number there? Then you can use it straight away.\n\n" +
      "Good to know: as a self-employed worker you work for yourself. You arrange your own taxes, and you don't get paid when you are ill. Not sure? Then simply stay a temp worker, that is always fine.\n\n" +
      `Registering at the KVK: ${KVK}\n` +
      `Applying for the KOR: ${KOR}\n` +
      `Your type of work in the app: ${APP}\n\n` +
      "The ZekerFlex team",
  },
  pl: {
    subject: "Czy wiesz, że w ZekerFlex możesz zgłaszać się do większej liczby zleceń?",
    body:
      "Cześć {naam},\n\n" +
      "W ZekerFlex jesteś zarejestrowany jako pracownik tymczasowy (uitzendkracht). Dlatego nie możesz zgłaszać się do większości zleceń: są one dla osób samozatrudnionych. Z holenderskim numerem KVK możesz, a te zlecenia będą Ci też proponowane automatycznie.\n\n" +
      "Jak to załatwić:\n" +
      "1. Zarejestruj jednoosobową działalność w KVK (Izba Handlowa). Kosztuje to jednorazowo około 85 €.\n" +
      "2. Urząd skarbowy (Belastingdienst) wyśle Ci potem automatycznie i bezpłatnie numer VAT.\n" +
      "3. Zarabiasz nie więcej niż 20 000 € rocznie? Złóż wtedy bezpłatnie wniosek o program dla małych przedsiębiorców (KOR) w Belastingdienst. Nie doliczasz wtedy VAT i nie składasz deklaracji VAT. W ZekerFlex wystarczy Ci wtedy numer KVK.\n" +
      "4. W aplikacji wybierz jako formę pracy Flexwerker (z KOR) albo ZZP'er (z numerem VAT) i wpisz swój numer KVK.\n\n" +
      "Mieszkasz w innym kraju UE i masz już tam numer VAT? Możesz go użyć od razu.\n\n" +
      "Warto wiedzieć: jako samozatrudniony pracujesz na własny rachunek. Sam rozliczasz podatki, a w czasie choroby nie dostajesz wynagrodzenia. Masz wątpliwości? Zostań po prostu pracownikiem tymczasowym, to zawsze jest w porządku.\n\n" +
      `Rejestracja w KVK: ${KVK}\n` +
      `Wniosek o KOR: ${KOR}\n` +
      `Twoja forma pracy w aplikacji: ${APP}\n\n` +
      "Zespół ZekerFlex",
  },
  ro: {
    subject: "Știai că pe ZekerFlex poți aplica la mai multe lucrări?",
    body:
      "Salut {naam},\n\n" +
      "Pe ZekerFlex ești înregistrat ca lucrător temporar (uitzendkracht). De aceea nu poți aplica la majoritatea lucrărilor: ele sunt pentru persoane care lucrează pe cont propriu. Cu un număr KVK olandez poți, iar aceste lucrări îți vor fi oferite și automat.\n\n" +
      "Cum faci asta:\n" +
      "1. Înregistrează-te la KVK (Camera de Comerț) ca întreprindere individuală. Costă o singură dată aproximativ 85 €.\n" +
      "2. Administrația fiscală (Belastingdienst) îți trimite apoi automat și gratuit numărul de TVA.\n" +
      "3. Câștigi cel mult 20.000 € pe an? Atunci cere gratuit regimul pentru întreprinderi mici (KOR) la Belastingdienst. Nu mai aplici TVA și nu depui declarații de TVA. Pe ZekerFlex ai nevoie atunci doar de numărul KVK.\n" +
      "4. În aplicație, alege ca formă de lucru Flexwerker (cu KOR) sau ZZP'er (cu numărul de TVA) și completează numărul KVK.\n\n" +
      "Locuiești în altă țară din UE și ai deja acolo un număr de TVA? Îl poți folosi imediat.\n\n" +
      "Bine de știut: ca persoană pe cont propriu lucrezi pentru tine. Îți plătești singur impozitele și nu ești plătit când ești bolnav. Nu ești sigur? Rămâi pur și simplu lucrător temporar, este oricând în regulă.\n\n" +
      `Înregistrarea la KVK: ${KVK}\n` +
      `Cererea pentru KOR: ${KOR}\n` +
      `Forma ta de lucru în aplicație: ${APP}\n\n` +
      "Echipa ZekerFlex",
  },
  uk: {
    subject: "Чи знаєш ти, що на ZekerFlex можна відгукуватися на більше замовлень?",
    body:
      "Привіт, {naam},\n\n" +
      "На ZekerFlex ти зареєстрований як тимчасовий працівник (uitzendkracht). Тому на більшість замовлень ти не можеш відгукнутися: вони для самозайнятих. З нідерландським номером KVK це можливо, і такі замовлення тобі також пропонуватимуть автоматично.\n\n" +
      "Як це зробити:\n" +
      "1. Зареєструйся в KVK (Торгова палата) як індивідуальний підприємець. Це коштує одноразово приблизно 85 €.\n" +
      "2. Податкова служба (Belastingdienst) потім автоматично й безкоштовно надішле тобі номер ПДВ.\n" +
      "3. Заробляєш не більше 20 000 € на рік? Тоді безкоштовно подай заяву на режим для малого бізнесу (KOR) у Belastingdienst. Ти не нараховуєш ПДВ і не подаєш декларації з ПДВ. На ZekerFlex тоді потрібен лише номер KVK.\n" +
      "4. У застосунку обери форму роботи Flexwerker (з KOR) або ZZP'er (з номером ПДВ) і введи свій номер KVK.\n\n" +
      "Живеш в іншій країні ЄС і вже маєш там номер ПДВ? Тоді можеш одразу ним скористатися.\n\n" +
      "Варто знати: як самозайнятий ти працюєш на себе. Ти сам сплачуєш податки, а під час хвороби оплата не нараховується. Сумніваєшся? Тоді просто залишайся тимчасовим працівником, це завжди можна.\n\n" +
      `Реєстрація в KVK: ${KVK}\n` +
      `Заява на KOR: ${KOR}\n` +
      `Твоя форма роботи в застосунку: ${APP}\n\n` +
      "Команда ZekerFlex",
  },
};

/** De tekst voor deze taal; de aanroeper brengt een machinetaal eerst met basisLocale terug tot een van de vijf. */
export function btwTipMailTekst(taal: BasisLocale): BtwTipMailTekst {
  return BTW_TIP_MAIL[taal];
}

/** Het onderwerp in het Nederlands (voor de campagne in Beheer → Nieuwsbrief). */
export function btwTipOnderwerpNl(): string {
  return BTW_TIP_MAIL.nl.subject;
}

/** De Nederlandse tekst zonder persoonlijke gegevens (voor de campagne in Beheer → Nieuwsbrief). */
export function btwTipVoorbeeldTekstNl(): string {
  return (
    BTW_TIP_MAIL.nl.body.split("{naam}").join("[voornaam]") +
    "\n\nAlleen aan uitzendkrachten van 18 jaar en ouder, in hun eigen taal (Nederlands, Engels, Pools, Roemeens of Oekraïens; andere talen Engels), met een afmeldlink."
  );
}
