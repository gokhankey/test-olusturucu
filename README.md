# Aren Academy TestMaker

![Pages deployment](https://github.com/gokhankey/test-olusturucu/actions/workflows/pages.yml/badge.svg)
![Quality checks](https://github.com/gokhankey/test-olusturucu/actions/workflows/quality.yml/badge.svg)

**Aren Academy TestMaker**, öğretmenlerin mevcut PDF ve görsellerinden soru seçerek yazılı kâğıdı, yaprak test ve deneme sınavı hazırlamasına yardımcı olan tarayıcı tabanlı bir araçtır.

- **Canlı uygulama:** https://gokhankey.github.io/test-olusturucu/
- **Kaynak kod:** https://github.com/gokhankey/test-olusturucu
- **Dil:** Türkçe
- **Teknoloji:** HTML, CSS ve JavaScript; derleme adımı gerektirmez.

## Neden geliştirildi?

Sınav hazırlarken soruları farklı PDF ve görsellerden tek tek alıp düzenlemek, sayfaya yerleştirmek ve çıktı hazırlamak zaman alır. TestMaker bu işlemleri tek bir çalışma alanında birleştirmek amacıyla geliştirildi. Proje, bir matematik öğretmeninin günlük sınav hazırlama ihtiyacından doğmuştur.

## Özellikler

### Soru hazırlama
- PDF dosyalarından ve fotoğraflardan soru alanı seçme ve kırpma
- Kırpılan alanları yeniden düzenleme, silme ve büyütme
- Soru editörüyle metin ve biçimlendirilmiş içerik ekleme
- Soruları sıralama, bölümlere ayırma ve numaralandırmayı yönetme
- Sorulara cevap anahtarı işaretleme

### Sınav düzeni ve çıktı
- Yazılı kâğıdı, yaprak test ve deneme sınavı düzenleri
- Tek, iki veya üç sütunlu sayfa yerleşimi
- A4 ve A5 kâğıt boyutları; dikey ve yatay yönlendirme
- Kenar boşlukları ve soru aralıklarını ayarlama
- Metin veya görsel filigran
- Cevap anahtarı ve optik form seçenekleri
- PDF olarak dışa aktarma
- Gruplar için farklı kitapçık sıraları

### Kullanım ve çevrimdışı destek
- Mobil cihazlarda kullanılabilen, ana ekrana eklenebilir PWA
- İlk yüklemeden sonra önbelleğe alınan uygulama dosyalarıyla çevrimdışı açılma desteği
- Kayıt ve taslakları aynı tarayıcıda saklama

## Hızlı başlangıç

Proje statik dosyalardan oluşur; paket kurulumu veya derleme gerekmez.

1. Depoyu bilgisayarınıza indirin veya klonlayın.
2. Proje kök dizininde bir yerel web sunucusu başlatın:

~~~bash
python -m http.server 4173
~~~

3. Tarayıcıda şu adresi açın:

~~~text
http://localhost:4173/
~~~

Ana sayfa uygulama klasörüne yönlendirir. Doğrudan açmak için:

~~~text
http://localhost:4173/outputs/soru-sinav-atolyesi/
~~~

PDF.js, jsPDF, html2canvas ve Lucide tarayıcı dosyaları uygulamayla birlikte depoda bulunur. Sürümleri ve ilgili lisans metinleri [vendor/README.md](outputs/soru-sinav-atolyesi/vendor/README.md) dosyasında listelenmiştir.

## Veri ve gizlilik yaklaşımı

TestMaker'ın mevcut sürümünde uygulama sunucusu, kullanıcı hesabı veya bulut veri tabanı bulunmaz. PDF ve görseller tarayıcı içinde işlenir; uygulama taslakları aynı tarayıcının yerel depolama alanına kaydeder. Uygulama kodunda harici bir API'ye dosya yükleyen bir istek bulunmamaktadır.

- Taslaklar aynı cihaz ve tarayıcı profili içinde saklanır; başka cihazlarla otomatik eşitlenmez.
- Tarayıcı site verileri temizlenirse kaydedilmiş taslaklar silinebilir.
- Ortak kullanılan cihazlarda hassas öğrenci veya kişisel bilgileri saklamayın; işiniz bittiğinde taslakları ve tarayıcı verilerini temizleyin.
- Çevrimdışı kullanım, uygulama dosyalarının önbelleğe alınmasına bağlıdır; ilk açılış için internet bağlantısı gerekir.

## Test ve kalite kontrolü

### GitHub Actions

Her push ve pull request'te **Quality checks** iş akışı otomatik olarak:

- Ana JavaScript dosyasının ve tarayıcı testlerinin sözdizimini kontrol eder.
- Uygulama HTML dosyasının yerel kaynaklarını doğrular.
- PWA manifestindeki ikonların ve Service Worker önbellek girdilerinin varlığını denetler.
- Üçüncü taraf kütüphanelerin lisans dosyalarını kontrol eder.
- Chromium üzerinde tarayıcı regresyon testlerini çalıştırır.

[Quality checks sonuçlarını görüntüle](https://github.com/gokhankey/test-olusturucu/actions/workflows/quality.yml).

### Tarayıcı regresyon testini yerelde çalıştırma

Playwright ve Chromium bir kez kurulduktan sonra:

~~~bash
npm install --no-save --no-package-lock playwright@1.66.0
npx playwright install chromium
node tests/browser/run.mjs
~~~

Test çalıştırıcısı yerel web sunucusunu kendisi başlatır ve mevcut regresyon sayfasını Chromium'da açar. Tüm kontroller başarılı olduğunda terminalde **ALL CHECKS PASSED** görünür.

### Test sayfasını elle çalıştırma

Uygulama testlerini sayfa üzerinde elle incelemek isterseniz proje kökünde:

~~~bash
python -m http.server 4173
~~~

Ardından şu sayfayı açın:

~~~text
http://localhost:4173/tests/browser/verification.html
~~~

**Run regression checks** düğmesine basın. Test paketi PDF/görsel kırpma, kırpma düzenleme, soru sıralama, bölüm numaralandırması, sayfa yerleşimi, filigran ve PDF dışa aktarma gibi akışları kontrol eder.

Test belgeleri ve sentetik örnek dosyalar [tests/browser](tests/browser/) klasöründedir. Ayrıntılar için [test yönergelerine](tests/browser/README.md) bakın.

## Proje yapısı

~~~text
.
├── .github/
│   ├── ISSUE_TEMPLATE/
│   └── workflows/
│       ├── pages.yml
│       └── quality.yml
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
├── CONTRIBUTING.md
├── SECURITY.md
└── README.md
~~~

## Katkıda bulunma

Hata bildirimi, özellik önerisi veya kod katkısı memnuniyetle karşılanır. Önce [CONTRIBUTING.md](CONTRIBUTING.md) dosyasını okuyun; ardından GitHub Issues veya pull request kullanın. Öğrenci verisi, kişisel bilgi veya gerçek sınav dokümanı içeren dosyaları herkese açık issue ya da pull request'lere eklemeyin.

## Lisans durumu

Bu depoda henüz proje geneli için bir açık kaynak lisansı seçilmemiştir. Depodaki kodun herkese açık olması, tek başına başkalarına kodu kullanma, değiştirme veya dağıtma izni vermez. Proje sahibi lisans tercihini belirledikten sonra kök dizine LICENSE dosyası eklenecektir.

Uygulamayla birlikte dağıtılan üçüncü taraf kütüphaneler kendi lisanslarına tabidir; ilgili lisans metinleri vendor klasöründedir.

---

# English

**Aren Academy TestMaker** is a browser-based tool that helps teachers prepare written exams, worksheets, and mock exams from questions selected from existing PDFs and images.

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

A project-wide open-source license has not yet been selected. Public visibility does not itself grant permission to reuse, modify, or redistribute this project's code. Third-party libraries retain their own licenses, which are included in the vendor directory.
