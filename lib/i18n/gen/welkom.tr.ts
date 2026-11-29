// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 1a6f81de54052fafd1089bb21fd4ee9098dc2969df9da133e60f214867cd0516
import type { WelkomDict } from "@/lib/i18n/welkom";
import type { DiepDeels } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "tr",
  "gemaakt": "2026-11-28T21:18:12.971Z",
  "model": "claude-sonnet-5-5",
  "bladeren": 21,
  "vertaald": 21,
  "steekproef": {
    "gekozen": 20,
    "klopt": 20,
    "percentage": 100
  }
} as const;

/** Juridisch staat hier niet: Deze tekst is in het Nederlands en Engels geldig. / This text is valid in Dutch and English. */
export const dict: DiepDeels<WelkomDict> = {
 "lang": "Dil",
 "carousel": "ZekerFlex’e hoş geldin",
 "slideOf": "Slayt {n} / {total}",
 "prev": "Önceki",
 "next": "İleri",
 "slides": [
  {
   "title": "İstediğin yerde ve zamanda çalış",
   "text": "Hangi işleri yapacağını sen seçersin; yakınında ve sana uygun saatlerde.",
   "alt": "Gülümseyen bir barista kapuçino dolduruyor"
  },
  {
   "title": "Birçok sektörde işler",
   "text": "Yeme-içme, lojistik, perakende, temizlik, bakım ve daha fazlası. Neler olduğuna bak ve uygulamada başvur.",
   "alt": "Dört esnek çalışan: bir depoda, bir etkinlik alanında, bir tadımda ve barın arkasında"
  },
  {
   "title": "Saatler ve ödeme halledildi",
   "text": "Saatlerin ve ödemen ZekerFlex üzerinden yürür. Çalışanlar için ücretsizdir.",
   "alt": "Kurye telefonuna bakıyor"
  }
 ],
 "create": "Hesap oluştur",
 "login": "Giriş yap",
 "back": "Geri",
 "loginHero": {
  "title": "Tekrar hoş geldin!",
  "subtitle": "Devam etmek için giriş yap."
 },
 "registerHero": {
  "title": "Hesap oluştur",
  "subtitle": "Çalışanlar için ücretsiz."
 }
};
