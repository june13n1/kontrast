/*!
 * kontrast — renk motoru
 * WCAG 2.2 bağıl parlaklık ve kontrast oranı hesapları.
 * Saf fonksiyonlar: DOM'a dokunmaz, Node ve tarayıcıda aynı şekilde çalışır.
 * Lisans: MIT
 */
(function (kok) {
  "use strict";

  var SURUM = "1.0.0";

  // Türkçe ve yaygın CSS renk adları (alfa desteklenmez).
  var ADLI_RENKLER = {
    beyaz: "#ffffff", siyah: "#000000", kirmizi: "#ff0000", yesil: "#008000",
    mavi: "#0000ff", sari: "#ffff00", turuncu: "#ffa500", mor: "#800080",
    gri: "#808080", pembe: "#ffc0cb", lacivert: "#000080", turkuaz: "#40e0d0",
    white: "#ffffff", black: "#000000", red: "#ff0000", green: "#008000",
    blue: "#0000ff", yellow: "#ffff00", orange: "#ffa500", purple: "#800080",
    gray: "#808080", grey: "#808080", pink: "#ffc0cb", navy: "#000080",
    silver: "#c0c0c0", maroon: "#800000", olive: "#808000", lime: "#00ff00",
    aqua: "#00ffff", cyan: "#00ffff", teal: "#008080", fuchsia: "#ff00ff",
    magenta: "#ff00ff", transparent: ""
  };

  function sinirla(x, alt, ust) {
    return Math.min(ust, Math.max(alt, x));
  }

  // ---------- dönüşümler ----------

  function hexToRgb(hex) {
    if (typeof hex !== "string") return null;
    var h = hex.trim().replace(/^#/, "");
    if (h.length === 3 || h.length === 4) {
      h = h.split("").map(function (c) { return c + c; }).join("");
    }
    // 8 haneli (alfa) girdiler bilinçli olarak reddedilir: birleştirme belirsizliği olmasın.
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function rgbToHex(rgb) {
    function p(x) { return sinirla(Math.round(x), 0, 255).toString(16).padStart(2, "0"); }
    return "#" + p(rgb.r) + p(rgb.g) + p(rgb.b);
  }

  function rgbToHsl(rgb) {
    var r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var d = max - min;
    var h = 0;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    var l = (max + min) / 2;
    var s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    return { h: h, s: s * 100, l: l * 100 };
  }

  function hslToRgb(hsl) {
    var h = ((hsl.h % 360) + 360) % 360;
    var s = sinirla(hsl.s, 0, 100) / 100;
    var l = sinirla(hsl.l, 0, 100) / 100;
    var c = (1 - Math.abs(2 * l - 1)) * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = l - c / 2;
    var r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255)
    };
  }

  // ---------- ayrıştırma ----------

  function sayilariAyir(parca) {
    return parca.replace(/\//g, " ").split(/[\s,]+/).filter(function (x) { return x.length; });
  }

  function alfaDegeri(ham) {
    if (ham === undefined) return 1;
    var t = ham.trim();
    if (t.charAt(t.length - 1) === "%") return parseFloat(t) / 100;
    return parseFloat(t);
  }

  function cozumle(girdi) {
    if (girdi === null || girdi === undefined) return null;
    var s = String(girdi).trim().toLowerCase();
    if (!s) return null;
    if (Object.prototype.hasOwnProperty.call(ADLI_RENKLER, s)) {
      s = ADLI_RENKLER[s];
      if (!s) return null;
      return hexToRgb(s);
    }
    if (s.charAt(0) === "#" || /^[0-9a-f]{3,8}$/.test(s)) {
      return hexToRgb(s.charAt(0) === "#" ? s : "#" + s);
    }

    var m = s.match(/^rgba?\(([^)]*)\)$/);
    if (m) {
      var p = sayilariAyir(m[1]);
      if (p.length < 3 || p.length > 4) return null;
      if (alfaDegeri(p[3]) !== 1) return null;
      var rgb = p.slice(0, 3).map(function (x) {
        var v = x.charAt(x.length - 1) === "%" ? parseFloat(x) * 2.55 : parseFloat(x);
        return Math.round(sinirla(v, 0, 255));
      });
      if (rgb.some(function (v) { return isNaN(v); })) return null;
      return { r: rgb[0], g: rgb[1], b: rgb[2] };
    }

    m = s.match(/^hsla?\(([^)]*)\)$/);
    if (m) {
      var q = sayilariAyir(m[1]);
      if (q.length < 3 || q.length > 4) return null;
      if (alfaDegeri(q[3]) !== 1) return null;
      var h = parseFloat(q[0]);
      var sa = parseFloat(q[1]);
      var li = parseFloat(q[2]);
      if (isNaN(h) || isNaN(sa) || isNaN(li)) return null;
      return hslToRgb({ h: h, s: sinirla(sa, 0, 100), l: sinirla(li, 0, 100) });
    }
    return null;
  }

  // ---------- WCAG hesabı ----------

  function kanalDogrula(deger) {
    var s = deger / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  }

  function bagilParlaklik(rgb) {
    return 0.2126 * kanalDogrula(rgb.r) +
           0.7152 * kanalDogrula(rgb.g) +
           0.0722 * kanalDogrula(rgb.b);
  }

  function kontrastOrani(a, b) {
    var la = bagilParlaklik(a);
    var lb = bagilParlaklik(b);
    var acik = Math.max(la, lb);
    var koyu = Math.min(la, lb);
    return (acik + 0.05) / (koyu + 0.05);
  }

  function seviyeler(oran) {
    return {
      aaNormal: oran >= 4.5,
      aaaNormal: oran >= 7,
      aaBuyuk: oran >= 3,
      aaaBuyuk: oran >= 4.5,
      arayuz: oran >= 3
    };
  }

  function oranYazi(oran) {
    return oran.toFixed(2) + ":1";
  }

  // ---------- öneri motoru ----------

  /**
   * Verilen renge, hedef oranı sağlayacak en yakın tonu bulur.
   * Ton (hue) ve doygunluk korunur; yalnızca açıklık (HSL L) değişir.
   * @returns {null | {rgb, hex, oran, fark, gerekli, yon}}
   */
  function enYakinGecen(hedefRgb, digerRgb, istenenOran) {
    if (!hedefRgb || !digerRgb) return null;
    var mevcut = kontrastOrani(hedefRgb, digerRgb);
    if (mevcut >= istenenOran - 1e-9) {
      return {
        rgb: { r: hedefRgb.r, g: hedefRgb.g, b: hedefRgb.b },
        hex: rgbToHex(hedefRgb), oran: mevcut, fark: 0, gerekli: false, yon: "ayni"
      };
    }

    var hsl = rgbToHsl(hedefRgb);
    var enIyi = null;

    function dene(l, enIyi) {
      var aday = hslToRgb({ h: hsl.h, s: hsl.s, l: l });
      var oran = kontrastOrani(aday, digerRgb);
      if (oran >= istenenOran - 1e-9) {
        var fark = Math.abs(l - hsl.l);
        if (!enIyi || fark < enIyi.fark - 1e-9) {
          return { l: l, rgb: aday, oran: oran, fark: fark };
        }
      }
      return enIyi;
    }

    for (var l = 0; l <= 100.0001; l += 0.25) {
      enIyi = dene(l, enIyi);
    }
    if (!enIyi) return null;

    var bas = Math.max(0, enIyi.l - 0.5);
    var son = Math.min(100, enIyi.l + 0.5);
    for (var ince = bas; ince <= son + 1e-9; ince += 0.05) {
      enIyi = dene(ince, enIyi);
    }

    return {
      rgb: enIyi.rgb,
      hex: rgbToHex(enIyi.rgb),
      oran: enIyi.oran,
      fark: enIyi.fark,
      gerekli: true,
      yon: enIyi.l < hsl.l ? "koyu" : "acik"
    };
  }

  var API = {
    surum: SURUM,
    hexToRgb: hexToRgb,
    rgbToHex: rgbToHex,
    rgbToHsl: rgbToHsl,
    hslToRgb: hslToRgb,
    cozumle: cozumle,
    bagilParlaklik: bagilParlaklik,
    kontrastOrani: kontrastOrani,
    seviyeler: seviyeler,
    oranYazi: oranYazi,
    enYakinGecen: enYakinGecen
  };

  kok.Kontrast = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
