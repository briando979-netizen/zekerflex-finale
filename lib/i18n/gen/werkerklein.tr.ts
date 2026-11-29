// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 7ddb0cbefd8d777611cf0d6a768d007f702b3bf68916b751fe730cd3aed07ff9
import type { WerkerKleinDict } from "@/lib/i18n/werkerklein";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "tr",
  "gemaakt": "2026-11-29T21:32:46.667Z",
  "model": "claude-sonnet-5-5",
  "bladeren": 36,
  "vertaald": 36,
  "steekproef": {
    "gekozen": 20,
    "klopt": 19,
    "percentage": 95
  }
} as const;

/** Juridisch staat hier niet: Deze tekst is in het Nederlands en Engels geldig. / This text is valid in Dutch and English. */
export const dict: DiepDeels<WerkerKleinDict> = {
 "niveau": {
  "middelbaar": "Lise",
  "mbo": "Mesleki eğitim (MBO)",
  "hbo": "Yüksekokul (HBO)",
  "universiteit": "Üniversite"
 },
 "richting": {
  "gedrag": "Davranış ve Toplum",
  "economie": "Ekonomi, İşletme ve Yönetim",
  "communicatie": "İletişim, Pazarlama ve Personel",
  "financieel": "Finans ve Muhasebe",
  "gezondheid": "Sağlık, Spor ve Hareket",
  "horeca": "Otel-Restoran, Turizm ve Tesis Yönetimi",
  "informatica": "Bilişim ve Grafik Tasarım",
  "recht": "Hukuk ve Kamu Yönetimi",
  "landbouw": "Tarım ve Doğal Çevre",
  "techniek": "Teknik ve İnşaat",
  "onderwijs": "Eğitim ve Öğretim",
  "taal": "Dil ve Kültür",
  "logistiek": "Lojistik ve Taşımacılık",
  "zorg": "Bakım ve Sosyal Refah",
  "veiligheid": "Güvenlik",
  "overig": "Diğer"
 },
 "uitzendAanvraag": {
  "titel": "Geçici iş sözleşmesi talep et",
  "letOp": "Dikkat!",
  "letOpTekst": "Geçici iş bürosu seni işe alırsa, {klant} işe gelmeni bekler.",
  "zoKop": "Nasıl işliyor",
  "stappen": [
   "Talebin adın, e-posta adresin ve telefon numaranla birlikte şu büroya gider: {bureau}.",
   "Büro, geçici iş sözleşmenle ilgili 2 iş günü içinde seninle iletişime geçer.",
   "Sözleşmeyi imzalarsan büro seni planlar. İşi daha sonra “İşlerim” bölümünde görürsün."
  ],
  "dienst": "Vardiya",
  "uurloon": "Saatlik ücret",
  "uurloonUitleg": "saat başına brüt, büronun toplu iş sözleşmesine göre sabit",
  "bericht": "Büroya bir şey iletmek ister misin? (isteğe bağlı)",
  "berichtPlaats": "Örneğin deneyimin ya da ne zaman ulaşılabilir olduğun",
  "bevestig": "Talebini onayla",
  "annuleren": "İptal",
  "verstuurdKop": "Talep gönderildi",
  "verstuurdTekst": "Geçici iş sözleşmenle ilgili seninle şu büro iletişime geçecek: {bureau}."
 }
};
