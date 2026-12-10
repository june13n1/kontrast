/*!
 * kontrast — arayüz mantığı
 * Lisans: MIT
 */
(function () {
  "use strict";

  var K = window.Kontrast;
  if (!K) return;

  var $ = function (id) { return document.getElementById(id); };

  var HEDEFLER = {
    "aa-normal": { ad: "AA\u00A0·\u00A0normal\u00A0metin", oran: 4.5 },
    "aa-buyuk": { ad: "AA\u00A0·\u00A0büyük\u00A0metin", oran: 3 },
    "aaa-normal": { ad: "AAA\u00A0·\u00A0normal\u00A0metin", oran: 7 },
    "aaa-buyuk": { ad: "AAA\u00A0·\u00A0büyük\u00A0metin", oran: 4.5 }
  };

  var ROZETLER = [
    { anahtar: "aa-normal", ad: "AA\u00A0·\u00A0normal", esik: 4.5 },
    { anahtar: "aaa-normal", ad: "AAA\u00A0·\u00A0normal", esik: 7 },
    { anahtar: "aa-buyuk", ad: "AA\u00A0·\u00A0büyük", esik: 3 },
    { anahtar: "aaa-buyuk", ad: "AAA\u00A0·\u00A0büyük", esik: 4.5 },
    { anahtar: "arayuz", ad: "Arayüz bileşeni", esik: 3 }
  ];

  var TABLO = [
    { kullanim: "Normal metin", seviye: "AA", esik: 4.5 },
    { kullanim: "Normal metin", seviye: "AAA", esik: 7 },
    { kullanim: "Büyük metin (24 px+)", seviye: "AA", esik: 3 },
    { kullanim: "Büyük metin (24 px+)", seviye: "AAA", esik: 4.5 },
    { kullanim: "Arayüz bileşeni / grafik", seviye: "AA", esik: 3 }
  ];

  var ORNEKLER = [
    { ad: "Koyu tema", metin: "#e7e7e4", arka: "#111315" },
    { ad: "Marka mavisi", metin: "#ffffff", arka: "#1d4ed8" },
    { ad: "Uyarı sarısı", metin: "#3b2300", arka: "#fbbf24" },
    { ad: "Sınırda gri", metin: "#777777", arka: "#ffffff" }
  ];

  var DEPO_ANAHTAR = "kontrast:son";
  var GECMIS_ANAHTAR = "kontrast:gecmis";
  var GECMIS_SINIR = 6;

  var durum = { metin: "#777777", arka: "#ffffff", hedef: "aa-normal" };
  var kayitZaman = null;
  var duyuruZaman = null;

  var el = {
    metinHex: $("metin-hex"),
    metinSecici: $("metin-secici"),
    metinRgb: $("metin-rgb"),
    metinHata: $("metin-hata"),
    metinDamla: $("metin-damla"),
    arkaHex: $("arka-hex"),
    arkaSecici: $("arka-secici"),
    arkaRgb: $("arka-rgb"),
    arkaHata: $("arka-hata"),
    arkaDamla: $("arka-damla"),
    takas: $("takas"),
    hedef: $("hedef"),
    oran: $("oran"),
    oranYorum: $("oran-yorum"),
    onizleme: $("onizleme"),
    rozetler: $("rozetler"),
    oneriler: $("oneriler"),
    oneriAciklama: $("oneri-aciklama"),
    oneriBaslik: $("oneri-baslik"),
    lMetin: $("l-metin"),
    lArka: $("l-arka"),
    formulIslem: $("formul-islem"),
    formulSonuc: $("formul-sonuc"),
    esikTablo: $("esik-tablo"),
    ornekler: $("ornekler"),
    gecmis: $("gecmis"),
    gecmisAlan: $("gecmis-alan"),
    duyuru: $("duyuru")
  };

  // ---------------- yardımcılar ----------------

  function hexYaz(hex) { return hex.toUpperCase(); }

  function rgbYazi(rgb) { return "rgb(" + rgb.r + " " + rgb.g + " " + rgb.b + ")"; }

  function guvenliDepoAl(anahtar) {
    try { return window.localStorage.getItem(anahtar); } catch (e) { return null; }
  }

  function guvenliDepoYaz(anahtar, deger) {
    try { window.localStorage.setItem(anahtar, deger); return true; } catch (e) { return false; }
  }

  function kopyala(metin, dugme) {
    var eski = dugme.textContent;
    function geri() {
      dugme.textContent = "Kopyalandı ✓";
      window.setTimeout(function () { dugme.textContent = eski; }, 1300);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(metin).then(geri, function () { eskiYontem(); });
    } else {
      eskiYontem();
    }
    function eskiYontem() {
      var alan = document.createElement("textarea");
      alan.value = metin;
      alan.setAttribute("readonly", "");
      alan.style.position = "fixed";
      alan.style.top = "-1000px";
      document.body.appendChild(alan);
      alan.select();
      try { document.execCommand("copy"); geri(); } catch (e) { /* sessiz */ }
      document.body.removeChild(alan);
    }
  }

  // ---------------- durum ----------------

  function baslangicDurumu() {
    var hash = window.location.hash.replace(/^#/, "");
    if (hash) {
      try {
        var p = new URLSearchParams(hash);
        var m = p.get("m"), a = p.get("a"), t = p.get("t");
        if (m && K.hexToRgb(m)) durum.metin = "#" + m.replace(/^#/, "").toLowerCase();
        if (a && K.hexToRgb(a)) durum.arka = "#" + a.replace(/^#/, "").toLowerCase();
        if (t && HEDEFLER[t]) durum.hedef = t;
        return;
      } catch (e) { /* bozuk hash yok sayılır */ }
    }
    var kayit = guvenliDepoAl(DEPO_ANAHTAR);
    if (kayit) {
      try {
        var d = JSON.parse(kayit);
        if (d && K.hexToRgb(d.metin)) durum.metin = d.metin;
        if (d && K.hexToRgb(d.arka)) durum.arka = d.arka;
        if (d && HEDEFLER[d.hedef]) durum.hedef = d.hedef;
      } catch (e) { /* bozuk kayıt yok sayılır */ }
    }
  }

  function hashYaz() {
    var p = new URLSearchParams();
    p.set("m", durum.metin.replace("#", ""));
    p.set("a", durum.arka.replace("#", ""));
    p.set("t", durum.hedef);
    try { window.history.replaceState(null, "", "#" + p.toString()); } catch (e) { /* file:// */ }
  }

  function kaydet() {
    if (kayitZaman) { window.clearTimeout(kayitZaman); kayitZaman = null; }
    guvenliDepoYaz(DEPO_ANAHTAR, JSON.stringify(durum));
    hashYaz();
  }

  function kaydetGecikmeli() {
    if (kayitZaman) window.clearTimeout(kayitZaman);
    kayitZaman = window.setTimeout(kaydet, 700);
  }

  function duyur(metin) {
    if (duyuruZaman) window.clearTimeout(duyuruZaman);
    duyuruZaman = window.setTimeout(function () { el.duyuru.textContent = metin; }, 450);
  }

  function hataGoster(rol, mesaj) {
    var girdi = rol === "metin" ? el.metinHex : el.arkaHex;
    var kutu = rol === "metin" ? el.metinHata : el.arkaHata;
    if (mesaj) {
      girdi.setAttribute("aria-invalid", "true");
      kutu.textContent = mesaj;
      kutu.hidden = false;
    } else {
      girdi.removeAttribute("aria-invalid");
      kutu.textContent = "";
      kutu.hidden = true;
    }
  }

  // ---------------- çizim ----------------

  function ciz() {
    var metinRgb = K.hexToRgb(durum.metin);
    var arkaRgb = K.hexToRgb(durum.arka);
    var oran = K.kontrastOrani(metinRgb, arkaRgb);
    var hedef = HEDEFLER[durum.hedef];

    // girdiler
    if (document.activeElement !== el.metinHex) el.metinHex.value = hexYaz(durum.metin);
    if (document.activeElement !== el.arkaHex) el.arkaHex.value = hexYaz(durum.arka);
    el.metinSecici.value = durum.metin;
    el.arkaSecici.value = durum.arka;
    el.metinRgb.textContent = rgbYazi(metinRgb);
    el.arkaRgb.textContent = rgbYazi(arkaRgb);

    // oran
    el.oran.textContent = oran.toFixed(2);
    var yorum, sinif;
    if (oran >= 7) {
      yorum = "AAA normal metin dahil tüm eşikleri geçiyor.";
      sinif = "gecer";
    } else if (oran >= 4.5) {
      yorum = "AA normal metni geçiyor; AAA için yetersiz.";
      sinif = "gecer";
    } else if (oran >= 3) {
      yorum = "Yalnızca büyük metin ve arayüz bileşenleri için yeterli.";
      sinif = "gecmez";
    } else {
      yorum = "Hiçbir metin eşiğini karşılamıyor.";
      sinif = "gecmez";
    }
    el.oranYorum.textContent = yorum + " Hedef:\u00A0" + hedef.ad + " (" + hedef.oran + ":1).";
    el.oranYorum.className = "oran-yorum " + sinif;

    // önizleme
    el.onizleme.style.backgroundColor = durum.arka;
    el.onizleme.style.color = durum.metin;

    // rozetler
    el.rozetler.textContent = "";
    ROZETLER.forEach(function (r) {
      var liste = document.createElement("li");
      var gecer = oran >= r.esik;
      liste.className = "rozet " + (gecer ? "gecer" : "gecmez");
      if (r.anahtar === durum.hedef) liste.classList.add("hedef-rozet");

      var isaret = document.createElement("span");
      isaret.className = "rozet-isaret";
      isaret.setAttribute("aria-hidden", "true");
      isaret.textContent = gecer ? "✓" : "×";

      var metin = document.createElement("span");
      metin.textContent = r.ad + (gecer ? " geçti" : " geçmedi");

      liste.appendChild(isaret);
      liste.appendChild(metin);

      if (r.anahtar === durum.hedef) {
        var hedefIsaret = document.createElement("span");
        hedefIsaret.className = "hedef-isaret";
        hedefIsaret.textContent = "hedef";
        liste.appendChild(hedefIsaret);
      }
      el.rozetler.appendChild(liste);
    });

    // formül
    var lm = K.bagilParlaklik(metinRgb);
    var la = K.bagilParlaklik(arkaRgb);
    var acik = Math.max(lm, la), koyu = Math.min(lm, la);
    el.lMetin.textContent = lm.toFixed(4);
    el.lArka.textContent = la.toFixed(4);
    el.formulIslem.textContent = "(" + (acik + 0.05).toFixed(4) + ") / (" + (koyu + 0.05).toFixed(4) + ")";
    el.formulSonuc.textContent = K.oranYazi(oran);

    // eşik tablosu
    el.esikTablo.textContent = "";
    TABLO.forEach(function (satir) {
      var tr = document.createElement("tr");
      var gecer = oran >= satir.esik;

      var td1 = document.createElement("td");
      td1.textContent = satir.kullanim;
      var td2 = document.createElement("td");
      td2.textContent = satir.seviye;
      var td3 = document.createElement("td");
      td3.className = "sayi";
      td3.textContent = satir.esik + ":1";
      var td4 = document.createElement("td");
      td4.className = "durum " + (gecer ? "gecer" : "gecmez");
      td4.textContent = gecer ? "✓ geçti" : "× geçmedi";

      tr.appendChild(td1);
      tr.appendChild(td2);
      tr.appendChild(td3);
      tr.appendChild(td4);
      el.esikTablo.appendChild(tr);
    });

    onerileriCiz(metinRgb, arkaRgb, oran, hedef);

    duyur("Kontrast oranı " + oran.toFixed(2) + ":1. " + yorum);
  }

  // ---------------- öneriler ----------------

  function sonrakiHedef(anahtar) {
    if (anahtar === "aa-normal") return { ad: "AAA · normal metin", oran: 7 };
    if (anahtar === "aa-buyuk") return { ad: "AAA · büyük metin", oran: 4.5 };
    return null;
  }

  function onerileriCiz(metinRgb, arkaRgb, oran, hedef) {
    var metinOneri = K.enYakinGecen(metinRgb, arkaRgb, hedef.oran);
    var arkaOneri = K.enYakinGecen(arkaRgb, metinRgb, hedef.oran);

    // Hedef zaten karşılanıyorsa bir üst eşiği öner; aksi halde mevcut hedefte kal.
    var ust = null;
    if (oran >= hedef.oran) {
      var aday = sonrakiHedef(durum.hedef);
      if (aday && oran < aday.oran) {
        ust = aday;
        metinOneri = K.enYakinGecen(metinRgb, arkaRgb, aday.oran);
        arkaOneri = K.enYakinGecen(arkaRgb, metinRgb, aday.oran);
      }
    }

    el.oneriler.textContent = "";

    var enKucuk = null;
    if (metinOneri && arkaOneri && metinOneri.gerekli && arkaOneri.gerekli) {
      enKucuk = metinOneri.fark <= arkaOneri.fark ? "metin" : "arka";
    }
    var ikisiDeYok = !metinOneri && !arkaOneri;
    el.oneriBaslik.textContent = ust ? "Bir üst eşik için" : "Hedefe ulaşmak için";

    if (ust) {
      el.oneriAciklama.textContent = hedef.ad + " eşiği zaten karşılanıyor (" + oran.toFixed(2) +
        ":1). Aşağıdakiler bir üst eşik olan " + ust.ad + " (" + ust.oran + ":1) için.";
    } else {
      el.oneriAciklama.textContent = "Tonu koruyup yalnızca açıklığı değiştirerek " + hedef.ad +
        " (" + hedef.oran + ":1) eşiğine en yakın çözümü önerir.";
    }

    el.oneriler.appendChild(oneriKart({
      baslik: ust ? "Yazı rengi · " + ust.ad : "Yazı rengi",
      rol: "metin",
      mevcut: metinRgb,
      oneri: metinOneri,
      hedefOran: ust ? ust.oran : hedef.oran,
      enKucuk: enKucuk === "metin",
      ikisiDeYok: ikisiDeYok
    }));

    el.oneriler.appendChild(oneriKart({
      baslik: ust ? "Arka plan · " + ust.ad : "Arka plan",
      rol: "arka",
      mevcut: arkaRgb,
      oneri: arkaOneri,
      hedefOran: ust ? ust.oran : hedef.oran,
      enKucuk: enKucuk === "arka",
      ikisiDeYok: ikisiDeYok
    }));
  }

  function oneriKart(ayar) {
    var kart = document.createElement("div");
    kart.className = "oneri-kart";

    var baslikSatir = document.createElement("div");
    baslikSatir.className = "oneri-baslik-satir";
    var baslik = document.createElement("p");
    baslik.className = "oneri-baslik";
    baslik.textContent = ayar.baslik;
    baslikSatir.appendChild(baslik);
    if (ayar.enKucuk && ayar.oneri && ayar.oneri.gerekli) {
      var etiket = document.createElement("span");
      etiket.className = "oneri-etiket";
      etiket.textContent = "en küçük değişiklik";
      baslikSatir.appendChild(etiket);
    }
    kart.appendChild(baslikSatir);

    if (!ayar.oneri) {
      kart.classList.add("yok");
      var not = document.createElement("p");
      not.className = "oneri-not";
      not.textContent = ayar.ikisiDeYok
        ? "Bu iki renkle bu eşiğe ulaşılamıyor. Daha düşük bir hedef seçmek gerekiyor."
        : "Bu renkle hedefe ulaşılamıyor; diğer renk üzerinden çözüm önerildi.";
      kart.appendChild(not);
      return kart;
    }

    if (!ayar.oneri.gerekli) {
      kart.classList.add("tamam");
      var govde = document.createElement("div");
      govde.className = "oneri-govde";

      var ok = document.createElement("span");
      ok.className = "ok";
      ok.style.backgroundColor = ayar.oneri.hex;
      var bilgi = document.createElement("div");
      bilgi.className = "oneri-bilgi";
      var hex = document.createElement("p");
      hex.className = "oneri-hex";
      hex.textContent = hexYaz(ayar.oneri.hex);
      var oran = document.createElement("p");
      oran.className = "oneri-oran";
      oran.textContent = K.oranYazi(ayar.oneri.oran) + " · hedef karşılanıyor";
      bilgi.appendChild(hex);
      bilgi.appendChild(oran);
      govde.appendChild(ok);
      govde.appendChild(bilgi);
      kart.appendChild(govde);

      var not2 = document.createElement("p");
      not2.className = "oneri-not";
      not2.textContent = "Değişiklik gerekmiyor.";
      kart.appendChild(not2);

      var eylem = document.createElement("div");
      eylem.className = "oneri-eylem";
      var kopya = document.createElement("button");
      kopya.type = "button";
      kopya.className = "dugme";
      kopya.textContent = "Kodu kopyala";
      kopya.addEventListener("click", function () {
        kopyala(hexYaz(durum[ayar.rol]), kopya);
      });
      eylem.appendChild(kopya);
      kart.appendChild(eylem);
      return kart;
    }

    var govde2 = document.createElement("div");
    govde2.className = "oneri-govde";

    var ok2 = document.createElement("span");
    ok2.className = "ok";
    ok2.style.backgroundColor = ayar.oneri.hex;

    var bilgi2 = document.createElement("div");
    bilgi2.className = "oneri-bilgi";
    var hex2 = document.createElement("p");
    hex2.className = "oneri-hex";
    hex2.textContent = hexYaz(ayar.oneri.hex);
    var oran2 = document.createElement("p");
    oran2.className = "oneri-oran";
    oran2.textContent = K.oranYazi(ayar.oneri.oran) + " · " + ayar.hedefOran + ":1 hedefini geçiyor";
    bilgi2.appendChild(hex2);
    bilgi2.appendChild(oran2);
    govde2.appendChild(ok2);
    govde2.appendChild(bilgi2);
    kart.appendChild(govde2);

    var not3 = document.createElement("p");
    not3.className = "oneri-not";
    var yon = ayar.oneri.yon === "koyu" ? "koyulaştırıldı" : "açıklaştırıldı";
    not3.textContent = "Açıklık " + ayar.oneri.fark.toFixed(1) + " puan " + yon +
      "; ton ve doygunluk korundu.";
    if (ayar.oneri.fark > 40) {
      not3.textContent += " Bu büyük bir değişiklik; diğer rengi değiştirmek daha az fark yaratır.";
      not3.classList.add("uyari");
    }
    kart.appendChild(not3);

    var eylem2 = document.createElement("div");
    eylem2.className = "oneri-eylem";

    var uygula = document.createElement("button");
    uygula.type = "button";
    uygula.className = "dugme dugme-birincil";
    uygula.textContent = "Uygula";
    uygula.addEventListener("click", function () {
      durum[ayar.rol] = ayar.oneri.hex;
      hataGoster(ayar.rol, "");
      ciz();
      kaydet();
      duyur(ayar.baslik + " rengi " + hexYaz(ayar.oneri.hex) + " olarak uygulandı.");
    });

    var kopya2 = document.createElement("button");
    kopya2.type = "button";
    kopya2.className = "dugme";
    kopya2.textContent = "Kopyala";
    kopya2.addEventListener("click", function () {
      kopyala(hexYaz(ayar.oneri.hex), kopya2);
    });

    eylem2.appendChild(uygula);
    eylem2.appendChild(kopya2);
    kart.appendChild(eylem2);
    return kart;
  }

  // ---------------- giriş olayları ----------------

  function renkUygula(rol, hex, kaydetHemen) {
    durum[rol] = hex;
    hataGoster(rol, "");
    ciz();
    if (kaydetHemen) kaydet();
    else kaydetGecikmeli();
  }

  function girdiBagla(rol) {
    var girdi = rol === "metin" ? el.metinHex : el.arkaHex;
    var secici = rol === "metin" ? el.metinSecici : el.arkaSecici;

    girdi.addEventListener("input", function () {
      var rgb = K.cozumle(girdi.value);
      if (rgb) {
        renkUygula(rol, K.rgbToHex(rgb), false);
      }
    });

    girdi.addEventListener("blur", function () {
      var rgb = K.cozumle(girdi.value);
      if (rgb) {
        durum[rol] = K.rgbToHex(rgb);
        girdi.value = hexYaz(durum[rol]);
        hataGoster(rol, "");
        ciz();
      } else {
        hataGoster(rol, "Geçerli bir renk kodu gir. Örnek: #1F2937, rgb(31 41 55), hsl(215 28% 17%).");
        girdi.value = hexYaz(durum[rol]);
      }
    });

    girdi.addEventListener("keydown", function (olay) {
      if (olay.key === "Enter") {
        olay.preventDefault();
        girdi.blur();
      }
    });

    secici.addEventListener("input", function () {
      renkUygula(rol, secici.value, false);
    });

    var damla = rol === "metin" ? el.metinDamla : el.arkaDamla;
    if ("EyeDropper" in window) {
      damla.hidden = false;
      damla.addEventListener("click", function () {
        var secici2 = new window.EyeDropper();
        secici2.open().then(function (sonuc) {
          renkUygula(rol, sonuc.sRGBHex.toLowerCase(), true);
        }).catch(function () { /* kullanıcı vazgeçti */ });
      });
    }
  }

  function takas() {
    var gecici = durum.metin;
    durum.metin = durum.arka;
    durum.arka = gecici;
    hataGoster("metin", "");
    hataGoster("arka", "");
    ciz();
    kaydet();
  }

  function cipleriCiz() {
    el.ornekler.textContent = "";
    ORNEKLER.forEach(function (ornek) {
      var dugme = document.createElement("button");
      dugme.type = "button";
      dugme.className = "cip";
      dugme.style.setProperty("--a", ornek.metin);
      dugme.style.setProperty("--b", ornek.arka);
      var nokta = document.createElement("span");
      nokta.className = "cip-ornek";
      nokta.setAttribute("aria-hidden", "true");
      var etiket = document.createElement("span");
      etiket.textContent = ornek.ad;
      dugme.appendChild(nokta);
      dugme.appendChild(etiket);
      dugme.addEventListener("click", function () {
        durum.metin = ornek.metin;
        durum.arka = ornek.arka;
        hataGoster("metin", "");
        hataGoster("arka", "");
        ciz();
        kaydet();
      });
      el.ornekler.appendChild(dugme);
    });
  }

  function gecmisOku() {
    try {
      var ham = guvenliDepoAl(GECMIS_ANAHTAR);
      var liste = ham ? JSON.parse(ham) : [];
      return Array.isArray(liste) ? liste : [];
    } catch (e) { return []; }
  }

  function gecmisEkle(metin, arka) {
    var liste = gecmisOku().filter(function (o) {
      return !(o.metin === metin && o.arka === arka);
    });
    liste.unshift({ metin: metin, arka: arka });
    liste = liste.slice(0, GECMIS_SINIR);
    guvenliDepoYaz(GECMIS_ANAHTAR, JSON.stringify(liste));
    gecmisCiz();
  }

  function gecmisCiz() {
    var liste = gecmisOku();
    el.gecmis.textContent = "";
    if (!liste.length) {
      el.gecmisAlan.hidden = true;
      return;
    }
    el.gecmisAlan.hidden = false;
    liste.forEach(function (oge) {
      var dugme = document.createElement("button");
      dugme.type = "button";
      dugme.className = "cip";
      dugme.style.setProperty("--a", oge.metin);
      dugme.style.setProperty("--b", oge.arka);
      dugme.title = hexYaz(oge.metin) + " / " + hexYaz(oge.arka);
      var nokta = document.createElement("span");
      nokta.className = "cip-ornek";
      nokta.setAttribute("aria-hidden", "true");
      var etiket = document.createElement("span");
      etiket.textContent = hexYaz(oge.metin);
      dugme.appendChild(nokta);
      dugme.appendChild(etiket);
      dugme.addEventListener("click", function () {
        durum.metin = oge.metin;
        durum.arka = oge.arka;
        hataGoster("metin", "");
        hataGoster("arka", "");
        ciz();
        kaydet();
      });
      el.gecmis.appendChild(dugme);
    });
  }

  // ---------------- başlat ----------------

  function baslat() {
    baslangicDurumu();
    el.hedef.value = durum.hedef;

    girdiBagla("metin");
    girdiBagla("arka");

    el.takas.addEventListener("click", takas);

    el.hedef.addEventListener("change", function () {
      durum.hedef = el.hedef.value;
      ciz();
      kaydet();
    });

    cipleriCiz();
    gecmisCiz();
    ciz();
    kaydet();

    var zaman = null;
    function gecmisGecikmeli() {
      if (zaman) window.clearTimeout(zaman);
      zaman = window.setTimeout(function () { gecmisEkle(durum.metin, durum.arka); }, 1400);
    }
    ["change", "blur"].forEach(function (olay) {
      el.metinHex.addEventListener(olay, gecmisGecikmeli);
      el.arkaHex.addEventListener(olay, gecmisGecikmeli);
    });
    el.metinSecici.addEventListener("change", gecmisGecikmeli);
    el.arkaSecici.addEventListener("change", gecmisGecikmeli);
    window.addEventListener("hashchange", function () {
      baslangicDurumu();
      el.hedef.value = durum.hedef;
      ciz();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", baslat);
  } else {
    baslat();
  }
})();
