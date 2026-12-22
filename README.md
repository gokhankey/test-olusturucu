# Aren Sınav Atölyesi

![Pages deployment](https://github.com/gokhankey/test-olusturucu/actions/workflows/pages.yml/badge.svg)
![Quality checks](https://github.com/gokhankey/test-olusturucu/actions/workflows/quality.yml/badge.svg)

**Aren Sınav Atölyesi**, öğretmenlerin PDF ve görsellerinden soru seçerek yazılı kâğıdı, yaprak test ve deneme sınavı hazırlamasına yardımcı olan tarayıcı tabanlı bir sınav tasarım stüdyosudur.

- **Canlı uygulama:** https://gokhankey.github.io/test-olusturucu/
- **Kaynak kod:** https://github.com/gokhankey/test-olusturucu
- **Lisans:** [MIT](LICENSE)
- **Teknoloji:** HTML, CSS ve JavaScript; derleme adımı gerektirmez.

## Neden geliştirildi?

Sınav hazırlarken soruları farklı PDF ve görsellerden tek tek alıp düzenlemek, sayfaya yerleştirmek ve çıktı hazırlamak zaman alır. Aren Sınav Atölyesi bu işlemleri tek bir çalışma alanında birleştirmek amacıyla geliştirildi. Proje, bir matematik öğretmeninin günlük sınav hazırlama ihtiyacından doğmuştur.

## Özellikler

### Soru hazırlama
- **PDF'den tek tıkla otomatik soru seçme** (tek ve çift sütunlu sayfaları otomatik algılar)
- PDF dosyalarından ve fotoğraflardan soru alanı seçme ve kırpma
- Kırpılan alanları yeniden düzenleme, silme, kalem ve metin ekleme
- Gelişmiş **Soru Yazım Editörü** (tablo boyut seçici, kesir/kök/üs denklem aracı, sembol paleti)
- Vektör **Çizim Stüdyosu** (canlı şekil önizleme, **Taşı**, çoğalt, geri al/yinele ve yeniden düzenleme)
- Soruları sürükleyerek veya **`[✥]`** dokun-bırak / uzun basma ile sıralama, bölümlere ayırma ve numaralandırma
- Sorulara cevap anahtarı işaretleme

### Sınav düzeni ve çıktı
- Yazılı kâğıdı, yaprak test ve deneme sınavı düzenleri
- **Akıllı sayfa sığdırma** (`Standart`, `Otomatik dengeli`, `Taşan son sayfayı sığdır`, `1 sayfaya sığdır`, `2 sayfaya sığdır`)
- Tek, iki veya üç sütunlu sayfa yerleşimi
- A4 ve A5 kâğıt boyutları; dikey ve yatay yönlendirme
- Kenar boşlukları ve soru aralıklarını ayarlama
- Metin veya görsel filigran
- Cevap anahtarı ve **özel optik form yükleme** (`PNG`, `JPG`, `WebP`, `PDF`; ilk sayfa altı / devam / ayrı sayfa yerleşimi)
- PDF olarak dışa aktarma ve gruplar için farklı kitapçık sıraları

### Kullanım, mobil deneyim ve çevrimdışı destek
- Mobilde **yan yana 2 çerçeveli soru kartı**, ekran altında sabit hızlı işlem çubuğu ve **`↓ Ayarlar` / `↑ Sorular`** geçiş oku
- **Sayfa yenilense bile kaybolmayan otomatik kayıt** (IndexedDB + `localStorage` yedeği)
- Ana ekrana eklenebilir PWA ve çevrimdışı açılma desteği
- Tek dokunuşla zümre içi bağlantı paylaşımı

## Ekran görüntüleri

Aşağıdaki görseller, uygulamanın gerçek arayüzünün Chromium üzerinde masaüstü ve telefon ekran ölçülerinde alınmış ekran görüntüleridir. Ana dala yapılan başarılı kalite kontrolü çalıştırmalarında otomatik olarak yenilenir.

### Masaüstü görünümü

![Aren Sınav Atölyesi masaüstü görünümü](docs/screenshots/testmaker-desktop.png)

### Mobil görünüm

![Aren Sınav Atölyesi mobil görünümü](docs/screenshots/testmaker-mobile.png)

## Hızlı başlangıç

Proje statik dosyalardan oluşur; paket kurulumu veya derleme gerekmez.

1. Depoyu bilgisayarınıza indirin veya klonlayın.
2. Proje kök dizininde yerel web sunucusu başlatın:

~~~bash
python -m http.server 4173
~~~

3. Tarayıcıda http://localhost:4173/ adresini açın.

Ana sayfa uygulama klasörüne yönlendirir. Uygulamayı doğrudan açmak için:

~~~text
http://localhost:4173/outputs/soru-sinav-atolyesi/
~~~

PDF.js, jsPDF, html2canvas ve Lucide tarayıcı dosyaları uygulamayla birlikte depoda bulunur. Sürümleri ve ilgili lisans metinleri [vendor/README.md](outputs/soru-sinav-atolyesi/vendor/README.md) dosyasında listelenmiştir.

## Veri ve gizlilik yaklaşımı

Aren Sınav Atölyesi'nin mevcut sürümünde uygulama sunucusu, kullanıcı hesabı veya bulut veri tabanı bulunmaz. PDF ve görseller tarayıcı içinde işlenir; uygulama taslakları aynı tarayıcının yerel depolama alanına kaydeder. Uygulama kodunda harici bir API'ye dosya yükleyen bir istek bulunmamaktadır.

- Taslaklar aynı cihaz ve tarayıcı profili içinde saklanır; başka cihazlarla otomatik eşitlenmez.
- Tarayıcı site verileri temizlenirse kaydedilmiş taslaklar silinebilir.
- Ortak kullanılan cihazlarda hassas öğrenci veya kişisel bilgileri saklamayın; işiniz bittiğinde taslakları ve tarayıcı verilerini temizleyin.
- Çevrimdışı kullanım, uygulama dosyalarının önbelleğe alınmasına bağlıdır; ilk açılış için internet bağlantısı gerekir.

## Test ve kalite kontrolü

Her push ve pull request'te GitHub Actions otomatik olarak JavaScript sözdizimini, yerel uygulama kaynaklarını, PWA dosyalarını ve üçüncü taraf lisans dosyalarını kontrol eder. Ardından Chromium üzerinde tarayıcı regresyon testlerini çalıştırır.

[Quality checks sonuçlarını görüntüle](https://github.com/gokhankey/test-olusturucu/actions/workflows/quality.yml).

Tarayıcı testini yerelde çalıştırmak için Playwright ve Chromium'u kurun:

~~~bash
npm install --no-save --no-package-lock playwright@1.66.0
npx playwright install chromium
node tests/browser/run.mjs
~~~

Tüm kontroller başarılı olduğunda terminalde **ALL CHECKS PASSED** görünür. Test sayfasını elle çalıştırmak için Python yerel sunucusunu başlattıktan sonra http://localhost:4173/tests/browser/verification.html adresini açın.

Test belgeleri ve sentetik örnek dosyalar [tests/browser](tests/browser/) klasöründedir. Ayrıntılar için [test yönergelerine](tests/browser/README.md) bakın.

## Proje yapısı

~~~text
.
├── .github/
│   ├── ISSUE_TEMPLATE/
│   └── workflows/
├── docs/
│   └── screenshots/
├── docs/
│   ├── screenshots/
│   └── GOOGLE_FORM_SETUP.md
├── scripts/
│   └── create-feedback-form.gs
├── outputs/
│   └── soru-sinav-atolyesi/
│       ├── app.js
│       ├── index.html
│       ├── styles.css
│       ├── manifest.webmanifest
│       ├── sw.js
│       └── vendor/
├── tests/
│   ├── browser/
│   └── smoke_check.py
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── README.md
└── SECURITY.md
~~~

## Geri bildirim formu kurulumu

Öğretmenlerden anonim geri bildirim toplamak için Google Form ve yanıt tablosu oluşturan Apps Script aracı [scripts/create-feedback-form.gs](scripts/create-feedback-form.gs) dosyasındadır. Kurulum adımları [Google Form kurulum rehberinde](docs/GOOGLE_FORM_SETUP.md) açıklanmıştır. Form bağlantısı oluşturulduktan sonra canlı uygulamadaki geri bildirim düğmesine bağlanabilir.

## GitHub depo tanıtımı

Depo sayfasındaki **About** bölümünün açıklaması, web sitesi ve konu etiketleri için önerilen değerler [docs/REPOSITORY_PROFILE.md](docs/REPOSITORY_PROFILE.md) dosyasında yer alır.

## Katkıda bulunma

Hata bildirimi, özellik önerisi veya kod katkısı memnuniyetle karşılanır. Önce [CONTRIBUTING.md](CONTRIBUTING.md) dosyasını okuyun; ardından GitHub Issues veya pull request kullanın. Öğrenci verisi, kişisel bilgi veya gerçek sınav dokümanı içeren dosyaları herkese açık issue ya da pull request'lere eklemeyin.

## Lisans

Bu proje [MIT Lisansı](LICENSE) altında yayımlanmıştır. Telif hakkı © 2026 Gokhan Key.

Uygulamayla birlikte dağıtılan üçüncü taraf kütüphaneler kendi lisanslarına tabidir; ilgili lisans metinleri vendor klasöründedir.

---

# English

**Aren Sınav Atölyesi** is a browser-based exam design studio that helps teachers prepare written exams, worksheets, and mock exams from questions selected from existing PDFs and images.

The project grew out of a mathematics teacher's practical need to collect, crop, arrange, and export exam questions without moving files to a server.

### Main capabilities

- Crop questions from PDF files and images.
- Edit, reorder, resize, and group questions.
- Add manually formatted questions.
- Configure written exams, worksheets, and mock exams.
- Customize columns, paper size, orientation, margins, spacing, and watermarks.
- Include answer keys and optical forms.
- Export the final document as PDF.
- Install the app as a PWA and cache its static assets for offline use.

### Run locally

No build step is required. Start a static web server from the repository root:

~~~bash
python -m http.server 4173
~~~

Open http://localhost:4173/ in your browser.

### Privacy model

The current version has no application backend, user accounts, or cloud database. PDF and image processing happens in the browser. Drafts are stored in the browser's local storage and are not synchronized across devices. Clearing site data may remove saved drafts.

### Testing

GitHub Actions runs static integrity checks and the browser regression suite in Chromium on pushes and pull requests.

To run the browser suite locally, install Playwright and Chromium, then run:

~~~bash
npm install --no-save --no-package-lock playwright@1.66.0
npx playwright install chromium
node tests/browser/run.mjs
~~~

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and [browser test instructions](tests/browser/README.md) for more information.

### License

This project is distributed under the [MIT License](LICENSE). Copyright (c) 2026 Gokhan Key. Third-party libraries retain their own licenses, which are included in the vendor directory.
