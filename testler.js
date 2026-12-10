/*!
 * kontrast — test paketi
 * Bilinen WCAG değerleri ve sınır durumları üzerinden renk motorunu doğrular.
 * Node:   node testler.js
 * Tarayıcı: testler.html
 * Lisans: MIT
 */
(function (kok) {
  "use strict";

  var K = (typeof module !== "undefined" && typeof require === "function")
    ? require("./assets/renk.js")
    : kok.Kontrast;

  var sonuclar = [];

  function kaydet(ad, gecti, ayrinti) {
    sonuclar.push({ ad: ad, gecti: !!gecti, ayrinti: ayrinti || "" });
  }

  function esit(ad, gercek, beklenen) {
    kaydet(ad, gercek === beklenen, "gercek=" + JSON.stringify(gercek) + " beklenen=" + JSON.stringify(beklenen));
  }

  function yakin(ad, gercek, beklenen, tolerans) {
    var tol = tolerans === undefined ? 0.02 : tolerans;
    var gecti = typeof gercek === "number" && Math.abs(gercek - beklenen) <= tol;
    kaydet(ad, gecti, "gercek=" + (typeof gercek === "number" ? gercek.toFixed(4) : gercek) +
      " beklenen=" + beklenen + " ±" + tol);
  }

  function dogru(ad, kosul, ayrinti) {
    kaydet(ad, kosul, ayrinti || "");
  }

  function calistir() {
    sonuclar = [];

    // --- ayrıştırma ---
    var siyah = K.hexToRgb("#000000");
    esit("#000000 kırmızı kanalı", siyah.r, 0);
    esit("#000000 yeşil kanalı", siyah.g, 0);
    esit("#000000 mavi kanalı", siyah.b, 0);

    var beyaz = K.hexToRgb("#fff");
    esit("#fff kısaltması -> 255", beyaz.r, 255);
    esit("#fff kısaltması -> 255 (g)", beyaz.g, 255);
    esit("#fff kısaltması -> 255 (b)", beyaz.b, 255);

    dogru("Eksik hane reddedilir", K.hexToRgb("#12345") === null);
    dogru("Alfalı hex reddedilir", K.hexToRgb("#fff8") === null);
    dogru("Alfasız 8 hane reddedilir", K.hexToRgb("#ffffffff") === null);
    dogru("Geçersiz harf reddedilir", K.hexToRgb("#gggggg") === null);

    esit("rgbToHex yuvarlar", K.rgbToHex({ r: 31, g: 41, b: 55 }), "#1f2937");
    esit("rgbToHex sınırlar", K.rgbToHex({ r: 300, g: -5, b: 128 }), "#ff0080");

    var kirmizi = K.cozumle("rgb(255, 0, 0)");
    esit("rgb() ayrıştırma", kirmizi.r, 255);
    dogru("rgb() alfası reddedilir", K.cozumle("rgb(255 0 0 / 50%)") === null);

    var yesil = K.cozumle("hsl(120 100% 50%)");
    esit("hsl() ayrıştırma (r)", yesil.r, 0);
    esit("hsl() ayrıştırma (g)", yesil.g, 255);
    esit("hsl() ayrıştırma (b)", yesil.b, 0);

    var adli = K.cozumle("beyaz");
    esit("Türkçe renk adı", adli.r + "," + adli.g + "," + adli.b, "255,255,255");
    dogru("Anlamsız metin reddedilir", K.cozumle("merhaba") === null);
    dogru("Boş girdi reddedilir", K.cozumle("") === null);

    // --- bağıl parlaklık ---
    yakin("Beyaz parlaklığı 1", K.bagilParlaklik({ r: 255, g: 255, b: 255 }), 1, 1e-9);
    yakin("Siyah parlaklığı 0", K.bagilParlaklik({ r: 0, g: 0, b: 0 }), 0, 1e-9);
    yakin("#808080 parlaklığı", K.bagilParlaklik({ r: 128, g: 128, b: 128 }), 0.2159, 0.002);

    // --- bilinen kontrast değerleri (WebAIM referansı) ---
    yakin("Siyah/beyaz = 21", K.kontrastOrani({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }), 21, 0.01);
    yakin("#767676/beyaz = 4.54", K.kontrastOrani(K.hexToRgb("#767676"), K.hexToRgb("#ffffff")), 4.54, 0.01);
    yakin("#777777/beyaz = 4.48", K.kontrastOrani(K.hexToRgb("#777777"), K.hexToRgb("#ffffff")), 4.48, 0.01);
    yakin("#595959/beyaz = 7.00", K.kontrastOrani(K.hexToRgb("#595959"), K.hexToRgb("#ffffff")), 7.0, 0.01);
    yakin("Kırmızı/beyaz = 4.00", K.kontrastOrani(K.hexToRgb("#ff0000"), K.hexToRgb("#ffffff")), 3.998, 0.01);
    yakin("Mavi/beyaz = 8.59", K.kontrastOrani(K.hexToRgb("#0000ff"), K.hexToRgb("#ffffff")), 8.592, 0.01);
    yakin("#1f2937/beyaz = 14.68", K.kontrastOrani(K.hexToRgb("#1f2937"), K.hexToRgb("#ffffff")), 14.68, 0.02);

    var ab = K.kontrastOrani(K.hexToRgb("#1d4ed8"), K.hexToRgb("#fef3c7"));
    var ba = K.kontrastOrani(K.hexToRgb("#fef3c7"), K.hexToRgb("#1d4ed8"));
    yakin("Oran simetriktir", ab, ba, 1e-12);

    // --- seviyeler ---
    var s45 = K.seviyeler(4.5);
    dogru("4.5 -> AA normal geçer", s45.aaNormal === true);
    dogru("4.5 -> AAA normal kalmaz", s45.aaaNormal === false);
    dogru("4.5 -> AA büyük geçer", s45.aaBuyuk === true);
    dogru("4.5 -> AAA büyük geçer", s45.aaaBuyuk === true);

    var s29 = K.seviyeler(2.9);
    dogru("2.9 -> hiçbir seviye geçmez", !s29.aaNormal && !s29.aaBuyuk && !s29.aaaNormal && !s29.aaaBuyuk);

    var s7 = K.seviyeler(7);
    dogru("7.0 -> AAA normal geçer", s7.aaaNormal === true);

    esit("Oran metni 2 hane", K.oranYazi(4.5), "4.50:1");

    // --- HSL gidiş-dönüş ---
    ["#1f2937", "#e11d48", "#0ea5e9", "#a3e635", "#f5f5f4"].forEach(function (hex) {
      var geri = K.rgbToHex(K.hslToRgb(K.rgbToHsl(K.hexToRgb(hex))));
      esit("HSL gidiş-dönüş " + hex, geri, hex);
    });

    // --- parlaklık monotonluğu ---
    var onceki = -1;
    var monoton = true;
    for (var l = 0; l <= 100; l += 10) {
      var p = K.bagilParlaklik(K.hslToRgb({ h: 210, s: 40, l: l }));
      if (p < onceki - 1e-12) monoton = false;
      onceki = p;
    }
    dogru("Açıklık arttıkça parlaklık artar", monoton);

    // --- öneri motoru ---
    var oneri = K.enYakinGecen(K.hexToRgb("#777777"), K.hexToRgb("#ffffff"), 4.5);
    dogru("Öneri üretildi (#777 -> AA)", oneri !== null);
    if (oneri) {
      dogru("Öneri hedefi karşılıyor", oneri.oran >= 4.5, "oran=" + oneri.oran.toFixed(3));
      dogru("Öneri gereklidir", oneri.gerekli === true);
      dogru("Öneri griliği korur", oneri.rgb.r === oneri.rgb.g && oneri.rgb.g === oneri.rgb.b,
        oneri.hex);
      dogru("Öneri en yakın tonu seçer", oneri.fark <= 2,
        "fark=" + oneri.fark.toFixed(2) + " hex=" + oneri.hex);
      dogru("Öneri koyulaştırır", oneri.yon === "koyu", oneri.yon);
    }

    var zaten = K.enYakinGecen(K.hexToRgb("#1f2937"), K.hexToRgb("#ffffff"), 4.5);
    dogru("Geçen renk için öneri gerekmez", zaten !== null && zaten.gerekli === false);
    if (zaten) esit("Geçen rengin hex'i korunur", zaten.hex, "#1f2937");

    // #777777 zeminin ulaşabileceği en yüksek oran 4.69'dur; 7:1 imkânsızdır.
    dogru("Ulaşılamaz hedefte null döner",
      K.enYakinGecen(K.hexToRgb("#ff0000"), K.hexToRgb("#777777"), 7) === null);

    var sari = K.enYakinGecen(K.hexToRgb("#ffff00"), K.hexToRgb("#ffffff"), 21);
    dogru("Sarı 21:1'e ancak siyaha inerek ulaşır",
      sari !== null && sari.oran >= 21 && sari.fark > 40,
      sari ? sari.hex + " fark=" + sari.fark.toFixed(1) : "null");

    var kirmiziOneri = K.enYakinGecen(K.hexToRgb("#ff0000"), K.hexToRgb("#ffffff"), 4.5);
    dogru("Kırmızı için öneri var", kirmiziOneri !== null);
    if (kirmiziOneri) {
      dogru("Kırmızı önerisi hedefi karşılar", kirmiziOneri.oran >= 4.5);
      dogru("Kırmızı tonu korunur (g=b=0)", kirmiziOneri.rgb.g === 0 && kirmiziOneri.rgb.b === 0,
        kirmiziOneri.hex);
      dogru("Kırmızı koyulaştırılır", kirmiziOneri.rgb.r < 255, kirmiziOneri.hex);
    }

    var tersYon = K.enYakinGecen(K.hexToRgb("#2b2b2b"), K.hexToRgb("#1f1f1f"), 3);
    dogru("Koyu zeminde açık ton önerilir", tersYon !== null && tersYon.yon === "acik",
      tersYon ? tersYon.hex : "null");

    // --- özet ---
    var gecen = sonuclar.filter(function (s) { return s.gecti; }).length;
    return { sonuclar: sonuclar, gecen: gecen, toplam: sonuclar.length, basarili: gecen === sonuclar.length };
  }

  kok.testleriCalistir = calistir;

  if (typeof module !== "undefined" && typeof require === "function" && require.main === module) {
    var sonuc = calistir();
    sonuc.sonuclar.forEach(function (s) {
      console.log((s.gecti ? "  GECTI" : "  KALDI") + "  " + s.ad + (s.gecti ? "" : "   [" + s.ayrinti + "]"));
    });
    console.log("");
    console.log(sonuc.gecen + "/" + sonuc.toplam + " test " + (sonuc.basarili ? "GECTI" : "BASARISIZ"));
    process.exit(sonuc.basarili ? 0 : 1);
  }
})(typeof window !== "undefined" ? window : globalThis);
