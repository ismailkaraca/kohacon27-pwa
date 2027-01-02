# KohaCon27 İstanbul — Kullanım Kılavuzu

**Etkinlik:** KohaCon27 İstanbul Konferansı ve Hackfest  
**Tarih ve Mekân:** 23–27 Ağustos 2027 • Rami Kütüphanesi, İstanbul (T.C. Kültür ve Turizm Bakanlığı — KYGM ev sahipliğinde)  
**Canlı Uygulama (PWA):** <https://kohacon27.cloud.run>  
**Resmi Konferans Web Sitesi:** <https://kohacon27.ktb.gov.tr/>  
**Uygulama Sürümü:** `kohacon27-shell-v40`

> **Özel Erişim Adresleri (Giriş Gerektirmez)**
> - **Salon TV / Kiosk Ekranı:** `https://kohacon27.cloud.run/kiosk` *(15 sn otomatik salon döngüsü için `/kiosk?cycle=1`)*
> - **Çevrimiçi Sertifika Doğrulama:** `https://kohacon27.cloud.run/verify` *(doğrudan kod ile `/verify?code=KC27-IST-...`)*
> - **Dijital Kartvizit Sayfası:** `https://kohacon27.cloud.run/card?d=...` *(katılımcı kartvizit QR kodlarından açılır)*

---

## İçindekiler

1. [Uygulamaya Genel Bakış](#1-uygulamaya-genel-bakış)
2. [Hızlı Başlangıç](#2-hızlı-başlangıç)
3. [Uygulamayı Cihaza Yükleme ve Bildirimler](#3-uygulamayı-cihaza-yükleme-ve-bildirimler)
4. [Ana Menüler ve Özellikler](#4-ana-menüler-ve-özellikler)
   - [4.1. Program ve Fotoğraf Duvarı](#41-program-ve-fotoğraf-duvarı)
   - [4.2. Konuşmacılar](#42-konuşmacılar)
   - [4.3. Mekân Krokisi ve Pratik Rehber](#43-mekân-krokisi-ve-pratik-rehber)
   - [4.4. Canlı Soru-Cevap ve Çeviri](#44-canlı-soru-cevap-ve-çeviri)
   - [4.5. Kartım: Dijital Kartvizit, Yemek QR ve Profil](#45-kartım-dijital-kartvizit-yemek-qr-ve-profil)
   - [4.6. Katılım Sertifikası ve Sosyal Medya Paylaşımı](#46-katılım-sertifikası-ve-sosyal-medya-paylaşımı)
   - [4.7. Salon TV Ekranı](#47-salon-tv-ekranı)
   - [4.8. Çevrimiçi Sertifika Doğrulama](#48-çevrimiçi-sertifika-doğrulama)
5. [Gizlilik ve KVKK](#5-gizlilik-ve-kvkk)
6. [Yönetici Paneli Kılavuzu](#6-yönetici-paneli-kılavuzu)
7. [Sık Sorulan Sorular ve Sorun Giderme](#7-sık-sorulan-sorular-ve-sorun-giderme)

---

## 1. Uygulamaya Genel Bakış

**KohaCon27 İstanbul PWA**, konferans ve Hackfest süresince ihtiyacınız olan tüm araçları uygulama mağazası gerektirmeden doğrudan tarayıcınızda ve ana ekranınızda sunan resmi etkinlik rehberidir.

- **5 Dil Desteği:** 🇹🇷 **Türkçe (`TR`)**, 🇬🇧 **English (`EN`)**, 🇫🇷 **Français (`FR`)**, 🇩🇪 **Deutsch (`DE`)** ve 🇳🇿 **Māori (`MI`)**. İlk açılışta cihazınızın dili otomatik algılanır; cihaz dili bu 5 dilden biri değilse uygulama varsayılan olarak **İngilizce** açılır. İstediğiniz zaman üst çubuktaki dil seçicisinden değiştirebilirsiniz.
- **Tema (Gündüz / Gece):** Uygulama varsayılan olarak cihazınızın sistem temasını izler. Üst çubuktaki **Gündüz / Gece** düğmesiyle karanlık veya aydınlık moda tek dokunuşla geçebilirsiniz.
- **Çevrimdışı Çalışma:** Uygulama, oturum programını ve temel kabuğu cihazınızda önbelleğe alır (`kohacon27-shell-v40`). İnternet bağlantınız kesildiğinde üstte *"Çevrimdışı moddasınız — kaydedilen program görüntüleniyor."* uyarısı görünür ve kayıtlı programa erişmeye devam edebilirsiniz.

### Üst Çubuk ve Gezinme Yapısı

| Konum | Öğeler |
| --- | --- |
| **Masaüstü Üst Menü** | `Program` • `Konuşmacı` • `Kartım` • `Sertifika` • `Mekân` • `Soru-Cevap` |
| **Mobil Alt Çubuk** | `Program` • `Kişiler` • `Kartım` • `Sertifika` • `Mekân` • `Soru` |
| **Üst Sağ Araçlar** | `Yönetim` *(yalnızca organizatörler)* • Dil (`TR/EN/FR/DE/MI`) • Tema (`Gündüz/Gece`) • Kurulum (`⬇`) • Duyurular (`🔔`) • `Giriş Yap` / `Çıkış` |

---

## 2. Hızlı Başlangıç

Uygulamayı **giriş yapmadan** da açabilir; konferans programını, konuşmacıları, Rami Kütüphanesi krokisini, onaylı soru-cevapları, onaylı fotoğraf galerisini ve duyuruları inceleyebilirsiniz. Kişisel özellikler (favori programı kaydetme, dijital kartvizit, yemek QR kartı, katılım sertifikası, soru sorma, oturum değerlendirme, fotoğraf yükleme/oylama ve arka plan bildirimleri) için saniyeler içinde oturum açabilirsiniz.

### 5 Adımda Konferansa Hazırlanın

1. **Uygulamayı Açın:** Telefon veya bilgisayar tarayıcınızdan <https://kohacon27.cloud.run> adresine gidin.
2. **Ana Ekrana Ekleyin:** İlk açılışta beliren **KohaCon27 Kurulumu** penceresinden (veya üst çubuktaki `⬇` simgesinden) uygulamayı cihazınıza yükleyin.
3. **Giriş Yapın:** Üst çubuktaki **Giriş Yap** düğmesine veya ana ekrandaki **Katılımcı Girişi Yapın** kartına dokunun. Size uygun yöntemi seçin:
   - **Google / Gmail ile Giriş:** Tek tıkla mevcut Google hesabınızla bağlanın.
   - **E-posta Girişi:** Daha önce oluşturduğunuz kurumsal (`.gov.tr`, `.edu.tr`) veya kişisel e-posta ve şifrenizle girin *(şifrenizi unuttuysanız **Şifremi Unuttum** bağlantısını kullanın)*.
   - **Hesap Oluştur:** Gmail zorunlu değildir. *Ad Soyad*, isteğe bağlı *Kurum / Kütüphane*, *E-posta Adresi* ve en az 6 karakterli *Şifre* ile hesap açın.
   - **Misafir Girişi:** E-posta adresi vermeden yalnızca *Ad Soyad* ve isteğe bağlı *Kurum / Kütüphane* bilginizi yazıp **Misafir Olarak Devam Et**'e dokunun.
4. **Bildirimleri Onaylayın:** Giriş sonrası açılan **Konferans Bildirimleri Aktif** penceresinde **Bildirimleri Aç & Onayla** düğmesine dokunarak duyuruları ve 10 dakika öncesi oturum hatırlatmalarını açın.
5. **Programınızı ve Kartınızı Oluşturun:**
   - **Program** sekmesinde katılmak istediğiniz oturumların yıldız (`★`) simgesine dokunarak **Programım** listenizi oluşturun.
   - **Kartım → 👤 Profil & Sertifika** bölümünden ad, kurum, rol ve ülke bilginizi kontrol edin; isterseniz **💼 Kartvizit** sekmesinden dijital kartvizit QR kodunuzu hazırlayın.

> **Not:** Giriş yaptığınızda sistem size benzersiz bir kayıt kodu (`KC27-IST-...`) otomatik olarak tanımlar. Bu kod hem günlük **Yemek QR** kartınızda hem de **Katılım Sertifikası** doğrulamanızda kullanılır.

---

## 3. Uygulamayı Cihaza Yükleme ve Bildirimler

Uygulamayı bir PWA (Progressive Web App) olarak ana ekranınıza kurmanız özellikle tavsiye edilir:

- Duyurular ve salon/saat değişiklikleri cihazınıza anında ulaşır.
- Uygulama kapalıyken bile arka plan bildirimleri alırsınız *(iPhone/iPad için ana ekrana ekleme zorunludur)*.
- Ana ekrandan tek dokunuşla açılır ve internet kesildiğinde çevrimdışı çalışır.

### 3.1. Android (Google Chrome)

1. Chrome tarayıcısında <https://kohacon27.cloud.run> adresini açın.
2. İlk açılışta gelen **KohaCon27 Kurulumu** penceresinde **Uygulamayı Cihaza Yükle** düğmesine dokunun.
   - Pencereyi kapattıysanız üst çubuktaki **indirme (`⬇`)** simgesine dokunabilir veya Chrome'un sağ üstündeki **`⋮` Menü → Uygulamayı Yükle** yolunu izleyebilirsiniz.
3. Onay penceresinde **Yükle** seçeneğine dokunun. Kırmızı **KohaCon27** simgesi ana ekranınıza eklenecektir.

### 3.2. iOS — iPhone ve iPad (Safari)

> **Önemli (iOS):** Apple iOS cihazlarda anlık bildirim desteği yalnızca **Safari** üzerinden Ana Ekrana eklenen uygulamalarda çalışır. Chrome veya uygulama içi tarayıcı yerine **Safari** kullanın.

1. **Safari** ile <https://kohacon27.cloud.run> adresini açın.
2. Alt çubuktaki **Paylaş** (`□↑`) simgesine dokunun.
3. Aşağı kaydırıp **Ana Ekrana Ekle** (*Add to Home Screen*) seçeneğine dokunun ve sağ üstten **Ekle** ile onaylayın.
4. Tarayıcıyı kapatıp ana ekranınıza eklenen **KohaCon27** simgesinden uygulamayı açın ve giriş yapın.

### 3.3. Masaüstü (Google Chrome / Microsoft Edge)

1. Tarayıcıda <https://kohacon27.cloud.run> adresini açın.
2. Adres çubuğunun sağ ucundaki **Yükle** (`⊕` / bilgisayar simgesi) butonuna veya uygulama üst çubuğundaki **`⬇`** simgesine tıklayın.
3. **Yükle**'yi onaylayın; uygulama bağımsız pencere olarak bilgisayarınıza kurulur.

> **Simge Güncelleme İpucu:** Cihazınızda daha önceki sürümlerden kalma eski yeşil `K2` logolu simge varsa eski simgeyi kaldırıp tarayıcıdan tekrar yüklemeniz güncel kırmızı **KohaCon27** simgesinin hemen görünmesini sağlar.

### 3.4. Anlık Bildirimleri Açma, Test Etme ve Yönetme

- **Girişte Otomatik Etkinleştirme:** Oturum açtığınızda **Konferans Bildirimleri Aktif** penceresi görünür. **Bildirimleri Aç & Onayla** (izin zaten verilmişse **Tamam, Bildirimler Açık Kalsın**) düğmesine dokunun.
- **Kırmızı Uyarı Çubuğu:** Tarayıcı bildirim izni henüz verilmediyse veya bildirimler kapatıldıysa sayfanın üstünde kırmızı uyarı çubuğu görünür. Sağındaki **Bildirimleri Aç** düğmesine dokunarak anında açabilirsiniz.
- **Profil Çubuğundan Yönetim:** Oturum açıkken üstteki profil kartında **Bildirimler Açık** düğmesine dokunarak açılan pencereden **Örnek Bildirim Gönder** veya **Bildirimleri Kapat** işlemlerini yapabilirsiniz. Bildirimler kapalıyken **Bildirimler Kapalı** düğmesine dokunmanız bildirimleri doğrudan yeniden etkinleştirir.
- **Duyurular Penceresi (`🔔`):** Üst çubuktaki **zil (`🔔`)** simgesi okunmamış duyuru sayısını gösterir. Açılan **Duyurular & Bildirimler** penceresinde:
  - Resmi web sitesi (`kohacon27.ktb.gov.tr`) bağlantısına ulaşabilir,
  - **Anlık Bildirim Testi** kartındaki **Test Et** düğmesiyle cihazınızın bildirim alıp almadığını doğrulayabilir,
  - Tüm **Konferans Duyuruları** akışını kronolojik olarak okuyabilirsiniz.
- **10 Dakika Önceden Otomatik Hatırlatma:** **Programım** listenize (`★`) eklediğiniz bir oturumun başlamasına İstanbul saatine göre **10 dakika** kaldığında uygulama sesli/titreşimli bir canlı uyarı şeridi ve cihaz bildirimi gösterir.
- **Bildirim Tıklama Yönlendirmesi:** Gelen bir duyuru bildirimine dokunduğunuzda uygulama doğrudan ilgili sekmeye (ör. Program, belirli bir oturum, Mekân veya Soru-Cevap) ya da Duyurular listesine açılır.

---

## 4. Ana Menüler ve Özellikler

### 4.1. Program ve Fotoğraf Duvarı

Ana sayfa olan **Program** sekmesinin üstünde iki alt sekme yer alır: **`📅 Program Akışı`** ve **`📸 Fotoğraf Duvarı & Oylama`**.

#### `📅 Program Akışı`

- **5 Günlük Sekme Seçimi:**
  - `23 Ağu` (*Açılış*) • `24 Ağu` (*Konferans*) • `25 Ağu` (*Lightning*) • `26 Ağu` (*Hackfest 1*) • `27 Ağu` (*Hackfest 2*)
- **Salon Filtreleme:** `Tümü`, `F1 Büyük Salon`, `F2 Seminer Salonu`, `Rami Orta Avlu`, `Hackfest Lab`.
- **Canlı Oturum Göstergesi:** O an devam eden oturumlar kırmızı çerçeve ve yanıp sönen **`CANLI`** etiketiyle öne çıkar.
- **Kişisel Programım (`★`):** Her oturum kartının sağ üstündeki yıldız (`★`) düğmesine basarak oturumu favorilerinize ekleyin. Üstteki **`Programım (N)`** düğmesi yalnızca yıldızladığınız oturumları filtreler; seçimleriniz hesabınızla tüm cihazlarınızda eşitlenir.
- **Saat Çakışması Uyarısı:** Aynı gün içinde saatleri çakışan iki oturumu favorilerinize eklerseniz kartlarda otomatik olarak **`Saat Çakışması`** uyarı etiketi görünür.
- **Takvime Aktarma (`.ics` ve Google Calendar):**
  - Program başlığındaki **takvim (`.ics`)** düğmesi *(mobilde yalnızca takvim simgesi görünür)*, `Programım` filtresi açıksa yalnızca kişisel programınızı (`kohacon27-my-schedule.ics`), değilse o an görüntülenen oturumları (`kohacon27-schedule.ics`) indirir.
  - Her oturum kartının sağ altındaki takvim simgesi yalnızca o oturumu `.ics` olarak indirir.
  - Oturum detay penceresinde ek olarak tek tıkla **Google Calendar** bağlantısı da bulunur.
- **Oturum Detayı, Sunumlar ve Puanlama:** Bir oturumun başlığına veya açıklamasına dokunduğunuzda detay penceresi açılır. Buradan:
  - Oturumun tam açıklamasını okuyabilir,
  - Varsa **Sunumu Aç** ve **Kaydı İzle** bağlantılarına ulaşabilir,
  - **Soru Sor** düğmesiyle doğrudan o oturumun Canlı Soru-Cevap ekranına geçebilir,
  - **Oturumu Değerlendir** formunda **1–5 yıldız** verip en fazla **300 karakterlik** isteğe bağlı yorum yazarak **Puanı Gönder** ile geri bildirim bırakabilirsiniz.
- **Masaüstü Bilgi Paneli:** Geniş ekranlarda sağ tarafta **Son Duyurular**, **Konferans Özeti** (favori/toplam oturum), **Yaka Kartım** ve **Rami Kütüphanesi** kısayol kartları yer alır.

#### `📸 Fotoğraf Duvarı & Oylama`

*(Bu alana hem **Program → 📸 Fotoğraf Duvarı & Oylama** alt sekmesinden hem de **Soru-Cevap** sekmesindeki **📸 Fotoğraf Duvarı** düğmesinden ulaşabilirsiniz.)*

- **Fotoğraf Paylaşma:**
  1. Sağ üstteki **Fotoğraf Paylaş** düğmesine dokunun.
  2. **Cihazdan fotoğraf seçin** alanından bir görsel seçin. Görsel yükleme öncesi tarayıcınız tarafından otomatik olarak en fazla 960 px boyutunda sıkıştırılır *(sunucu kabul sınırı ~350 KB)*.
  3. İsterseniz en fazla **200 karakterlik** kısa bir açıklama ekleyin.
  4. **KVKK açık rıza** yayın izni kutusunu işaretleyin ve **Onaya Gönder**'e dokunun.
  5. Katılımcı fotoğrafları moderatör onayından sonra galeride yayınlanır *(yöneticilerin yüklediği fotoğraflar doğrudan yayına alınır)*.
- **Oylama ve Oy Limiti:**
  - Beğendiğiniz fotoğraflardaki **Oy Ver** (kalp) düğmesine dokunarak oy kullanabilirsiniz. Aynı düğmeye (**Oy Verildi**) tekrar dokunduğunuzda oyunuz geri alınır ve başka bir fotoğrafa aktarılabilir.
  - Kişi başı oy hakkı varsayılan olarak **6 oy**dur *(yönetici panelinden 1 ile 50 arasında değiştirilebilir)*; kalan hakkınız üstteki **`Oylarınız: X / Y`** rozetinde gösterilir.
  - Galeriyi **En Çok Oy Alanlar** (ilk 3 fotoğraf `🥇 #1`, `🥈 #2`, `🥉 #3` madalyası alır) veya **En Yeni** şeklinde sıralayabilir, fotoğraflara dokunarak tam ekran görüntüleyebilirsiniz.
- **Google Drive Galerisi:** Organizasyon komitesi ortak bir Google Drive klasör linki tanımladıysa üst çubukta **Drive Galerisi** düğmesi görünür ve yüksek çözünürlüklü etkinlik albümünü yeni sekmede açar.

---

### 4.2. Konuşmacılar

**Konuşmacı** *(mobilde **Kişiler**)* sekmesi, uluslararası Koha topluluğu ve KYGM konuşmacılarının tamamını listeler.

- **Anlık Arama:** Arama kutusuna isim, kurum, ülke kodu veya konu etiketi *(ör. `MARC21`, `Elasticsearch`, `REST API`, `Hackfest`)* yazarak listeyi daraltabilirsiniz.
- **Konuşmacı Profili:** Herhangi bir konuşmacı kartına dokunduğunuzda açılan pencerede uzmanlık etiketleri, tam **Biyografi** ve **Katıldığı Oturumlar** listelenir. Oturum kartına dokunarak doğrudan o oturumun detay ve puanlama penceresine geçebilirsiniz.

---

### 4.3. Mekân Krokisi ve Pratik Rehber

**Mekân** sekmesi Rami Kütüphanesi içindeki yön bulma ve İstanbul pratik bilgilerini tek ekranda toplar.

- **Etkileşimli Rami Kütüphanesi Krokisi:** Tarihi orta avlu çevresindeki **8 alandan** birine dokunun:
  1. `F1 Büyük Salon (Ana Oditoryum)` — Doğu Kanadı (500 Kişi, TR/EN simultane çeviri)
  2. `F2 Seminer Salonu` — Kuzey Kanadı (120 Kişi)
  3. `Hackfest Laboratuvarı` — Batı Kanadı (150 Kişi, fiber internet ve masa prizleri)
  4. `Rami Orta Avlu (Millet Bahçesi)` — Merkez açık hava alanı
  5. `Kayıt & QR Check-in Masası` — Güney Ana Giriş
  6. `Kahve & Çay İkram Alanı` — Doğu Avlu Kenarı
  7. `Mescit & Dinlenme` — Batı Kanadı
  8. `Danışma & Ulaşım Masası` — Güney Kanadı
- **Alan Bilgi Kartı:** Seçtiğiniz alanın kapasite/kanat rozeti, açıklaması, **Ana Kapıdan Yön Tarifi**, Wi-Fi/erişim bilgisi, varsa **Bu Salondaki Sıradaki Oturum** ve **Google Haritalar'da Aç (Rami Kütüphanesi)** düğmesi görüntülenir.
- **Pratik Bilgiler & İstanbul Rehberi:** Krokinin altında 4 rehber kartı yer alır:
  - **Ulaşım & Havaalanı:** T4 Tramvay (Rami durağı, 4 dk yürüyüş), M1A/M1B Metro (Sağmalcılar / Uluyol), IST Havalimanı (~35 dk), SAW (~55 dk).
  - **Yeme-İçme & Kahve:** Rami Orta Avlu kafeleri (`08:30–22:00`) ve Doğu Avlu konferans öğle ikramları (`12:30–14:00`).
  - **Hackfest & Geliştirici:** Batı Kanadı masa prizleri, fiber Wi-Fi, Bugzilla ve Koha Testing Docker desteği.
  - **Danışma & Acil Durum:** Kayıt & Danışma Masası (`08:30–18:00`), Acil Yardım `112`, Adres: *Yeni Rami Mah., Rami Kışla Cd. 98/1, Eyüpsultan, İstanbul*.
- **Sponsorlar & Destekçiler:** Sayfanın en altında *Ev Sahibi*, *Altın Sponsor*, *Gümüş Sponsor* ve *Topluluk* destekçileri ile web siteleri listelenir.

---

### 4.4. Canlı Soru-Cevap ve Çeviri

**Soru-Cevap** *(mobilde **Soru**)* sekmesi üzerinden konuşmacılara gerçek zamanlı soru gönderebilir ve topluluk sorularını oylayabilirsiniz.

1. **Oturum Seçin:** Açılır listeden sorunuzun ilgili olduğu oturumu seçin *(Program kartındaki **Soru Sor →** düğmesi veya Salon TV Q&A QR kodu ilgili oturumu otomatik seçer)*.
2. **Soru Yazın:** En fazla **1000 karakter** uzunluğunda sorunuzu yazın. Adınızın listede görünmesini istemiyorsanız **İsmimi gizle (görünen ad)** kutusunu işaretleyin *(soru `Anonim` olarak iletilir)*.
3. **Gönderin:** **Gönder** düğmesine basın. Katılımcı soruları **Onay Bekliyor** etiketiyle moderatör kuyruğuna düşer; onaylanana kadar yalnızca sizin ekranınızda ve moderatörlerde görünür.
4. **Oylayın ve Takip Edin:**
   - Diğer katılımcıların onaylanmış sorularına sol taraftaki **`▲`** düğmesiyle oy verebilir veya tekrar basarak oyunuzu geri alabilirsiniz *(kendi sorunuza oy verilemez)*.
   - Soruları **En Çok Oy** veya **En Yeni** olarak sıralayın. Moderatörlerin öne çıkardığı sorular **`📌 Sabitlendi`**, yanıtlananlar **`✓ Yanıtlandı`** rozeti taşır.
5. **Anlık Çeviri (`🌐 Çevir`):** Farklı bir dilde yazılmış soruyu kendi dilinizde okumak için sorunun altındaki **`Çevir`** düğmesine dokunun. Soru metni Google Çeviri'de kaynak dili otomatik algılanarak seçili uygulama dilinize çevrilir.

---

### 4.5. Kartım: Dijital Kartvizit, Yemek QR ve Profil

**Kartım** sekmesi giriş yapmış katılımcıların tüm kişisel kart ve profil araçlarını barındırır. Üstte **Yaka Kartım** ve **Görevli Tarayıcı** geçişi bulunur *(Görevli Tarayıcı yalnızca yetkili organizatör hesaplarına açıktır)*.

**Yaka Kartım** altında 3 alt sekme yer alır:

#### 1. `💼 Kartvizit` — Dijital Kartvizit (vCard QR)

Konferansta tanıştığınız kişilerle kağıt kartvizit taşımadan iletişim bilgilerinizi güvenle paylaşın:

- **Gizlilik Öncelikli (Varsayılan Boş):** İlk açılışta hiçbir kişisel alan dolu değildir. Yalnızca paylaşmak istediğiniz alanları doldurun (*Kurum / Şirket*, *Departman / Birim*, *Unvan / Görev*, *Telefon*, *E-posta adresi*, *LinkedIn / GitHub / Web*); boş bıraktığınız alanlar QR koduna ve `.vcf` dosyasına **eklenmez**. QR altındaki yeşil **`QR/VCF içeriği`** rozeti hangi alanların kartta yer aldığını anlık gösterir.
- **51 Ülke Kodlu Otomatik Numara Biçimlendirme & Temiz E.164 Kayıt:**
  - Ülke kodu menüsünden 51 ülke arasından seçim yapın *(varsayılan `🇹🇷 +90 (TR)`)*. Tam uluslararası bir numara yapıştırdığınızda *(ör. `+49...` veya `0049...`)* eşleşen ülke kodu otomatik seçilir.
  - Numarayı yazdıkça arayüz seçilen ülkenin yerel şablonuna göre otomatik biçimlendirir *(ör. Türkiye için `(542) 567-89-06`)*; baştaki `0` rakamı otomatik temizlenir.
  - QR koda, `.vcf` dosyasına ve bulut kaydına her zaman uluslararası standart **temiz E.164** biçiminde *(ör. `+905425678906`)* yazılır; alt satırda `QR & .vcf kaydı: +90...` önizlemesi görünür.
- **Kaydetme ve KVKK Onayı:** Bilgilerinizin bulutta hesabınızla saklanması için KVKK açık rıza kutusunu işaretleyip **Kartviziti Kaydet** düğmesine basın. İstediğiniz zaman **KVKK & Veri Silme** düğmesiyle gizlilik ayarlarınıza ulaşabilirsiniz.
- **Çift Dilli `/card` Doğrudan Rehbere Ekleme Sayfası:**
  - Kartvizit QR kodunuz, veriyi sunucuda saklamadan doğrudan bağlantıda *(HTTPS üzerinden)* taşıyan durumsuz *(stateless)* `https://kohacon27.cloud.run/card?d=...` adresini üretir.
  - Karşı taraf telefon kamerasıyla QR kodunuzu okuttuğunda çift dilli (TR/EN) kartvizit sayfası açılır ve kırmızı **`＋ Rehbere Yeni Kişi Olarak Ekle`** düğmesiyle sizi tek dokunuşla telefon rehberine kaydedebilir *(iPhone/iPad cihazlarda kişi ekleme penceresi otomatik tetiklenir)*. Aynı ekranda tek dokunuşla **Ara**, **WhatsApp**, **E-posta** ve **Web** bağlantıları da bulunur.
- **Tam Ekran QR:** Kartvizit QR koduna dokunduğunuzda saf beyaz zemin üzerinde kenardan kenara tam ekran açılır ve tarama bitene kadar ekranın kararmaması için **Wake Lock** etkinleştirilir *(tarayıcı kısıtı nedeniyle en hızlı okuma için cihaz ekran parlaklığını artırmanız önerilir)*.
- **WhatsApp'ta Paylaş & `.vcf` İndir:**
  - **WhatsApp'ta Paylaş:** Mobil cihazlarda yerel paylaşım menüsünü açarak yüksek çözünürlüklü QR PNG görselini ve özet iletişim metnini doğrudan WhatsApp'a gönderir; masaüstünde QR PNG görselini indirip WhatsApp Web'i hazır metinle açar.
  - **`.vcf`:** Standart RFC 2426 vCard 3.0 kişi dosyasını (`KC27-IST-....vcf`) indirir.

#### 2. `🍽️ Yemek QR` — Günlük Öğle Yemeği QR Kartı

- Konferans öğle yemeği dağıtımında görevlilere okutacağınız dijital yemek kartınızdır.
- Üstte **`Bugünkü Öğle Yemeği: X / Y (Hazır / Kullanıldı)`** durumu gösterilir. Varsayılan hak **İstanbul saatine göre günde 1 kez**dir *(yönetici panelinden 1–10 arası ayarlanabilir)*.
- **Kişisel Veri İçermez:** Yemek QR kodu yalnızca etkinlik tanımlayıcısını ve rastgele kayıt kodunuzu (`KC27-IST-...`) içerir; ad, e-posta veya telefon barındırmaz.
- QR koduna dokunarak **tam ekran** (Wake Lock destekli) açabilir, altta son check-in saatlerinizi görebilirsiniz.

#### 3. `👤 Profil & Sertifika` — Yaka Kartı Bilgilerini Düzenle

- Kartınızda ve katılım sertifikanızda görünecek **Ad Soyad**, **Kurum**, **Kategori** (`Katılımcı`, `Konuşmacı`, `Geliştirici` — *`Organizatör` rolü yalnızca yetkili organizatörlerde görünür*) ve **Ülke** bilgilerinizi güncelleyip **Kaydet & QR Güncelle** düğmesine tıklayın.
- Alt kısımdaki **Katılım Sertifikası (PDF)** düğmesiyle sertifika önizleme penceresini doğrudan açabilirsiniz.

---

### 4.6. Katılım Sertifikası ve Sosyal Medya Paylaşımı

Ana menüdeki **Sertifika** sekmesinden kişiselleştirilmiş, çift dilli (TR/EN) katılım sertifikanıza ulaşabilirsiniz.

- **Durum Göstergesi:**
  - Etkinlikte Yemek/Giriş QR kodunuz okutulduysa **`Giriş Onaylandı • Resmi Sertifika Hazır`** rozeti görünür.
  - Henüz okutulmadıysa **`Önizleme Modu — Yemek QR okutulduğunda resmi onaylanır`** bilgisi yer alır.
- **Bilgi Düzeltme:** Sertifikadaki ad veya kurum bilginizi değiştirmek için **Ad / Kurum Bilgisini Düzenle** düğmesine dokunarak `Kartım → Profil & Sertifika` ekranına geçebilirsiniz.
- **Sertifika Önizleme ve İndirme (`Önizle, PDF / PNG İndir & Paylaş`):**
  - **`Doğrula`:** Sertifikanızın çevrimiçi doğrulama sayfasını (`/verify?code=...`) yeni sekmede açar.
  - **`PNG İndir`:** **2970×2100 px** yüksek çözünürlüklü Yatay A4 sertifika görselini (`kohacon27-sertifika-KC27-IST-....png`) cihazınıza indirir.
  - **`Yatay A4 PDF`:** Tarayıcı yazdırma ekranını tam sayfa **Yatay A4 (`297×210 mm`)** formatında açar; hedef olarak *"PDF olarak kaydet"* seçeneğini kullanın *(en iyi görünüm için yazdırma ayarlarında "Arka plan grafikleri"nin açık olduğundan emin olun)*.

#### LinkedIn Profiline Ekleme ve Sosyal Medya Paylaşımı

Sertifika penceresinin altındaki **LinkedIn Profiline Ekle & Sosyal Medyada Paylaş** panelinde şu araçlar bulunur:

1. **`LinkedIn Profiline Ekle` (2 Saniyelik Rehber):**
   - Düğmeye bastığınızda hazır paylaşım metni panoya kopyalanır ve **LinkedIn'e Yönlendiriliyorsunuz** rehber penceresi açılır; **2 saniye** geri sayımın ardından LinkedIn *"Lisanslar ve Sertifikalar"* ekleme ekranı yeni sekmede otomatik açılır *(tarayıcınız otomatik sekmeyi engellerse veya beklemeden geçmek isterseniz **Şimdi LinkedIn'e Git** düğmesine dokunabilirsiniz)*.
   - **Otomatik Aktarılan Alanlar:** Sertifika adı, veren kurum (`KohaCon27 İstanbul`), tarih (`Ağustos 2027`), doğrulama kodu (`KC27-IST-...`) ve doğrulama bağlantısı.
   - **Elle Eklenecek Alanlar (Yetenekler & Medya):** LinkedIn güvenlik politikası gereği *Medya* ve *Yetenekler* alanlarını URL üzerinden otomatik doldurmaz. Bu alanları kolayca tamamlamak için paneldeki yardımcı düğmeleri kullanabilirsiniz:
     - **LinkedIn Yetenekler (Skills):** `Koha ILS`, `Açık Kaynak Yazılım`, `Kütüphane Otomasyonu`, `Kütüphanecilik`, `Bilgi ve Belge Yönetimi`, `Kataloglama ve Üstveri` etiketlerine tek tek dokunarak veya **Tümünü Kopyala** ile kopyalayın.
     - **LinkedIn Medya & Resmi Site:** **Medya Görseli İndir (PNG)** *(doğrudan `2970×2100` Yatay A4 sertifika PNG dosyasını indirir)*, **Doğrulama Linki**, **Başlık & Açıklama** ve `kohacon27.ktb.gov.tr` kısayollarını kullanın.
2. **`LinkedIn'de Paylaş`:** Düzenlenebilir paylaşım metnini panoya kopyalar ve sertifika doğrulama linkiyle LinkedIn gönderi paylaşım penceresini açar.
3. **`Instagram Gönderi (1:1)` ve `Instagram Hikâye (9:16)`:**
   - Adınız, kurumunuz, rolünüz ve doğrulama QR kodunuzla özel tasarlanmış **`1080×1080 px` (Gönderi)** veya **`1080×1920 px` (Hikâye)** PNG görselini anında üretir ve paylaşım metnini (hashtag'ler + doğrulama bağlantısı dahil) otomatik olarak panoya kopyalar.
   - Mobil cihazlarda yerel paylaşım menüsü açılır; masaüstünde görsel otomatik indirilir.
4. **Paylaşım Metni Alanı:** Metin kutusundaki hazır metni paylaşım öncesinde dilediğiniz gibi düzenleyebilir veya **Metni Kopyala** ile panoya alabilirsiniz.

---

### 4.7. Salon TV Ekranı

Salon girişlerindeki televizyon ve bilgilendirme ekranları için tasarlanmış **Kiosk Modu**, **oturum açma gerektirmeden** doğrudan çalışır:

- **Adres:** <https://kohacon27.cloud.run/kiosk> *(alternatif: `/?kiosk=1`)*
- **Otomatik Salon Döngüsüyle Başlatma:** `https://kohacon27.cloud.run/kiosk?cycle=1` adresini açtığınızda ekran her **15 saniyede bir** tüm salonlar arasında üst ilerleme çubuğuyla otomatik geçiş yapar.

**Ekran Bileşenleri:**

- **Üst Çubuk:** Çift dilli (TR/EN) mekan ve tarih başlığı, **İstanbul canlı hava durumu** *(ekranda sıcaklık ve hava durumu açıklaması, fare ipucunda nem ve rüzgar bilgisi — 10 dakikada bir güncellenir)*, **salon seçici**, **`Oto Döngü`** düğmesi, **`Gece` / `Gündüz`** tema anahtarı *(varsayılan karanlık mod, cihazda hatırlanır)*, **canlı İstanbul saati ve tarihi**, çıkış (`✕`).
- **Sol Kart (Büyük QR):** **Resmi Uygulama Kurulum QR Kodu** (`kohacon27.cloud.run`) ve uygulamanın 4 temel özelliğinin TR/EN özeti.
- **Orta Alan:** **Şu An Canlı / Öne Çıkan Oturum** (TR ve EN başlık, açıklama, salon, saat ve konuşmacılar) ile altında **Sıradaki Oturum** (*Up Next*) kartı.
- **Sağ Kart (Soru-Cevap QR):** **Canlı Soru-Cevap QR Kodu** — katılımcılar kamerayla okuttuğunda doğrudan o an gösterilen oturumun Soru-Cevap ekranı açılır.

---

### 4.8. Çevrimiçi Sertifika Doğrulama

İşverenler, kurumlar veya üçüncü kişiler sertifikanın geçerliliğini **giriş yapmadan** doğrulayabilir:

- **Adres:** <https://kohacon27.cloud.run/verify> *(veya sertifika üzerindeki QR kodun açtığı `/verify?code=KC27-IST-...` adresi)*
- Ayrıca uygulama alt bilgisindeki **Sertifika Doğrula** veya **Sertifika** sekmesindeki **Sertifika Doğrula** düğmesinden de ulaşılabilir.
- `KC27-IST-...` biçimindeki doğrulama kodunu girip **Doğrula / Verify** düğmesine basıldığında çift dilli sonuç kartı açılır:
  - Katılımcı adı, katılım türü, kurum & ülke, etkinlik tarihleri ve yeri,
  - Katılım durumu: **`Giriş Onaylandı / Verified`** veya **`Kayıtlı / Registered`**.
- **KVKK Koruması:** Doğrulama sayfasında e-posta adresi veya telefon numarası gibi hiçbir iletişim bilgisi görüntülenmez.

---

## 5. Gizlilik ve KVKK

Uygulama, **6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK)** ilkelerine uygun olarak **gizlilik öncelikli (Privacy by Design)** yaklaşımla geliştirilmiştir *(Politika Sürümü: `2027-v1`)*.

### Temel İlkeler

- **Varsayılan Kişisel Veri Yoktur:** Uygulamada varsayılan olarak hiçbir iletişim bilgisi (telefon, e-posta, departman, web sitesi) doldurulmuş veya paylaşıma açık değildir.
- **Asgari Veri ve Güvenli QR:** Misafir girişinde e-posta alınmaz; Yemek QR kodunda kişisel veri yer almaz; `/card` dijital kartvizit sayfası durumsuzdur ve ayrıca sunucu kaydı oluşturmaz.
- **Veri Saklama Altyapısı:** Bulutta saklanan hesap, yaka kartı, isteğe bağlı kartvizit, bildirim aboneliği, değerlendirme ve fotoğraf duvarı verileri şifreli **HTTPS/TLS** ve **Firebase ID belirteci** korumasıyla **Google Cloud `europe-west2` (Londra, Birleşik Krallık)** bölgesinde barındırılır. Tema, dil ve 10 dakikalık yerel hatırlatma kayıtları yalnızca kendi cihazınızda (`localStorage`) tutulur.

### KVKK Penceresine Erişim ve İşlemler

Sayfa alt bilgisindeki **KVKK Aydınlatma & Açık Rıza** bağlantısına veya `Kartım → Kartvizit` ekranındaki **KVKK & Veri Silme** düğmesine dokunarak iki sekmeli gizlilik penceresini açabilirsiniz:

1. **`Aydınlatma Metni (Md. 10)`:** Veri sorumlusu, hangi verilerin nerede saklandığını gösteren veri envanteri tablosu, yurt dışına aktarım bilgisi (Md. 9), saklama süreleri ve **KVKK Md. 11** haklarınız yer alır.
2. **`Açık Rıza Formu`:** Varsayılan olarak işaretsiz 3 bağımsız onay kutusunu dilediğiniz gibi açıp kapatabilirsiniz:
   - *Yurt Dışı Bulut Altyapısında Saklama (KVKK Md. 9)*
   - *Dijital Kartvizit (vCard QR) Verilerinin İşlenmesi*
   - *Fotoğraf Duvarı Paylaşımlarının Yayınlanması*
   - Değişiklikleri **Açık Rıza Tercihlerimi Kaydet** ile kaydedin.

### Tek Tıkla Verilerinizi Silme (KVKK Md. 11)

1. Oturumunuz açıkken **KVKK Aydınlatma & Açık Rıza** penceresinde **Aydınlatma Metni (Md. 10)** sekmesinin en altına inin.
2. **Kişisel Verilerimi Sil** düğmesine basın ve onay adımında **Evet, Kalıcı Olarak Sil** seçeneğini tıklayın.
3. Dijital kartvizitiniz, açık rıza kaydınız, anlık bildirim abonelikleriniz, oturum değerlendirmeleriniz, fotoğraf duvarı paylaşımlarınız ve **fotoğraf duvarı oylarınız** sunucudan kalıcı olarak silinir; cihazınızdaki kartvizit ve bildirim durumu anında sıfırlanır.

---

## 6. Yönetici Paneli Kılavuzu

Yetkili ve e-postası doğrulanmış bir organizatör hesabıyla giriş yapıldığında iki kontrol alanı aktif olur:

- **Üst Çubukta `Yönetim` Düğmesi** *(onay bekleyen soru sayacı rozetiyle)*
- **Ana Ekranda `Yönetici Hızlı İşlemler` Çubuğu:** `Bildirim Gönder` • `Oturum Ekle` • `Salon TV` • `Yönetim Paneli`

Ayrıca doğrudan **Program** akışı üzerindeki oturum kartlarında **`Canlı Yap / Canlıyı Kapat`**, **`Düzenle`** ve **`Sil`**; **Duyurular** penceresinde **`Tekrar Gönder`** ve **`Yönetici: Yeni Duyuru Yayınla`**; masaüstü sağ **`Son Duyurular`** panelinde ise **`Tekrar Gönder`** ve **`Bildirim Gönder`** kısayolları kullanılabilir.

### Yönetim Paneli Sekmeleri

| Sekme | Temel İşlevler |
| --- | --- |
| **Genel Bakış** | Kayıtlı katılımcı dağılımı (Speaker / Dev / Org), giriş oranı ve Hackfest kit sayısı, toplam/canlı oturum ve favori sayısı, onay bekleyen soru ve push abone sayısı, **En Çok İlgi Gören Oturumlar**, **İstatistik Yenile** ve 4 adet **Excel uyumlu UTF-8 CSV dışa aktarma** (`kohacon27-katilimcilar.csv`, `kohacon27-checkins.csv`, `kohacon27-sorular.csv`, `kohacon27-degerlendirmeler.csv`). |
| **Program** | Günlere göre filtreleme; **Yeni Oturum** ekleme/düzenleme/silme (gün, saat, salon, TR/EN başlık & açıklama, en fazla 10 konuşmacı, **Sunum / Slayt Linki**, **Video Kayıt Linki**, CANLI durumu); **Canlı / Durdur** anahtarı; **CSV İçe Aktar** *(tek seferde en fazla 100 oturum)*. |
| **Konuşmacılar** | Konuşmacı arama; **Yeni Konuşmacı** ekleme/düzenleme/silme (ad, baş harf, kart rengi, kurum, ülke, bayrak emojisi, TR/EN unvan & biyografi, en fazla 12 etiket). Silinen konuşmacı bağlı olduğu oturumlardan otomatik kaldırılır. |
| **Katılımcılar** | İsim, kurum, ülke veya `KC27-IST-...` arama; kategori (`Attendee/Speaker/Developer/Organizer`) ve durum (`Giriş Yapan`, `Giriş Yapmayan`, `Kit Alan`) filtreleme. Her katılımcının **İlk giriş**, **Son giriş** tarihleri ve **giriş yöntemi** (`Google`, `E-posta`, `Misafir`) görüntülenir. **Kamera Tarayıcı**, **Misafir Kartı Aç**, **CSV İçe Aktar** *(en fazla 250 kayıt)*, **Dışa Aktar (CSV)** *(giriş tarihleri ve yöntem dahil)*, tek tıkla **Giriş Yap**, **Kit Ver**, düzenleme ve silme işlemleri. |
| **Soru-Cevap** | `Bekleyen`, `Yayında`, `Sabitlenen`, `Yanıtlanan` ve `Tümü` durum filtreleri + oturum filtresi; **Tüm Bekleyenleri Onayla**; tekil **Onayla / Gizle**, **Sabitle / Kaldır**, **Yanıtlandı / Geri Al** ve silme. *(Ayrıca canlı `Soru-Cevap` sekmesinde **Moderatör** anahtarıyla anında moderasyon yapılabilir.)* |
| **Duyurular** | 4 hazır şablon (**+ 10 dk Uyarısı**, **+ Kahve Molası**, **+ Öğle Yemeği**, **+ Hackfest**); TR/EN başlık & metin; **Hedef Ekran** yönlendirmesi *(Duyurular, Program + belirli oturum, Konuşmacılar, Soru-Cevap, Harita & Rehber, QR & Yaka Kartı, Sertifika)*; geçmiş duyuruları tek tıkla **Tekrar Gönder** *(mükerrer kayıt açmadan mevcut duyuruyu yenileyip tüm aktif abonelere ve cihazlara tekrar iletir)*, düzenleme ve silme. |
| **Mekan & Kroki** | Rami Kütüphanesi'ndeki 8 alanın TR/EN başlık, kapasite/kanat rozeti, açıklama, ana kapıdan yön tarifi, Wi-Fi bilgisi ve sıradaki oturum bağlantısını güncelleme. |
| **Sponsorlar & Galeri** | • **Öğle Yemeği QR Check-In Limiti:** Günlük kişi başı yemek hakkını `1–10` arasında belirleme *(varsayılan: `1`, İstanbul saati)*.<br>• **Sponsor Yönetimi:** Ev Sahibi, Altın, Gümüş ve Topluluk sponsor ekleme/düzenleme/silme.<br>• **Fotoğraf Duvarı Ayarları:** Kişi başı maks. oy limiti (`1–50`, varsayılan `6`) ve isteğe bağlı **Google Drive Paylaşım Klasörü Linki**.<br>• **Fotoğraf Moderasyonu & Sıralama:** Oy sırasına göre listeleme, **Onayla**, yüksek kalite **İndir** ve **Sil**. |

### Yemek QR Check-In ve Görevli Tarayıcı Kullanımı

Görevliler yemek check-in veya Hackfest kit teslimini iki yerden yapabilir:

1. **`Kartım → Görevli Tarayıcı`** sekmesinden: **Kamerayı Başlat** ile QR tarayabilir veya alt alana `KC27-IST-...` kayıt kodunu elle yazıp **Giriş Kaydet** *(günlük öğle yemeği check-in limitini kontrol eder)* ya da **Kit / Öğle Yemeği Kaydet** *(Hackfest kit kaydı)* düğmesine basabilirsiniz.
2. **`Yönetim Paneli → Katılımcılar`** sekmesinden: **Kamera Tarayıcı** açabilir veya katılımcıyı listeden bulup **Giriş Yap** / **Kit Ver** düğmelerini kullanabilirsiniz.

> **Günlük Limit Kontrolü:** Aynı katılımcı için o günün öğle yemeği hakkı dolduğunda sistem otomatik olarak *"Günlük yemek hakkı doldu! (X/Y)"* uyarısı verir ve mükerrer kaydı engeller.

---

## 7. Sık Sorulan Sorular ve Sorun Giderme

| Soru / Sorun | Çözüm |
| --- | --- |
| **Anlık bildirimler cihazıma gelmiyor.** | 1) Üstte kırmızı uyarı çubuğu varsa **Bildirimleri Aç**'a dokunun.<br>2) Tarayıcı adres çubuğundaki kilit/ayar simgesinden **Bildirimler → İzin ver** seçip sayfayı yenileyin.<br>3) `🔔` penceresindeki **Test Et** düğmesiyle bildirimleri doğrulayın.<br>4) Android/iOS pil tasarrufu veya *"Rahatsız Etme"* modunun kapalı olduğundan emin olun. |
| **iPhone / iPad'de bildirimler açılmıyor veya desteklenmiyor uyarısı alıyorum.** | iOS yalnızca Ana Ekrana eklenmiş PWA uygulamalarına bildirim izni verir. Uygulamayı **Safari** ile açın, **Paylaş (`□↑`) → Ana Ekrana Ekle** adımlarını izleyin ve ardından ana ekran simgesinden açarak bildirim izni verin. |
| **Google ile giriş penceresi açılmıyor (WhatsApp / Instagram / LinkedIn içinden açtım).** | Sosyal medya uygulama içi tarayıcıları Google açılır pencerelerini engelleyebilir. Ekranda beliren **Giriş için Tarayıcıda Aç** düğmesini kullanın, bağlantıyı Chrome/Safari'de açın veya **Diğer E-posta / Misafir Girişi** seçeneklerinden biriyle devam edin. |
| **Gmail hesabım yok, yine de kullanabilir miyim?** | Evet. **Diğer E-posta / Misafir Girişi** üzerinden herhangi bir kurumsal/kişisel e-posta ile **Hesap Oluştur**abilir veya hiç e-posta vermeden **Misafir Girişi** yapabilirsiniz. |
| **Ana ekranda eski yeşil `K2` logosu görünüyor veya güncelleme gelmedi.** | Eski simgeyi ana ekrandan kaldırıp tarayıcıda <https://kohacon27.cloud.run> sayfasını yenileyerek uygulamayı tekrar Ana Ekrana ekleyin. |
| **İnternet bağlantım koptu, programa bakabilir miyim?** | Evet. Uygulamayı daha önce açtıysanız önbelleğe alınan program çevrimdışı modda görüntülenir. İnternet geri geldiğinde veriler otomatik güncellenir. |
| **Yemek QR veya Kartvizit QR okutulurken kamera zorlanıyor.** | QR kodun üzerine dokunarak **tam ekran** moduna geçin (ekran saf beyaz olur ve kapanmaz). Tarayıcı kısıtı nedeniyle telefonunuzun ekran parlaklığını cihaz ayarından en yükseğe alın. Yemek noktasında QR okutulamazsa görevliye kartın üstündeki `KC27-IST-...` kodunu söyleyebilirsiniz. |
| **Yemek QR okutulduğunda "Günlük yemek hakkı doldu" uyarısı alıyorum.** | Her katılımcının İstanbul saatine göre günlük yemek hakkı varsayılan **1** adettir. Bir hata olduğunu düşünüyorsanız Kayıt & Danışma Masası ile görüşün. |
| **Kartvizit QR kodumu okutan kişi rehberine nasıl ekliyor?** | Telefon kamerası QR kodu okuttuğunda çift dilli `/card` sayfası açılır. Kırmızı **＋ Rehbere Yeni Kişi Olarak Ekle** düğmesine dokunulduğunda kişi bilgileri doğrudan rehbere kaydedilir *(iOS'ta kişi ekleme kartı otomatik açılır)*. Paylaşmak istemediğiniz alanları formda boş bırakmanız yeterlidir. |
| **Sertifikamda "Önizleme Modu" yazıyor, neden?** | Resmi onay durumu, konferansta Yemek/Giriş QR kodunuz görevliler tarafından okutulduktan sonra otomatik olarak **Giriş Onaylandı** durumuna geçer. Güncel durumunuzu doğrudan **Sertifika** sekmesinden veya `/verify` sayfasından kodunuzu sorgulayarak görebilirsiniz. |
| **LinkedIn'e sertifika eklerken Medya ve Yetenekler alanı boş geliyor.** | Bu durum LinkedIn'in kendi güvenlik kısıtıdır. Sertifika penceresine dönerek **LinkedIn Yetenekler (Skills)** etiketlerini ve **LinkedIn Medya & Resmi Site** bölümündeki **PNG** / **Doğrulama Linki** / **Başlık & Açıklama** düğmelerini tek tıkla kopyalayıp LinkedIn formuna yapıştırabilirsiniz. |
| **Fotoğraf yükledim ama Fotoğraf Duvarı'nda görünmüyor.** | Katılımcı fotoğrafları moderasyon sürecinden geçer; yönetici onayından hemen sonra galeride yayınlanır. Çok büyük bir görsel hata verirse daha küçük boyutlu bir fotoğraf seçin. |
| **Canlı Soru-Cevap'a soru gönderdim ama diğer katılımcılar görmüyor.** | Gönderilen sorular **Onay Bekliyor** durumunda moderatör kuyruğuna iletilir. Moderatör onayladığında tüm katılımcılara ve oylamaya açılır. |
| **Kişisel verilerimi nasıl silebilirim?** | Sayfa alt bilgisindeki **KVKK Aydınlatma & Açık Rıza** bağlantısına tıklayın, **Aydınlatma Metni (Md. 10)** sekmesinin altında **Kişisel Verilerimi Sil → Evet, Kalıcı Olarak Sil** adımlarını tamamlayın. |

---

*Yardım ve etkinlik desteği için Rami Kütüphanesi **Kayıt & Danışma Masası**'na (`08:30–18:00`) başvurabilir veya resmi konferans web sitesi <https://kohacon27.ktb.gov.tr/> adresini ziyaret edebilirsiniz.*
