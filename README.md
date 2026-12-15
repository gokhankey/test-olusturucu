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

## Ekran görüntüleri ve tanıtım

Uygulamayı incelemek için canlı demoyu açabilir veya kaynak kodu yerel olarak çalıştırabilirsiniz. Depoya henüz doğrulanmış ekran görüntüleri eklenmemiştir; yanlış veya eski ekran görüntüsü kullanmamak için burada temsili görsel yayımlanmamıştır.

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

> PDF.js, jsPDF, html2canvas ve Lucide tarayıcı dosyaları uygulamayla birlikte depoda bulunur. Sürümleri ve ilgili lisans metinleri [vendor/README.md](outputs/soru-sinav-atolyesi/vendor/README.md) dosyasında listelenmiştir.

## Veri ve gizlilik yaklaşımı

TestMaker'ın mevcut sürümünde uygulama sunucusu, kullanıcı hesabı veya bulut veri tabanı bulunmaz. PDF ve görseller tarayıcı içinde işlenir; uygulama taslakları aynı tarayıcının yerel depolama alanına kaydeder. Uygulama kodunda harici bir API'ye dosya yükleyen bir istek bulunmamaktadır.

- Taslaklar aynı cihaz ve tarayıcı profili içinde saklanır; başka cihazlarla otomatik eşitlenmez.
- Tarayıcı site verileri temizlenirse kaydedilmiş taslaklar silinebilir.
- Ortak kullanılan cihazlarda hassas öğrenci veya kişisel bilgileri saklamayın; işiniz bittiğinde taslakları ve tarayıcı verilerini temizleyin.
- Çevrimdışı kullanım, uygulama dosyalarının önbelleğe alınmasına bağlıdır; ilk açılış için internet bağlantısı gerekir.

## Test ve kalite kontrolü

### Otomatik kontroller

Her push ve pull request'te GitHub Actions aşağıdaki kontrolleri çalıştırır:

- Ana JavaScript dosyasının sözdizimi kontrolü
- Tarayıcı regresyon dosyasının sözdizimi kontrolü
- Uygulama HTML dosyasının yerel kaynakları
- PWA manifestindeki ikonlar
- Service Worker önbellek listesi
- Üçüncü taraf kütüphane lisans dosyalarının varlığı

Bu kontroller statik paket bütünlüğünü denetler; gerçek tarayıcı etkileşim testlerinin yerine geçmez.

### Tarayıcı regresyon testi

Daha kapsamlı manuel tarayıcı testi için proje kökünde yerel sunucuyu çalıştırın:

~~~bash
python -m http.server 4173
~~~

Ardından şu sayfayı açın:

~~~text
http://localhost:4173/tests/browser/verification.html
~~~

**Run regression checks** düğmesine basın. Test paketi PDF/görsel kırpma, kırpma düzenleme, soru sıralama, bölüm numaralandırması, sayfa yerleşimi, filigran ve PDF dışa aktarma gibi akışları kontrol eder. Başarı sonunda **ALL CHECKS PASSED** mesajı görüntülenir.

Test belgeleri ve örnek dosyalar [tests/browser](tests/browser/) klasöründedir. Bu testlerin kapsamı ve çalıştırılması için [test yönergelerine](tests/browser/README.md) bakın.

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

Static checks run in GitHub Actions on pushes and pull requests. A separate browser regression suite can be run manually at:

http://localhost:4173/tests/browser/verification.html

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and [browser test instructions](tests/browser/README.md) for more information.

### License

A project-wide open-source license has not yet been selected. Public visibility does not itself grant permission to reuse, modify, or redistribute this project's code. Third-party libraries retain their own licenses, which are included in the vendor directory.
