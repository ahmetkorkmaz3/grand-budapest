# Grand Budapest — sahne tabanlı film deneyimi
 
The Grand Budapest Hotel filminin anlatım dilini (en-boy oranı, simetri, kamera geçişleri) web'e taşıyan, 2–3 dakikada gezilen kısa bir deneyim. İçerik az, hareket ve kadraj disiplini yüksek.
 
## Teknoloji
- Vite + vanilla TypeScript, tek sayfa
- Animasyon: GSAP (oran geçişleri, zoom, whip pan)
- Sahne geçişleri kaydırmaya bağlı ve sarılabilir (`src/transitions.ts`, `src/timeline.ts`). View Transitions API kullanılmaz, çünkü geçişin ilerlemesini kaydırma belirler.
- Stil: düz CSS, renkler yalnızca CSS custom property'lerden
- Komutlar: `npm run dev`, `npm run build`, `npm run preview`
 
## Sahne akışı
| # | Sahne | Dönem | Oran | Palet | Sonraki geçiş |
|---|---|---|---|---|---|
| 1 | Kitap kapağı | günümüz | 1.85 | present | zoom |
| 2 | Lobi | 1968 | 2.39 | faded | oran değişimi |
| 3 | Otel cephesi, 4 pencere | 1932 | 1.37 | grand | zoom (seçilen pencereye) |
| 3a–3d | Pencerelerin içi | 1932 | 1.37 | grand | odalar arası whip pan, geri dönüşte zoom-out |
| 4 | Lobi, yıllar sonra | 1968 | 2.39 | faded | oran değişimi |
| 5 | Kitap kapanır | günümüz | 1.85 | present | son, "Replay" düğmesi 1'e cut ile döner |
 
Sahneler `src/scenes.ts` içinde veri olarak tanımlanır (id, dönem, oran, palet, başlık, tek cümle, asset anahtarı, geçiş tipi). Sahne motoru bu veriden çalışır; sahne eklemek kod değil veri değişikliği olmalı.
 
## Tur
Kaydırma tek bir tur izler. Tur sahne verisinden kurulur (`src/tour.ts`): ana akış sırayla, her sahnenin odaları `links` sırasıyla, odalardan sonra üst sahneye dönüş durağı.
`1 → 2 → 3 → 3a → 3b → 3c → 3d → 3 (dönüş) → 4 → 5`
Her durak ekran yüksekliğinde bir scroll snap bölümüdür. İki bölüm arasındaki kaydırma oranı geçişin ilerlemesidir: yarım kaydırma yarım zoom gösterir, geri kaydırma geçişi tersine oynatır.

## Geçiş sözlüğü (bunların dışında animasyon yok)
- **ratio**: dönem değişimi. Letterbox bantları ~900ms ease-in-out ile açılır/kapanır, palet aynı anda geçer. Yalnızca dönem değişirken.
- **zoom**: bir katman derine inmek / çıkmak. Hedef elemanın merkezinden ölçekleme.
- **whipPan**: aynı dönemde yan yana sahneler. ~350ms translateX + yatay blur.
- **cut**: anlık geçiş, çok seyrek.
Yaylanan (bounce/elastic) veya eğri yollu animasyon kullanma; hareketler düz ve yatay/dikey.
 
## Kadraj ve simetri
- Çerçeve (`.frame`) viewport içinde ortalanır; oranı aktif dönemden gelir. Oran değişimi frame genişlik/yüksekliğinin animasyonuyla yapılır (CSS `aspect-ratio`'yu doğrudan animasyonla değiştirmeye güvenme).
- Her sahne dikey merkez eksene göre kurulur, metin her zaman ortalı.
- Köşede sabit etiket: `1932 · 1.37:1`.
- `G` tuşu "kadraj modu"nu açar/kapatır: merkez eksen, üçte bir çizgileri, oran etiketi overlay'i.
 
## Paletler
`present`, `faded`, `grand` — her biri CSS değişkenleri seti (`--bg`, `--ink`, `--accent-1`, `--accent-2`, `--accent-3`, `--band`). Değerler `src/palettes.ts` içinde durur ve `:root` üzerine yazılır. Dönem değişirken ara renk kaydırmayla birlikte hesaplanır; SVG'ler renklerini bu değişkenlerden alır, böylece aynı görsel dönemle birlikte renk değiştirir.
 
## Görseller ve içerik
- Tüm görseller `public/assets/` altında, `src/assets.manifest.ts` üzerinden anahtarla çağrılır. Kod içinde doğrudan dosya yolu yazma.
- Manifest'te karşılığı olmayan anahtar için yer tutucu göster: palet renginde düz blok + ortada anahtar adı (ör. `scene-3-facade`).
- İçerik filmin kendisidir: hikâye, karakterler, mekânlar. Film kareleri, logolar ve müzik proje sahibi tarafından `public/assets/` altına eklenir ve manifest ile bağlanır. Haklar konusundan proje sahibi sorumludur.
- Kod içinde filmin görsellerini veya logolarını yeniden çizme. Gerçek dosyalar gelene kadar yer tutucu göster.
- Metinler İngilizce ve kısa: sahne başına bir başlık + en fazla bir cümle, toplam 150 kelime altı. Arayüz etiketleri ve alt metinler de İngilizce. Sahne metinleri filmin özetidir. Replik alıntılarını proje sahibi ekler.
- Ses varsayılan kapalı, tek bir düğmeyle açılır.
 
## Etkileşim ve erişilebilirlik
- İlerleme: kaydırma (scroll snap), ←/→ ve ↑/↓ tuşları. Tuşlar kaydırmayı geçiş süresi boyunca animasyonla yapar, geçiş kaydırmayla aynı yolu izler. Çerçeveye tıklama ilerletmez. Tıklama yalnızca düğmelerde: pencere (odaya doğrudan zoom), Back ve Esc (cepheye zoom-out), Replay (başa cut), ilerleme çubuğu. Kaydırarak okunan metin yok.
- Kullanıcıya yön: sağda ilerleme çubuğu (her durak bir nokta, odalar küçük, mobil dikeyde altta yatay), geçiş sırasında canlı köşe etiketi (`1968 → 1932 · 1.88:1`), ilk durakta "Scroll to begin" ipucu.
- `prefers-reduced-motion`: tüm geçişler ~200ms fade'e döner, blur yok.
- Odak görünür, tüm etkileşimli öğeler klavyeyle erişilebilir, görsellerde alt metin manifest'ten gelir.
- Mobil dikey ekranda frame tam genişlik, oran farkı üst/alt bantlarla gösterilir; sahne 2'de "yan çevir" ipucu.
 
## Aşamalar
1. Çerçeve + oran geçişi: üç dönem arasında düz renkli yer tutucularla geçiş, köşe etiketi, ←/→ ile gezinme.
2. Palet sistemi + manifest + yer tutucu bileşeni.
3. zoom ve whipPan geçişleri, sahne 3'teki 4 pencere ve oda sahneleri.
4. Tüm sahne akışı (1→5), scroll snap, metin alanları.
5. Kadraj modu (`G`), ses düğmesi, reduced-motion, mobil ince ayarlar.
Her aşamada önce planı göster, sonra uygula; aşama bitince çalıştırma talimatı ver.
 

## v2: "The Hotel is the Film" (deneme, `/v2/`)
v1 ile yan yana duran ikinci sürüm. Hangisinin kullanılacağına proje sahibi karar verir. v2 geliştirirken v1 dosyalarını değiştirme; ortak modüller (`frame`, `palettes`, `transitions`, `assets`, `render`, `eras`, `motion`) yalnızca kullanılır.
- Giriş: `v2/index.html`, kod `src/v2/`. `vite.config.ts` iki sayfayı da derler.
- Otel kesiti: lobi (1968) ve filmin beş bölümü (Part 1–5, 1932) üst üste katlar. Her katta ortada asansör boşluğu, iki yanında ikişer oda. Veri `src/v2/hotel.ts`.
- Kaydırma bütün turu yönetir (31 durak): her kat ziyaretinde kesit → oda 1 → … → oda 4, sonra bir sonraki kat. Lobi iki kez ziyaret edilir: başta ilk iki oda, sonda son iki oda. Sıra: lobi → 1 → 2 → 3 → 4 → 5 → lobi.
- İki durak arasındaki geçiş fazlardan oluşur (`src/v2/elevator.ts`): kesit → oda zoom-in, oda → oda whipPan, son oda → sonraki kat önce zoom-out sonra asansör. Kaydırma oranı fazları sırayla oynatır, geri kaydırma tersine oynatır. Kabin çerçevenin ortasında sabit, bina arkada kayar. Dönem değişirken oran ve palet kaydırmayla geçer.
- Kat göstergesi (yarım daire, ibreli) çerçevenin üstünde. Kat numaraları düğmedir.
- ↑/↓, ←/→ ve odadaki ‹ › komşu durağa gider. Hücreye tıklama o odaya, gösterge o kata doğrudan gider. Esc veya Back o katın kesitine döner. Son odada Replay başa döner. Kaydırma hiçbir durumda kilitli değildir.
- Metin sınırı v2 için oda başına bir başlık + bir cümle. Toplam 150 kelime sınırı v2'de geçerli değil.
