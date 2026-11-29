# Grand Budapest: The Hotel is the Film

Bu site The Grand Budapest Hotel filmini bir otel kesiti olarak gösterir. Filmin anlatım dilini (en-boy oranı, simetri, kamera geçişleri) web'e taşır. Kullanıcı sayfayı kaydırır ve asansörle katları gezer.

## Teknoloji
- Vite + vanilla TypeScript, tek sayfa (`index.html`, giriş `src/main.ts`).
- Animasyon: GSAP (oran geçişi, zoom, whipPan, asansör).
- Geçişler kaydırmaya bağlıdır ve sarılabilir (`src/transitions.ts`, `src/elevator.ts`). View Transitions API kullanma, çünkü geçişin ilerlemesini kaydırma belirler.
- Stil: düz CSS (`src/style.css`). Renkler yalnızca CSS custom property'lerden gelir.
- Komutlar: `npm run dev`, `npm run build`, `npm run preview`.

## Otel
- Otel kesiti üst üste katlardan oluşur: lobi (1968) ve filmin beş bölümü (Part 1–5, 1932).
- Her katta ortada bir asansör boşluğu var. Boşluğun iki yanında ikişer oda durur.
- Veri `src/hotel.ts` içindedir. Kat veya oda eklemek kod değil veri değişikliğidir.
- Her oda bir sahnedir (`src/scenes.ts`): dönem, başlık, tek cümle, görsel anahtarı.

## Tur
- Kaydırma bütün turu yönetir (31 durak). Her kat ziyaretinde sıra şudur: kesit → oda 1 → … → oda 4. Sonra bir sonraki kata geçer.
- Kat sırası: lobi → 1 → 2 → 3 → 4 → 5 → lobi. Lobi iki kez ziyaret edilir: başta ilk iki oda, sonda son iki oda.
- Her durak ekran yüksekliğinde bir scroll snap bölümüdür. İki bölüm arasındaki kaydırma oranı geçişin ilerlemesidir. Geri kaydırma geçişi tersine oynatır.
- İki durak arasındaki geçiş fazlardan oluşur (`src/elevator.ts`):
  - kesit → oda: zoom-in
  - oda → oda (aynı kat): whipPan
  - son oda → sonraki kat: önce zoom-out, sonra asansör
- Asansör hareketinde kabin çerçevenin ortasında sabit durur, bina arkada kayar. Bölüm başlık kartı bu sırada görünür.
- Dönem değişirken oran ve palet kaydırmayla birlikte geçer.

## Geçiş sözlüğü (bunların dışında animasyon yok)
- **ratio**: dönem değişimi. Letterbox bantları açılır veya kapanır, palet aynı anda geçer. Yalnızca dönem değişirken.
- **zoom**: bir katman derine inmek veya çıkmak. Hedef elemanın merkezinden ölçekleme.
- **whipPan**: aynı katta yan yana odalar. ~350ms translateX + yatay blur.
- **elevator**: katlar arası dikey hareket.
Yaylanan (bounce/elastic) veya eğri yollu animasyon kullanma. Hareketler düz ve yatay veya dikey olur.

## Kadraj ve simetri
- Çerçeve (`.frame`) viewport içinde ortalanır. Oranı aktif dönemden gelir (`src/eras.ts`).
- Oran değişimi çerçevenin genişlik ve yüksekliğinin animasyonuyla yapılır. CSS `aspect-ratio` değerini doğrudan animasyonla değiştirme.
- Her sahne dikey merkez eksene göre kurulur. Metin her zaman ortalıdır.
- Köşede sabit etiket: `1932 · 1.37:1`. Geçiş sırasında canlı etiket: `1968 → 1932 · 1.88:1`.
- `G` tuşu veya sağ üst köşedeki "Guides" düğmesi kadraj modunu açar ve kapatır. Mod şunları gösterir: kadraj sınırı, kesikli merkez eksen, merkez halkası, üçte bir çizgileri, dönem ve oran etiketi. Çizgiler açık renkli ve koyu konturludur, böylece her dönemde ve fotoğrafın üstünde görünür.

## Paletler
`present`, `faded`, `grand`. Her biri bir CSS değişkenleri setidir (`--bg`, `--ink`, `--accent-1`, `--accent-2`, `--accent-3`, `--band`). Değerler `src/palettes.ts` içinde durur ve `:root` üzerine yazılır. Dönem değişirken ara renk kaydırmayla birlikte hesaplanır.

## Görseller ve içerik
- Tüm görseller `public/assets/` altındadır. Kod görsellere yalnızca `src/assets.manifest.ts` anahtarıyla erişir. Kod içinde doğrudan dosya yolu yazma.
- Manifest'te karşılığı olmayan anahtar için yer tutucu göster: palet renginde düz blok ve ortada anahtar adı.
- İçerik filmin kendisidir: hikâye, karakterler, mekânlar. Film karelerini, logoları ve müziği proje sahibi ekler. Haklardan proje sahibi sorumludur.
- Kod içinde filmin görsellerini veya logolarını yeniden çizme.
- Metinler İngilizce ve kısadır: oda başına bir başlık ve bir cümle. Arayüz etiketleri ve alt metinler de İngilizcedir. Metinler filmin özetidir. Replik alıntılarını proje sahibi ekler.
- Ses varsayılan olarak kapalıdır ve tek bir düğmeyle açılır (henüz yok, ses dosyaları bekleniyor).

## Etkileşim ve erişilebilirlik
- Kaydırma hiçbir durumda kilitli değildir.
- ↑/↓, ←/→ ve odadaki ‹ › düğmeleri komşu durağa gider. Telefonda odada yatay parmak hareketi de aynı işi yapar.
- Kat göstergesi (yarım daire, ibreli) çerçevenin üstündedir. Kat numaraları düğmedir ve o kata doğrudan gider.
- Kesitteki oda hücresine tıklama o odaya doğrudan gider.
- Esc veya Back o katın kesitine döner. Odak çıkılan odanın hücresine geçer.
- Son odada Replay başa döner.
- Çerçevenin kendisine tıklama ilerletmez. Tıklama yalnızca düğmelerde çalışır.
- İlk durakta "Scroll to ride the elevator" ipucu görünür.
- İlk ziyarette "How to Ride" penceresi açılır (`src/intro.ts`, yerleşik `<dialog>`). Pencere kaydırmayı, tuşları ve düğmeleri anlatır. Pencere bir kez gösterilir (`localStorage`). Sağ üst köşedeki `?` düğmesi veya `?` tuşu pencereyi yeniden açar. Pencere açıkken tur tuşları ve sayfa kaydırması çalışmaz. Dokunmatik ekranda klavye satırları gizlenir.
- `prefers-reduced-motion`: tüm geçişler ~200ms fade olur, blur yok.
- Odak görünür olmalı. Tüm etkileşimli öğeler klavyeyle kullanılabilir. Görsellerin alt metni manifest'ten gelir.
- Mobil dikey ekranda çerçeve tam genişliktedir. Oran farkı üst ve alt bantlarla görünür. Kat göstergesi çerçevenin üstündeki banda geçer. 1968 odalarında "yan çevir" ipucu görünür.

## Çalışma şekli
Her aşamada önce planı göster, sonra uygula. Aşama bitince çalıştırma talimatı ver.
