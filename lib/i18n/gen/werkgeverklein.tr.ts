// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 941f433a402b1cd72af9aa0bac72338bdc51711bb164b7650e57af33b4a0899a
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "tr",
  "gemaakt": "2026-12-26T00:22:00.339Z",
  "model": "claude-sonnet-5-5",
  "bladeren": 380,
  "vertaald": 338,
  "steekproef": {
    "gekozen": 20,
    "klopt": 17,
    "percentage": 85
  }
} as const;

/** Juridisch staat hier niet: Deze tekst is in het Nederlands en Engels geldig. / This text is valid in Dutch and English. */
export const dict: DiepDeelsLijst<WerkgeverKleinDict> = {
 "hulp": {
  "knop": "Yardım",
  "titel": "Yardım merkezi",
  "onder": "ZekerFlex ile iyi çalışmak için her şey",
  "zoek": "Ne arıyorsun?",
  "sluit": "Kapat",
  "terug": "Geri",
  "tabs": {
   "home": "Ana sayfa",
   "hulp": "Yardım",
   "nieuws": "Haberler"
  },
  "home": {
   "vragen": [
    "Sık sorulan sorular",
    "Şirketlerin en çok sorduklarına hızlı yanıt"
   ],
   "handleidingen": [
    "Kılavuzlar",
    "Bilgi bankamızda adım adım anlatım"
   ],
   "chat": [
    "Bizimle sohbet et",
    "Ekibimizle doğrudan iletişim"
   ],
   "mail": [
    "Bize e-posta gönder",
    "Bir şey olmuyor mu? Yardım ederiz."
   ],
   "feedback": [
    "Geri bildirim ver",
    "Ne daha iyi olabilir? Hepsini okuyoruz."
   ],
   "community": [
    "ZekerFlex topluluğu",
    "Grubumuzda haberler, sorular ve fikirler"
   ],
   "status": {
    "titel": "Durum",
    "ok": "Her şey olması gerektiği gibi çalışıyor",
    "traag": "Bir bölüm normalden yavaş çalışıyor",
    "storing": "Bir arıza var; üzerinde çalışıyoruz",
    "onbekend": "Her şeyin çalışıp çalışmadığına bak"
   }
  },
  "hulp": {
   "titel": "Sık sorulan sorular",
   "leeg": "“{q}” için yanıt bulunamadı.",
   "vraagHet": "Sorunu sohbette sor",
   "alles": "Web sitesindeki tüm sık sorulan sorular"
  },
  "feedback": {
   "titel": "Geri bildirim ver",
   "uitleg": "Şirketler için ZekerFlex hakkında ne düşünüyorsun? Ne eksik, ne kullanışsız? Mesajın ekibimize ulaşır.",
   "veld": "Geri bildirimin",
   "plaatshouder": "Örn. şunun bir özetini görmek isterdim…",
   "stuur": "Gönder",
   "bezig": "Gönderiliyor…",
   "klaar": "Teşekkürler! Ekibimiz mesajını okuyacak.",
   "fout": "Gönderilemedi. Birazdan tekrar dene.",
   "teKort": "Biraz daha yaz, seni daha iyi anlayalım."
  },
  "nieuws": {
   "titel": "Uygulamada yenilikler",
   "nieuw": "Yeni"
  },
  "rondleiding": [
   "Uygulama turu",
   "Her şeyin yerini ve nasıl çalıştığını birkaç adımda öğren."
  ],
  "kennis": {
   "titel": "Bilgi bankasından",
   "alles": "Web sitesinde işverenler için yardım merkezi"
  },
  "vragen": [
   {
    "v": "Nasıl iş yayınlarım?",
    "a": "Başlangıç sayfanda İş yayınla düğmesini seç. Ne yapılacağını, ne zaman ve nerede olduğunu ve teklif ettiğin ücreti yaz. Sonra işe uyan çalışanlar onu görür ve başvurabilir.",
    "link": {
     "label": "İş yayınla"
    }
   },
   {
    "v": "ZekerFlex neden şirketimin bilgilerini istiyor?",
    "a": "İş yayınlamak ve başvurulara bakmak, kontrol olmadan hemen mümkündür; Başlangıç sayfanda ne aşamada olduğunu görürsün. Bir freelancer seçtiğinde birkaç bilgi daha isteriz: KVK numaran (Hollanda dışında KDV veya sicil numaran), şirketinin adı, bir irtibat kişisi ve sözleşmeyi kimin imzalayacağı. Böylece çalışanlar gerçek bir şirket olduğunu bilir. Seçimin saklanır ve planlayabilir hale gelince bildirim alırsın.",
    "link": {
     "label": "Başlangıç sayfasına git"
    }
   },
   {
    "v": "Kimi planlayacağımı nasıl seçerim?",
    "a": "İşi İşler altında aç. Orada kimin başvurduğunu görürsün. Planlamak istediğin çalışanı seç. Önce Sohbet'te ona mesaj gönderebilirsin.",
    "link": {
     "label": "İşler'e git"
    }
   },
   {
    "v": "Memnun kaldığım çalışanları tekrar isteyebilir miyim?",
    "a": "Onları Favoriler altında sakla. Seni takip eden çalışanlar ayrıca yeni bir iş yayınladığın anda bildirim alır.",
    "link": {
     "label": "Favoriler'e git"
    }
   },
   {
    "v": "Saatleri nasıl onaylarım?",
    "a": "İş bittikten sonra çalışan saatlerini gönderir. Saatleri onayla altında neyin beklediğini görürsün. Yalnızca onaylanan saatler faturalanır. Her seferinde kendin tıklamak istemiyor musun? Oradan otomatik onayı aç.",
    "link": {
     "label": "Saatleri onayla'ya git"
    }
   },
   {
    "v": "Faturalarımı nerede bulurum ve nasıl öderim?",
    "a": "Tüm faturaların Faturalar altındadır. Faturada ve ödeme sayfasında, banka havalesi dahil nasıl ödeneceği yazar. Parayı havale edersen ZekerFlex, tutar hesaba geçince faturayı ödendi olarak işaretler.",
    "link": {
     "label": "Faturalar'a git"
    }
   },
   {
    "v": "Personel maliyetlerimin ve mekânlarımın özetini nasıl hızlıca görürüm?",
    "a": "Şirket özeti'ni aç. Şirket türünü seç, örnek seti yükle ve rakamlarını gir: fte ve maliyetleriyle personel, mekânların (örneğin muayene odası sayısı) ve günün her diliminde ne kadar dolu oldukları. Ardından personel maliyeti yüzdesini, en yoğun anda gerçekten kaç mekâna ihtiyacın olduğunu, ne zaman yoğun ve sakin olduğunu ve bunun düzenin ve personel dağılımın için ne anlama geldiğini görürsün.",
    "link": {
     "label": "Şirket özeti'ne git"
    }
   },
   {
    "v": "Bir çalışanla nasıl iletişime geçerim?",
    "a": "Sohbet üzerinden. Metnin yanında fotoğraf ve belge gönderir, konum paylaşır (canlı da), mesajı sonraya zamanlar ve insanların kaydolabileceği bir randevu oluşturursun.",
    "link": {
     "label": "Sohbet'e git"
    }
   },
   {
    "v": "Bir iş arkadaşım da giriş yapabilir mi?",
    "a": "Evet. İş arkadaşlarını Ekip sayfasından davet et. Kendi hesaplarıyla giriş yaparlar.",
    "link": {
     "label": "Ekip'e git"
    }
   },
   {
    "v": "Bir çalışanı nasıl engellerim?",
    "a": "Engellenenler altında, işlerinde artık görmek istemediğin çalışanları yönetirsin. Engellenen bir çalışan seninle yeni bir konuşma da başlatamaz.",
    "link": {
     "label": "Engellenenler'e git"
    }
   },
   {
    "v": "Model sözleşmeleri nerede bulurum?",
    "a": "Model sözleşmeler altında kullanabileceğin sözleşmeler, Uyumluluk altında ise durumundaki çalışanlar için neleri halletmen gerektiği yer alır.",
    "link": {
     "label": "Model sözleşmeler'e git"
    }
   },
   {
    "v": "Bildirimleri nasıl alırım?",
    "a": "Üstteki zil yenilikleri gösterir; örneğin bir işe gelen başvuru veya bekleyen saatler. Ayarlar'dan telefon bildirimlerini aç; böylece ZekerFlex kapalıyken de alırsın.",
    "link": {
     "label": "Ayarlar'a git"
    }
   },
   {
    "v": "Bir çalışan veya iş ile ilgili sorun var. Bana kim yardım eder?",
    "a": "Bizimle sohbet et üzerinden mesaj gönder; en kısa sürede yardım ederiz. Konu işin kendisiyse, örneğin saatler veya adres, çalışana Sohbet'te mesaj gönder.",
    "link": {
     "label": "Bizimle sohbet et"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "15 Kasım 2026",
    "titel": "Yeni: Şirket özeti",
    "tekst": "Personelini, maliyetlerini ve mekânlarını birkaç dakikada gir. Personel maliyeti yüzdeni, en yoğun anda gerçekten kaç mekâna ihtiyacın olduğunu, ne zaman dolu olduklarını ve nerede iyileştirme yapabileceğini görürsün.",
    "link": {
     "label": "Şirket özeti'ne git"
    }
   },
   {
    "datum": "15 Kasım 2026",
    "titel": "Sohbette daha fazla olanak",
    "tekst": "Çıkartma gönder, konumunu canlı paylaş (15 dakika, 1 saat veya 8 saat), mesajı sonraya zamanla, 24 saatlik durum paylaş, bir kişiyi kart olarak paylaş ve insanların kaydolabileceği bir randevu oluştur. Hepsi Sohbet'te.",
    "link": {
     "label": "Sohbet'e git"
    }
   },
   {
    "datum": "14 Kasım 2026",
    "titel": "Banka havalesiyle ödeme",
    "tekst": "Faturada ve ödeme sayfasında artık banka havalesiyle nasıl ödeneceği de yazıyor. Tutar hesaba geçince ZekerFlex faturayı ödendi olarak işaretler.",
    "link": {
     "label": "Faturalar'a git"
    }
   },
   {
    "datum": "14 Kasım 2026",
    "titel": "İşin kayıt sırasında saklanır",
    "tekst": "Hesabın olmadan bir iş oluşturmaya başlarsan, kayıttan sonra seni hazır bekler. Yeniden doldurman gerekmez."
   },
   {
    "datum": "10 Kasım 2026",
    "titel": "Şirketinin adı her işte görünür",
    "tekst": "Çalışanlar, iş ayrı bir adreste olsa bile her işte ve bildirimlerinde hangi şirket için çalıştıklarını görür."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "Pazartesi",
   "Salı",
   "Çarşamba",
   "Perşembe",
   "Cuma",
   "Cumartesi",
   "Pazar"
  ],
  "dagdelen": [
   {
    "naam": "sabah",
    "tijd": "06.00–12.00"
   },
   {
    "naam": "öğleden sonra",
    "tijd": "12.00–18.00"
   },
   {
    "naam": "akşam",
    "tijd": "18.00–24.00"
   }
  ],
  "overig": "Diğer",
  "pagina": {
   "titel": "Şirket özeti",
   "eyebrow": "İçgörü",
   "subtitel": "Personelini, maliyetlerini ve mekânlarını birkaç dakikada gir. Personelinin ne kadara mal olduğunu, gerçekten kaç mekâna ihtiyacın olduğunu, ne zaman yoğun olduğunu ve neyi iyileştirebileceğini görürsün."
  },
  "tabs": {
   "label": "Şirket özeti bölümleri",
   "resultaat": "Sonuç",
   "gegevens": "Bilgiler",
   "personeel": "Personel",
   "ruimtes": "Mekânlar",
   "bezetting": "Doluluk"
  },
  "voortgang": {
   "titel": "Tablon ne kadar tam?",
   "aria": "Girilen bilgilerin tamlığı",
   "hint": "Tahmin yeterli. Ne kadar çok doldurursan o kadar kesin konuşabiliriz."
  },
  "balk": {
   "bewaar": "Kaydet",
   "bezig": "Kaydediliyor…",
   "gewijzigd": "Henüz kaydedilmemiş değişikliklerin var.",
   "klaar": "Her şey kaydedildi.",
   "bewaard": "Kaydedildi.",
   "fout": "Kaydedilemedi. Birazdan tekrar dene.",
   "alleenLezen": "Bu bilgileri görüntüleyebilirsin. Bir yönetici veya yerel müdür değiştirebilir."
  },
  "start": {
   "titel": "Şirket türünle başla",
   "tekst": "Bilgiler altında nasıl bir şirketin olduğunu seç ve örnek bir set yükle: ilgili mekânlar ve personel grupları hazır gelir. Sayıları ve rakamları sen girersin; sonucu biz hesaplarız.",
   "knop": "Bilgiler'e git"
  },
  "kpi": {
   "personeelPct": "Personel maliyeti, cironun %'si",
   "kostenPerFte": "Fte başına maliyet",
   "ruimtes": "Mekânlar",
   "gemBezetting": "Ortalama doluluk",
   "omzetPerFte": "Fte başına ciro",
   "huurPct": "Kira, cironun %'si",
   "omzetPerM2": "m² başına ciro",
   "m2PerFte": "Fte başına m²",
   "perJaar": "yılda {bedrag}",
   "doel": "hedef {pct}%",
   "fte": "{n} fte",
   "m2Samen": "toplam {n} m²",
   "vulPersoneelOmzet": "Personeli ve ciroyu gir",
   "vulFte": "Personel altında fte'yi gir",
   "vulOppervlakte": "m² için alanı gir",
   "vulDrukte": "Doluluk altında yoğunluğu gir",
   "overOpen": "açık gün dilimleri üzerinden, {n} mekân türü girildi",
   "kerncijfers": "Temel rakamlar",
   "meer": "Daha fazla rakam"
  },
  "signalen": {
   "kop": "Dikkat çekenler",
   "leeg": "Henüz özel bir şey yok. Daha fazlasını doldur, biz de bakalım.",
   "aandacht": "Dikkat",
   "info": "Bilgi",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Mekânlarını ekle",
     "waarom": "Mekânlar olmadan doluluk veya yerleşim hakkında bir şey söyleyemeyiz. Mekânlar altında şirket türün için örnek bir set seç veya kendin ekle."
    },
    "geen-bezetting": {
     "titel": "Mekânlarının ne zaman dolu olduğunu gir",
     "waarom": "Mekânların var ama ne kadar dolu olduklarını henüz girmedin. Doluluk altında her mekân için gün dilimine göre bir yüzde gir (tahmin yeterli); böylece nerede boş kapasite olduğunu görürsün."
    },
    "personeel-boven-doel": {
     "titel": "Personel maliyeti hedefinin {teveel} puan üzerinde",
     "waarom": "Personel maliyetin cironun {pct}%'si, hedefin {doel}%. Gerekenden fazla kişinin olduğu anlara bak (aşağıdaki plana bak) ve esnek çalışanları yalnızca yoğun anlarda kullan.",
     "waaromAnders": "Personel maliyetin cironun {pct}%'si, hedefin {doel}%. Bu yılda yaklaşık {bedrag} demek. Gerekenden fazla kişinin olduğu anlara bak (aşağıdaki plana bak) ve esnek çalışanları yalnızca yoğun anlarda kullan.",
     "actie": "Yoğun bir an için iş yayınla"
    },
    "personeel-binnen-doel": {
     "titel": "Personel maliyeti hedefin içinde",
     "waarom": "Cironun {pct}%'si, hedefin {doel}%."
    },
    "personeel-doel": {
     "titel": "Personel maliyeti cironun {pct}%'si",
     "waarom": "Bilgiler altında bu yüzde için bir hedef belirle; üzerinde mi altında mı olduğunu gösterelim. Başka şirketlerle karşılaştırma yapmıyoruz: sonuç işinin türüne çok bağlı."
    },
    "personeel-omzet": {
     "titel": "Personel maliyeti yüzdesi için ciroyu gir",
     "waarom": "Personel var ama henüz yıllık ciro (veya bütçe) yok. O olmadan yüzdeyi hesaplayamayız."
    },
    "rustig": {
     "titel": "{naam} ortalama {gemiddeld}% dolu",
     "waarom": "Bu, sen hedef belirlemediğin sürece kullandığımız {grens}% sınırının altında. Kullanımı başka bir bölümle paylaşabilir, oraya başka etkinlikler planlayabilir veya mekâna başka bir işlev verebilirsin.",
     "waaromAnders": "Bu, {grens}% hedefinin altında. Kullanımı başka bir bölümle paylaşabilir, oraya başka etkinlikler planlayabilir veya mekâna başka bir işlev verebilirsin.",
     "erbij": "Bu mekânlar çalışma saatlerin içinde toplamda haftada yaklaşık {uren} saat boş kalıyor."
    },
    "minder-nodig": {
     "titel": "{naam}: en yoğun anda {aantal} mekândan {nodig} tanesi gerekiyor",
     "waarom": "En yoğun an: {plek} ({pct}% dolu). O sırada {leeg} tanesi boş. Bu, kaldırılmaları gerektiği anlamına gelmez: yoğunluğu yayıp yayamayacağını ve mekânı başka şekilde kullanıp kullanamayacağını hesapla."
    },
    "vol": {
     "titel": "{naam}: {plek} doluluk {pct}%",
     "waarom": "Bu anda uzamalar veya ek bir randevu için neredeyse hiç yer kalmıyor. Bu anı daha sakin gün dilimlerine yayıp yayamayacağına bak."
    },
    "spreiding": {
     "titel": "Yoğunluk haftaya dengesiz dağılmış",
     "waarom": "En yoğun gün dilimi {piekPlek} ({piekPct}%), en sakini {dalPlek} ({dalPct}%): {verschil} puan fark. Zirvede daha fazla, sakin zamanda daha az kişiye ihtiyacın varsa, zirvede kadrolu personel yerine esnek çalışan kullanabilirsin.",
     "actie": "Yoğun zaman için iş yayınla"
    },
    "m2-per-fte": {
     "titel": "Fte başına {m2fte} m² alan",
     "waarom": "{m2} m² mekânın ve {fte} fte'n var. Bu rakamı önceki bir yılla veya kendi başka bir şubenle karşılaştır; genel bir norm vermiyoruz."
    }
   }
  },
  "rooster": {
   "kop": "Ne zaman yoğun",
   "uitleg": "Tüm mekânlarının gün dilimine göre ortalama doluluğu. Koyu renk daha yoğun; çizgi kapalı veya girilmemiş demektir.",
   "piekDal": "En yoğun an {piek} ({piekPct}%), en sakini {dal} ({dalPct}%).",
   "gesloten": "kapalı veya girilmemiş",
   "bezet": "{pct}% dolu",
   "caption": "Güne ve gün dilimine göre ortalama doluluk"
  },
  "perRuimte": {
   "kop": "Mekân başına",
   "caption": "Mekân başına doluluk ve kapasite",
   "ruimte": "Mekân",
   "aantal": "Adet",
   "gemBezet": "Ort. dolu",
   "nodig": "Zirvede gereken",
   "leeg": "Zirvede boş",
   "uren": "Haftada boş saat",
   "noot": "Yukarıdaki her şey senin girdiklerinden gelir; başka şirketlerle karşılaştırmıyoruz."
  },
  "gegevens": {
   "bedrijfKop": "Ne tür bir şirket?",
   "soort": "Şirket türü",
   "soortUitleg": "Bununla mekânların ve personel gruplarının adlarını önceden dolduruyoruz. Sayıları ve rakamları sen girersin.",
   "jaar": "Rakamlar hangi yıla ait?",
   "voorbeeld": "Örnek seti yükle: {soort}",
   "vervangVraag": "Bu, mevcut mekânlarını ve personel gruplarını örnek setteki adlarla değiştirir. Girdiğin sayılar ve doluluk kaybolur. Devam edilsin mi?",
   "ja": "Evet, değiştir",
   "nee": "Hayır, olduğu gibi kalsın",
   "geldKop": "Para",
   "geldUitleg": "Yıllık, tam euro olarak. Tahmin yeterli.",
   "omzet": "Ciro veya bütçe",
   "personeelskosten": "Toplam personel maliyeti",
   "personeelskostenUitleg": "Yalnızca Personel altında grup başına girmiyorsan. İşveren giderlerini de dahil et.",
   "huur": "Mekânların kirası",
   "perJaarEenheid": "yılda €",
   "doelenKop": "Kendi hedeflerin",
   "doelenUitleg": "Nereye varmak istiyorsun? Başka şirketlerle değil, kendi hedefinle karşılaştırırız. Boş bırakabilirsin.",
   "doelPersoneel": "Personel maliyeti hedefi",
   "doelPersoneelEenheid": "cironun %'si",
   "doelBezetting": "Mekân doluluk hedefi",
   "doelBezettingEenheid": "% dolu",
   "doelBezettingUitleg": "Ortalaması bunun altında kalan mekânlar uyarı alır. Hedef yoksa 40% kullanırız.",
   "openKop": "Ne zaman açıksın?",
   "openUitleg": "Mekânlarının kullanıldığı gün dilimlerini işaretle. Doluluğa yalnızca bunlar sayılır.",
   "openCaption": "Güne göre açık gün dilimleri",
   "openLabel": "{dag} {deel} açık"
  },
  "personeel": {
   "uitleg": "Fte (tam zamanlı eşdeğer) sayıları ve işveren giderleri dahil yıllık maliyetleriyle personel grupları. Yalnızca toplamı mı biliyorsun? Bilgiler altında gir.",
   "groep": "Grup",
   "fte": "Fte sayısı",
   "kosten": "Maliyet",
   "verwijder": "{naam} grubunu sil",
   "leeg": "Henüz grup yok. Bir tane ekle veya Bilgiler altında örnek bir set yükle.",
   "voeg": "+ Grup ekle"
  },
  "ruimtes": {
   "uitleg": "Mekân türü başına bir satır. 12 aynı muayene odan mı var? O zaman adedi 12 olan tek satır. Alan, tek bir mekânın alanıdır. Bölüm ve kat, her şeyin nasıl yerleştiğini görmeye yardımcı olur.",
   "naam": "Ad",
   "soort": "Tür",
   "soortUitleg": "Örneğin muayene odası veya derslik",
   "aantal": "Adet",
   "m2": "Mekân başına alan",
   "plekken": "Mekân başına yer",
   "plekkenUitleg": "Sandalye, yatak veya çalışma istasyonu",
   "afdeling": "Bölüm",
   "verdieping": "Kat",
   "notitie": "Not",
   "notitieUitleg": "Örneğin: bekleme salonuna bitişik",
   "verwijder": "{naam} mekânını sil",
   "leeg": "Henüz mekân yok. Bir tane ekle veya Bilgiler altında şirket türün için örnek bir set yükle.",
   "voeg": "+ Mekân ekle",
   "nieuwNaam": "Yeni mekân",
   "nieuweGroep": "Yeni grup"
  },
  "bezetting": {
   "uitleg": "Her gün diliminde (bu türdeki) mekânların ortalama yüzde kaçı dolu? Tahmin yeterli. Açık olmadığın dilimleri doldurma; bu doğru değilse Bilgiler altında açık olarak işaretle.",
   "eerst": "Önce Mekânlar altında mekân ekle.",
   "ruimte": "Mekân",
   "vul": "Tüm açık gün dilimlerini şununla doldur (%)",
   "vulKnop": "Doldur",
   "kopieer": "Tüm mekânlara kopyala",
   "geenOpen": "Açık olarak işaretlenmiş gün dilimi yok. Bilgiler altında ne zaman açık olduğunu belirt.",
   "caption": "{naam} doluluğu, güne ve gün dilimine göre, yüzde olarak",
   "cel": "{naam}, {dag} {deel}, doluluk yüzdesi{gesloten}",
   "gesloten": "(kapalı)"
  }
 },
 "rondleiding": {
  "stap": "Adım {n}/{m}",
  "volgende": "İleri",
  "vorige": "Geri",
  "overslaan": "Atla",
  "klaar": "Tamam",
  "opnieuw": [
   "Uygulama turu",
   "Her şeyin yerini ve nasıl çalıştığını birkaç adımda öğren."
  ],
  "stappen": {
   "welkom": [
    "ZekerFlex'e hoş geldin",
    "Birkaç adımda şirket olarak her şeyi nerede bulacağını gösteriyoruz: iş yayınlamak, kişi seçmek, saatleri onaylamak ve ödemek. İstediğin zaman atlayabilirsin."
   ],
   "klus": [
    "İş yayınlamak",
    "İş yayınla'yı seç; ne yapılacağını, ne zaman ve nerede olduğunu ve teklif ettiğin ücreti yaz. Sonra uygun çalışanlar onu görür. Tüm işlerin İşler altındadır."
   ],
   "inplannen": [
    "Birini planlamak",
    "İşler altında bir iş aç: kimin başvurduğunu görürsün. Planlamak istediğin çalışanı seç. Önce Sohbet'te mesaj gönderebilirsin. Birini seçtiğinde şirketin henüz kontrol edilmemişse önce birkaç şirket bilgisi isteriz; seçimin saklanır."
   ],
   "uren": [
    "Saatleri onaylamak",
    "İş bittikten sonra çalışan saatlerini gönderir. Saatleri onayla altında onaylar veya düzeltirsin. Yalnızca onaylanan saatler faturalanır; otomatik onayı oradan açabilirsin."
   ],
   "facturen": [
    "Faturalar ve ödeme",
    "Tüm faturaların Faturalar altındadır. Çevrimiçi veya banka havalesiyle ödeyebilirsin; nasıl yapılacağı faturada ve ödeme sayfasında yazar."
   ],
   "chat": [
    "Çalışanlarla sohbet",
    "Sohbet'ten mesaj, fotoğraf ve belge gönderir, konum paylaşır, mesajı sonraya zamanlar veya insanların kaydolabileceği bir randevu oluşturursun."
   ],
   "hulp": [
    "Yardım ve kılavuzlar",
    "Soru işaretinde sık sorulan soruları, haberleri, kılavuzları ve ekibimizle sohbeti bulursun. Yardım merkezi menüde de vardır. Turu oradan her zaman yeniden başlatabilirsin."
   ]
  }
 },
 "kaart": {
  "title": "İlk işin",
  "sub": "{totaal} adımdan {nog} tanesi kaldı, yaklaşık {min} dk.",
  "stepOf": "Adım {n}/{totaal}",
  "minutes": "± {min} dk",
  "minutesNul": "sana haber vereceğiz",
  "optional": "ipucu",
  "start": "Devam"
 },
 "stappen": {
  "org": {
   "title": "Nasıl bir şirket olduğunu anlat",
   "why": "Böylece yeni bir işte sana uygun adayları gösteririz."
  },
  "adres": {
   "title": "İş yerinin adresini onayla",
   "why": "Freelancer'lar nerede çalışacaklarını görür; biz de adresine olan yol sürelerini hesaplarız."
  },
  "profiel": {
   "title": "Şirket profiline bak",
   "why": "Şirket adı, iletişim bilgileri ve logo: freelancer'lar kim olduğunu hemen görür."
  },
  "email": {
   "title": "E-posta adresini onayla",
   "why": "Böylece adresin sana ait olduğunu biliriz. Onay olmadan başvurular ve saatler hakkında bildirim göndermeyiz."
  },
  "klus": {
   "title": "İlk işini yayınla",
   "why": "İş yayınlamak birkaç dakika sürer. Hemen yayına girer ve bölgendeki freelancer'lar başvurabilir."
  },
  "reacties": {
   "title": "İşine gelen başvurulara bak",
   "why": "Bir freelancer başvurunca bildirim alırsın. Kim olduğunu, kaç kez işe geldiğini ve ne istediğini görürsün."
  },
  "kiezen": {
   "title": "Bir freelancer seç",
   "why": "Kimi planlamak istediğini seç. Ardından birkaç şirket bilgisi isteriz; seçimin saklanır."
  },
  "afronden": {
   "title": "Başlangıcını tamamla",
   "why": "Birini planladığında başlangıcın tamamlanır."
  }
 },
 "samen": {
  "groep": {
   "planning": "Planlama",
   "uren": "Saatler",
   "werkers": "Çalışanlarım",
   "regels": "Kurallar ve sözleşmeler",
   "cijfers": "Rakamlar",
   "chat": "Sohbet"
  },
  "tab": {
   "kalender": "Takvim",
   "week": "Haftalık plan",
   "planner": "Vardiya planlayıcı",
   "agenda": "Ajanda",
   "uren": "Onayla",
   "inchecken": "QR kodla check-in",
   "favorieten": "Favoriler",
   "bewaard": "Kaydedilenler",
   "geblokkeerd": "Engellenenler",
   "compliance": "Uyumluluk",
   "rapportages": "Raporlar",
   "inkaart": "Şirket özeti",
   "berichten": "Mesajlar",
   "assistent": "Asistan"
  }
 },
 "melding": {
  "tegenbodTitel": "Yeni karşı teklif",
  "tegenbodBody": "{naam}, {dienst} için € {tarief}/saat teklif ediyor.",
  "reactieTitel": "Yeni başvuru",
  "reactieBody": "{naam} şu işi yapmak istiyor: {dienst}. İş başlamadan seçimini yap.",
  "urenEen": "Onaylanacak {n} saat çizelgesi",
  "urenMeer": "Onaylanacak {n} saat çizelgesi",
  "urenBody": "Çalışanlarının ödemesi başlayabilsin diye onayla.",
  "nietVolTitel": "Vardiya henüz dolmadı",
  "nietVolBody": "{dienst}: {vrij} boş yer, {uren} saat sonra başlıyor."
 },
 "aanbreng": {
  "tipVan": "ZekerFlex çalışanı {naam} adlı kişinin önerisiyle kaydoluyorsun.",
  "tipVanWerker": "Bir ZekerFlex çalışanının önerisiyle kaydoluyorsun."
 }
};
