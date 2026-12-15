# Google Form geri bildirim kurulumu

Bu proje için öğretmenlerin Test Oluşturucu hakkındaki deneyimlerini toplayan bir Google Form oluşturmak üzere Apps Script kullanılır.

## Formun içeriği

- Kullanılan cihaz
- Denenen özellikler
- Kullanım kolaylığı (1–5)
- Testin tamamlanıp tamamlanamadığı
- En faydalı özellik
- Hata yaşanıp yaşanmadığı ve hata açıklaması
- Özellik önerileri
- İsteğe bağlı ek görüş
- İsteğe bağlı iletişim e-postası

E-posta otomatik toplanmaz. İletişim alanı boş bırakıldığında form isimsiz gönderilebilir. Formu dolduran kişilere öğrenci adı veya başka kişisel veri yazmamaları hatırlatılır.

Yanıtlar, formu oluşturan kişinin Google Drive hesabında ayrı bir Google E-Tablolar dosyasına kaydedilir.

## Kurulum

1. Google hesabınızla [Google Apps Script](https://script.google.com/) sayfasını açın.
2. **Yeni proje** oluşturun.
3. Projedeki örnek kodu silin.
4. Bu klasördeki [create-feedback-form.gs](../scripts/create-feedback-form.gs) dosyasının tamamını kopyalayıp kod alanına yapıştırın.
5. Kaydedin. Üstteki işlev listesinden `createTestMakerFeedbackForm` seçiliyken **Çalıştır**'a basın.
6. İlk çalıştırmada Google'ın istediği izinleri kendi hesabınızla onaylayın.
7. Çalıştırma tamamlanınca **Yürütme günlüğü** bölümünü açın. Şu üç bağlantıyı göreceksiniz:
   - **FORMU DOLDURMA LİNKİ:** öğretmenlerle paylaşılacak bağlantı.
   - **FORMU DÜZENLEME LİNKİ:** form ayarları ve soruları değiştirmek için.
   - **YANITLAR TABLOSU:** gelen cevapların kaydedileceği e-tablo.

> İşlevi aynı Apps Script projesinde tekrar çalıştırırsanız ikinci bir form oluşturmaz; mevcut bağlantıları yeniden günlükte gösterir.

## Son adım: web sitesine ekleme

Formu oluşturduktan sonra **FORMU DOLDURMA LİNKİ** bağlantısını proje sahibine iletin. Bu bağlantı, web sitesindeki **Geri Bildirim Gönder** düğmesine bağlanacaktır. Form bağlantısı henüz oluşturulmadığı için sitede sahte veya çalışmayan bir bağlantı kullanılmamalıdır.
