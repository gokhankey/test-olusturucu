/**
 * Test Oluşturucu için Google Form geri bildirim formu oluşturur.
 * Kurulum: https://script.google.com -> Yeni proje -> bu kodu yapıştır -> Kaydet -> Çalıştır.
 * İlk çalıştırmada Google izin ekranı çıkar. Bu kod yalnızca kendi Google hesabınızda
 * form ve yanıt tablosu oluşturur; yanıt verenlerden e-posta toplamaz.
 *
 * ÖNEMLİ: Aynı projede bu işlevi tekrar çalıştırırsanız mevcut form bağlantılarını gösterir;
 * ikinci bir form oluşturmaz.
 */
function createTestMakerFeedbackForm() {
  const properties = PropertiesService.getScriptProperties();
  const existingId = properties.getProperty('TESTMAKER_FEEDBACK_FORM_ID');

  if (existingId) {
    try {
      const existingForm = FormApp.openById(existingId);
      Logger.log('FORMU DOLDURMA LİNKİ: ' + existingForm.getPublishedUrl());
      Logger.log('FORMU DÜZENLEME LİNKİ: ' + existingForm.getEditUrl());
      Logger.log('YANITLAR TABLOSU: ' + (properties.getProperty('TESTMAKER_FEEDBACK_SHEET_URL') || ''));
      return;
    } catch (error) {
      // Önceki form silinmişse yeni bir form oluştur.
      properties.deleteProperty('TESTMAKER_FEEDBACK_FORM_ID');
      properties.deleteProperty('TESTMAKER_FEEDBACK_SHEET_URL');
    }
  }

  const form = FormApp.create('Test Oluşturucu | Öğretmen Geri Bildirimi');
  form.setDescription(
    'Test Oluşturucu’yu denediğiniz için teşekkür ederiz. Bu kısa form, aracı öğretmenler için ' +
    'daha kullanışlı hâle getirmemize yardımcı olacak. Doldurmanız yaklaşık 2 dakika sürer.\n\n' +
    'E-posta adresiniz otomatik olarak toplanmaz. İletişim bilgisi vermek istemezseniz formu ' +
    'isimsiz gönderebilirsiniz. Lütfen öğrenci adı veya başka kişisel veri yazmayın.'
  );
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  form.setShowLinkToRespondAgain(false);
  form.setProgressBar(true);
  form.setConfirmationMessage('Geri bildiriminiz için teşekkür ederiz. Görüşünüz Test Oluşturucu’yu geliştirmemize yardımcı olacak.');

  form.addSectionHeaderItem()
    .setTitle('Kullanım deneyiminiz')
    .setHelpText('Aracı nasıl denediğinizi ve genel deneyiminizi öğrenmek istiyoruz.');

  form.addMultipleChoiceItem()
    .setTitle('Hangi cihazda denediniz?')
    .setChoiceValues(['Bilgisayar', 'Telefon', 'Tablet', 'Birden fazla cihaz'])
    .setRequired(true);

  form.addCheckboxItem()
    .setTitle('Hangi özellikleri denediniz?')
    .setChoiceValues([
      'PDF’den soru alma veya soru kırpma',
      'Görselden soru ekleme',
      'Soruları test sayfasına yerleştirme ve düzenleme',
      'Cevap anahtarı hazırlama',
      'PDF olarak çıktı alma',
      'Henüz yalnızca genel olarak inceledim',
      'Diğer'
    ])
    .setRequired(false);

  form.addScaleItem()
    .setTitle('Kullanımı ne kadar kolay buldunuz?')
    .setBounds(1, 5)
    .setLabels('Çok zor', 'Çok kolay')
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('Hazırlamak istediğiniz testi oluşturabildiniz mi?')
    .setChoiceValues([
      'Evet, sorunsuz oluşturabildim',
      'Kısmen, bazı adımlarda zorlandım',
      'Hayır, tamamlayamadım',
      'Sadece özellikleri inceledim'
    ])
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('En faydalı bulduğunuz özellik hangisiydi?')
    .setHelpText('İsteğe bağlı')
    .setRequired(false);

  form.addSectionHeaderItem()
    .setTitle('Sorunlar ve öneriler')
    .setHelpText('Yaşadığınız sorunları ve geliştirme fikirlerinizi paylaşabilirsiniz.');

  form.addMultipleChoiceItem()
    .setTitle('Kullanırken herhangi bir hata veya sorun yaşadınız mı?')
    .setChoiceValues(['Evet', 'Hayır', 'Emin değilim'])
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('Sorun yaşadıysanız ne olduğunu ve hangi adımda karşılaştığınızı anlatır mısınız?')
    .setHelpText('Mümkünse kullandığınız cihazı ve tarayıcıyı da belirtin. İsteğe bağlı')
    .setRequired(false);

  form.addParagraphTextItem()
    .setTitle('Eklenmesini veya değiştirilmesini istediğiniz özellikler nelerdir?')
    .setHelpText('Aklınıza gelen her türlü öneriyi yazabilirsiniz. İsteğe bağlı')
    .setRequired(false);

  form.addParagraphTextItem()
    .setTitle('Başka paylaşmak istediğiniz görüş var mı?')
    .setHelpText('İsteğe bağlı')
    .setRequired(false);

  form.addTextItem()
    .setTitle('Size dönüş yapmamızı isterseniz e-posta adresiniz')
    .setHelpText('Tamamen isteğe bağlıdır. Boş bırakırsanız geri bildiriminiz isimsiz kalır.')
    .setRequired(false);

  // Yanıtları ayrı bir Google E-Tablolar dosyasında toplar.
  const responseSheet = SpreadsheetApp.create('Test Oluşturucu - Öğretmen Geri Bildirimleri');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, responseSheet.getId());

  // Forms'un güncel yayınlama akışını destekleyen hesaplarda formu yayımlar.
  try {
    form.setPublished(true);
  } catch (error) {
    Logger.log('Form oluşturuldu. Gerekirse Google Form ekranından formu yayımlayın: ' + error);
  }

  properties.setProperty('TESTMAKER_FEEDBACK_FORM_ID', form.getId());
  properties.setProperty('TESTMAKER_FEEDBACK_SHEET_URL', responseSheet.getUrl());

  Logger.log('FORMU DOLDURMA LİNKİ: ' + form.getPublishedUrl());
  Logger.log('FORMU DÜZENLEME LİNKİ: ' + form.getEditUrl());
  Logger.log('YANITLAR TABLOSU: ' + responseSheet.getUrl());
}
