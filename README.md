# kontrast

İki rengin WCAG 2.2 kontrast oranını hesaplayan, AA/AAA eşiklerini tek tek gösteren ve hedefi geçen **en yakın tonu** öneren tek sayfalık araç. Tarayıcıda çalışır; hiçbir renk sunucuya gönderilmez, internet olmadan da açılır.

![kontrast arayüzü](ekran.png)

## Neden

Kontrast, erişilebilirliğin en sık atlanan maddesi (WCAG 1.4.3). "Bu yazı okunur mu?" sorusunun cevabı göz kararı değil, ölçülebilir olmalı. Bu araç üç işi yapar:

1. **Ölçer** — oranı WCAG tanımına birebir uyarak hesaplar.
2. **Yargılar** — beş eşiğin hangisinin geçtiğini ayrı ayrı gösterir.
3. **Çözer** — hedefi geçen en yakın rengi, tonu bozmadan önerir.

## Ne yapar

- **Doğru hesap:** sRGB doğrusallaştırma, bağıl parlaklık ve `(L_açık + 0.05) / (L_koyu + 0.05)`. Yuvarlama yok; ekranda iki hane gösterilir.
- **Beş eşik:** AA normal (4.5), AAA normal (7), AA büyük (3), AAA büyük (4.5), arayüz bileşeni (3 — WCAG 1.4.11).
- **Öneri:** HSL'de yalnızca açıklık değişir, ton ve doygunluk korunur. Hedefi geçen adaylar arasından orijinal renge en az uzak olan seçilir; iki renk için de ayrı ayrı önerilir ve hangisinin daha küçük değişiklik olduğu işaretlenir.
- **Bir üst eşik:** Seçili hedef zaten geçiliyorsa, bir üst seviyenin önerisi gösterilir.
- **Canlı önizleme:** 26 px başlık, 16 px gövde, 12 px ikincil metin — hangi boyutun hangi eşiğe tabi olduğu görünür.
- **Girdi biçimleri:** `#1f2937`, `#fff`, `rgb(31 41 55)`, `hsl(215 28% 17%)` ve Türkçe renk adları (`beyaz`, `kırmızı`…). Alfa kanallı girdiler bilinçli olarak reddedilir.
- **Paylaşılabilir durum:** Adres çubuğundaki `#m=767676&a=ffffff&t=aa-normal` bağlantısı aynı çifti ve hedefi açar.
- **Küçük kolaylıklar:** Takas düğmesi, hazır örnekler, son kullanılanlar, "Uygula/Kopyala", EyeDropper destekleyen tarayıcılarda ekran renk seçici.
- **Erişilebilirlik:** Semantik yapı, klavyeyle tam kullanım, görünür odak, `aria-live` ile oran duyurusu, `prefers-reduced-motion` desteği.

## Kurulum

Derleme adımı, bağımlılık, paket yöneticisi yok.

```bash
git clone https://github.com/june13n1/kontrast.git
cd kontrast
```

`index.html` dosyasını tarayıcıda açmak yeterli. Yerel sunucu tercih edilirse:

```bash
python -m http.server 8000
# http://127.0.0.1:8000
```

## GitHub Pages'e yayınlama

1. Depoyu GitHub'a gönder.
2. **Settings → Pages → Source:** *Deploy from a branch*.
3. Branch: `main`, klasör: `/ (root)`. Kaydet.
4. Birkaç dakika sonra: `https://june13n1.github.io/kontrast/`

Depoda `.nojekyll` var; Jekyll dosyalara dokunmaz.

## Testler

Renk motoru 59 testle doğrulanıyor. Bilinen değerler (WebAIM referansı) sabit olarak yazıldı:

| Çift | Beklenen |
| --- | --- |
| `#000000` / `#ffffff` | 21.00:1 |
| `#767676` / `#ffffff` | 4.54:1 |
| `#777777` / `#ffffff` | 4.48:1 |
| `#595959` / `#ffffff` | 7.00:1 |
| `#ff0000` / `#ffffff` | 3.998:1 |
| `#0000ff` / `#ffffff` | 8.59:1 |

```bash
node testler.js      # 59/59 geçti, çıkış kodu 0
```

Tarayıcıda: `testler.html` (sonuçlar sayfada listelenir).

Kapsam: ayrıştırma ve sınır durumları, alfa reddi, parlaklık monotonluğu, HSL gidiş-dönüş, eşik sınıflandırması ve öneri algoritması (hedefi geçiyor mu, ton korunuyor mu, en yakın ton mu, ulaşılamaz hedefte `null` dönüyor mu).

## Mimari

```
index.html            arayüz iskeleti
assets/renk.js        renk motoru — DOM'a dokunmaz, Node'da da çalışır
assets/uygulama.js    arayüz, durum yönetimi, URL ve localStorage
assets/kontrast.css   tema, düzen, duyarlı kırılımlar
testler.js            test paketi (Node + tarayıcı, aynı dosya)
testler.html          test sonuçlarını gösteren sayfa
ekran.png             README görseli
og-kapak.png          sosyal paylaşım kartı (1200×630)
```

`renk.js` bilinçli olarak ayrı tutuldu: hesap ile arayüz birbirine karışmıyor ve motor tarayıcı olmadan test edilebiliyor. Dosya UMD benzeri bir sarmalayıcıyla hem `window.Kontrast` hem `module.exports` sunar.

## Formül

```text
c      = kanal / 255
doğrusal(c) = c ≤ 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ^ 2.4
L      = 0.2126·R + 0.7152·G + 0.0722·B
oran   = (L_açık + 0.05) / (L_koyu + 0.05)
```

## Bilinçli sınırlar

- **Alfa yok.** Şeffaf renkler zemine göre değişir; tek bir oran vermek yanıltıcı olurdu.
- **Öneri tek eksende.** Yalnızca açıklık değişir. Doygunluğu düşürerek daha iyi bir sonuç çıkabilir; bu bilinçli bir sadeleştirme.
- **WCAG 2.2 tabanlı.** APCA gibi yeni modeller kapsam dışı.

## Yayın durumu

- Depo: `https://github.com/june13n1/kontrast`
- Canlı sayfa: `https://june13n1.github.io/kontrast/`
- Sosyal önizleme (`og:image`), `canonical` ve `og:url` etiketleri bu adrese göre ayarlandı.
- Yer tutucu kalmadı; dosyalar olduğu gibi yayınlanabilir.

## Lisans

MIT — ayrıntılar için [LICENSE](LICENSE).
