import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Globe,
  Lock,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Lang } from '../types';

interface ConsentState {
  crossBorderStorage: boolean;
  vcardSharing: boolean;
  photoWall: boolean;
  version: string;
  updatedAt: number | null;
}

interface KvkkModalProps {
  lang: Lang;
  user: User | null;
  initialTab?: 'notice' | 'consent';
  onClose: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
  onDataDeleted?: () => void;
}

export const KvkkModal: React.FC<KvkkModalProps> = ({
  lang,
  user,
  initialTab = 'notice',
  onClose,
  onNotify,
  onDataDeleted,
}) => {
  const isTr = lang === 'tr';
  const [tab, setTab] = useState<'notice' | 'consent'>(initialTab);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [consent, setConsent] = useState<ConsentState>({
    crossBorderStorage: false,
    vcardSharing: false,
    photoWall: false,
    version: '2027-v1',
    updatedAt: null,
  });

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    user
      .getIdToken()
      .then((token) =>
        fetch('/api/privacy/consent', {
          headers: { Authorization: `Bearer ${token}` },
        })
      )
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { consent?: Partial<ConsentState> } | null) => {
        if (!active || !d?.consent) return;
        setConsent({
          crossBorderStorage: Boolean(d.consent.crossBorderStorage),
          vcardSharing: Boolean(d.consent.vcardSharing),
          photoWall: Boolean(d.consent.photoWall),
          version: String(d.consent.version || '2027-v1'),
          updatedAt:
            typeof d.consent.updatedAt === 'number' ? d.consent.updatedAt : null,
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleSaveConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/privacy/consent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          crossBorderStorage: consent.crossBorderStorage,
          vcardSharing: consent.vcardSharing,
          photoWall: consent.photoWall,
        }),
      });
      if (!res.ok) throw new Error('save_failed');
      const data = (await res.json()) as { consent?: Partial<ConsentState> };
      setConsent((prev) => ({
        ...prev,
        updatedAt: data.consent?.updatedAt ?? Date.now(),
      }));
      onNotify(
        isTr
          ? 'Açık rıza tercihleriniz kaydedildi.'
          : 'Your explicit consent preferences have been saved.',
        'success'
      );
    } catch {
      onNotify(
        isTr
          ? 'Açık rıza tercihleri kaydedilemedi.'
          : 'Could not save consent preferences.',
        'warning'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMyData = async () => {
    if (!user) return;
    setDeleting(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/privacy/delete-my-data', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('delete_failed');
      setConsent({
        crossBorderStorage: false,
        vcardSharing: false,
        photoWall: false,
        version: '2027-v1',
        updatedAt: null,
      });
      setConfirmDelete(false);
      onDataDeleted?.();
      onNotify(
        isTr
          ? 'Kartvizit, rıza, bildirim, değerlendirme ve fotoğraf duvarı verileriniz silindi.'
          : 'Your vCard, consent, push, rating, and photo wall data have been erased.',
        'success'
      );
    } catch {
      onNotify(
        isTr
          ? 'Veri silme işlemi şu an tamamlanamadı.'
          : 'Could not complete data erasure right now.',
        'warning'
      );
    } finally {
      setDeleting(false);
    }
  };

  const inventoryRows = isTr
    ? [
        {
          data: 'Kimlik Doğrulama (Giriş)',
          content: 'Google / e-posta girişinde e-posta ve görünen ad. Misafir girişinde e-posta alınmaz.',
          location: 'Google Cloud Firebase Auth (europe-west2 — Londra)',
        },
        {
          data: 'Yaka Kartı Bilgileri',
          content: 'Ad, kurum, ülke, kategori ve rastgele KC27-IST-... kodu. Giriş QR kodunda kişisel veri yoktur.',
          location: 'Google Cloud Firestore (europe-west2 — Londra)',
        },
        {
          data: 'Dijital Kartvizit (vCard)',
          content: 'Varsayılan olarak boş ve kapalıdır. Yalnızca siz girip açık rıza verirseniz saklanır.',
          location: 'Google Cloud Firestore (_vcard_profiles, europe-west2)',
        },
        {
          data: 'Anlık Bildirim Aboneliği',
          content: 'Tarayıcı push belirteci (token) ve dil tercihi (yalnızca izin verirseniz).',
          location: 'Google Cloud Firestore (_push_subscriptions, europe-west2)',
        },
        {
          data: 'Oturum Puanı / Soru / Fotoğraf',
          content: 'İsteğe bağlıdır. Onaylı fotoğraflar etkinlik galerisinde herkese gösterilir.',
          location: 'Google Cloud Firestore (europe-west2 — Londra)',
        },
        {
          data: 'Arayüz Tercihleri',
          content: 'Tema (Gece/Gündüz), dil (TR/EN/FR/DE/MI), favori oturum hatırlatmaları.',
          location: 'Yalnızca sizin cihazınız (tarayıcı localStorage)',
        },
      ]
    : [
        {
          data: 'Authentication (Sign-In)',
          content: 'Email and display name for Google/email login. No email collected for Guest login.',
          location: 'Google Cloud Firebase Auth (europe-west2 — London)',
        },
        {
          data: 'Badge Information',
          content: 'Name, organization, country, role, and random KC27-IST-... ID. Check-in QR contains no PII.',
          location: 'Google Cloud Firestore (europe-west2 — London)',
        },
        {
          data: 'Digital Business Card (vCard)',
          content: 'Empty and hidden by default. Stored only if you enter data and grant explicit consent.',
          location: 'Google Cloud Firestore (_vcard_profiles, europe-west2)',
        },
        {
          data: 'Push Notification Subscription',
          content: 'Browser push token and language preference (only if you enable notifications).',
          location: 'Google Cloud Firestore (_push_subscriptions, europe-west2)',
        },
        {
          data: 'Session Ratings / Q&A / Photos',
          content: 'Optional. Approved photos are displayed in the public event gallery.',
          location: 'Google Cloud Firestore (europe-west2 — London)',
        },
        {
          data: 'Interface Preferences',
          content: 'Theme (Dark/Light), language (TR/EN/FR/DE/MI), favorite session reminders.',
          location: 'Your device only (browser localStorage)',
        },
      ];

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[90] bg-slate-950/60 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 pt-12 sm:p-4"
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200 dark:border-slate-700 shadow-2xl w-full max-w-2xl max-h-[84dvh] flex flex-col overflow-hidden">
        {/* Sticky header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 border-b border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-koha-50 dark:bg-koha-950/50 text-koha-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {isTr
                  ? 'KVKK Aydınlatma Metni & Açık Rıza'
                  : 'KVKK Privacy Notice & Explicit Consent'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isTr
                  ? '6698 Sayılı Kişisel Verilerin Korunması Kanunu • Sürüm 2027-v1'
                  : 'Law No. 6698 on Personal Data Protection • Version 2027-v1'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0 transition"
            aria-label={isTr ? 'Kapat' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="shrink-0 flex gap-1.5 px-5 py-2.5 border-b border-stone-100 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={() => setTab('notice')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'notice'
                ? 'bg-koha-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-stone-200/60 dark:hover:bg-slate-800'
            }`}
          >
            {isTr ? 'Aydınlatma Metni (Md. 10)' : 'Privacy Notice (Art. 10)'}
          </button>
          <button
            type="button"
            onClick={() => setTab('consent')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'consent'
                ? 'bg-koha-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-stone-200/60 dark:hover:bg-slate-800'
            }`}
          >
            {isTr ? 'Açık Rıza Formu' : 'Explicit Consent Form'}
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          {tab === 'notice' ? (
            <>
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200 flex items-start gap-2.5">
                <Lock className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <p>
                  {isTr
                    ? 'Gizlilik Öncelikli Tasarım: Uygulamada varsayılan olarak hiçbir kişisel veri doldurulmuş veya paylaşıma açık değildir. İletişim bilgileriniz yalnızca siz girip açık rıza verirseniz işlenir ve giriş yaka kartı QR kodunuz kişisel veri içermez.'
                    : 'Privacy by Design: No personal data is pre-filled or shared by default. Contact details are processed only if you enter them and provide explicit consent, and your check-in badge QR contains no PII.'}
                </p>
              </div>

              <section className="space-y-1.5">
                <h4 className="font-extrabold text-slate-900 dark:text-slate-100">
                  {isTr ? '1. Veri Sorumlusu' : '1. Data Controller'}
                </h4>
                <p>
                  {isTr
                    ? '6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) uyarınca kişisel verileriniz, KohaCon27 İstanbul Organizasyon Komitesi tarafından etkinlik operasyonlarını yürütmek amacıyla işlenmektedir.'
                    : 'Under Turkish Law No. 6698 (“KVKK”), your personal data is processed by the KohaCon27 Istanbul Organizing Committee solely for operating the conference.'}
                </p>
              </section>

              <section className="space-y-2">
                <h4 className="font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-koha-600" />
                  {isTr
                    ? '2. Hangi Veriler Nerede Saklanır?'
                    : '2. What Data Is Stored & Where?'}
                </h4>
                <div className="overflow-x-auto rounded-2xl border border-stone-200 dark:border-slate-700">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead className="bg-stone-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100">
                      <tr>
                        <th className="px-3 py-2 font-bold border-b border-stone-200 dark:border-slate-700">
                          {isTr ? 'Veri Kategorisi' : 'Category'}
                        </th>
                        <th className="px-3 py-2 font-bold border-b border-stone-200 dark:border-slate-700">
                          {isTr ? 'Kapsam' : 'Scope'}
                        </th>
                        <th className="px-3 py-2 font-bold border-b border-stone-200 dark:border-slate-700">
                          {isTr ? 'Saklama Yeri' : 'Storage Location'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                      {inventoryRows.map((row) => (
                        <tr key={row.data}>
                          <td className="px-3 py-2 font-bold text-slate-900 dark:text-slate-100 align-top">
                            {row.data}
                          </td>
                          <td className="px-3 py-2 align-top">{row.content}</td>
                          <td className="px-3 py-2 align-top text-slate-600 dark:text-slate-400">
                            {row.location}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-1.5">
                <h4 className="font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-koha-600" />
                  {isTr
                    ? '3. Yurt Dışına Aktarım (KVKK Md. 9)'
                    : '3. Cross-Border Data Transfer (Art. 9)'}
                </h4>
                <p>
                  {isTr
                    ? 'Sunucu, kimlik doğrulama ve veritabanı altyapısı Google Cloud europe-west2 (Londra, Birleşik Krallık) bölgesinde barındırılmaktadır. Bulutta saklanan verileriniz bu nedenle yurt dışında işlenmektedir; aktarım yalnızca şifreli HTTPS/TLS kanalıyla ve Açık Rıza Formu’ndaki tercihiniz doğrultusunda gerçekleştirilir.'
                    : 'Application hosting, authentication, and database infrastructure are located in Google Cloud europe-west2 (London, United Kingdom). Cloud-stored data is therefore transferred abroad over encrypted HTTPS/TLS in accordance with your explicit consent.'}
                </p>
              </section>

              <section className="space-y-1.5">
                <h4 className="font-extrabold text-slate-900 dark:text-slate-100">
                  {isTr
                    ? '4. İşleme Amaçları, Güvenlik ve Saklama Süresi'
                    : '4. Purposes, Security & Retention'}
                </h4>
                <p>
                  {isTr
                    ? 'Veriler; etkinlik giriş/çıkış yönetimi, isteğe bağlı anlık duyurular, oturum değerlendirmeleri, fotoğraf duvarı moderasyonu ve kullanıcının kendi isteğiyle oluşturduğu dijital kartvizit QR paylaşımı için işlenir. Tüm API istekleri Firebase ID belirteciyle doğrulanır. Etkinlik verileri etkinlik bitiminden sonra silinir veya anonimleştirilir.'
                    : 'Data is processed for event check-in, optional push alerts, session ratings, moderated photo wall, and opt-in digital business card QR sharing. All API requests are verified via Firebase ID tokens. Event data is erased or anonymized after the conference.'}
                </p>
              </section>

              <section className="space-y-2">
                <h4 className="font-extrabold text-slate-900 dark:text-slate-100">
                  {isTr ? '5. KVKK Md. 11 Kapsamındaki Haklarınız' : '5. Your Rights (KVKK Art. 11)'}
                </h4>
                <p>
                  {isTr
                    ? 'Verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini isteme, açık rızanızı geri alma ve kişisel verilerinizin silinmesini talep etme hakkına sahipsiniz. Aşağıdaki düğmeyle isteğe bağlı bulut verilerinizi anında silebilirsiniz.'
                    : 'You have the right to learn whether your data is processed, request correction, withdraw consent, and request erasure. You can erase your optional cloud data immediately below.'}
                </p>

                {user ? (
                  <div className="p-3.5 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 space-y-2.5">
                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {isTr ? 'Kişisel Verilerimi Sil' : 'Erase My Personal Data'}
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-[11px] font-bold text-red-800 dark:text-red-300">
                          {isTr
                            ? 'Kartvizitiniz, açık rıza kaydınız, bildirim abonelikleriniz, oturum değerlendirmeleriniz ve fotoğraf duvarı paylaşımlarınız kalıcı olarak silinecek. Onaylıyor musunuz?'
                            : 'Your vCard, consent record, push subscriptions, session ratings, and photo wall posts will be permanently erased. Continue?'}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() => void handleDeleteMyData()}
                            className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold"
                          >
                            {deleting
                              ? isTr
                                ? 'Siliniyor...'
                                : 'Erasing...'
                              : isTr
                              ? 'Evet, Kalıcı Olarak Sil'
                              : 'Yes, Erase Permanently'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold"
                          >
                            {isTr ? 'Vazgeç' : 'Cancel'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 italic">
                    {isTr
                      ? 'Şu anda oturum açık olmadığı için sunucuda size ait kişisel veri saklanmamaktadır.'
                      : 'You are not signed in, so no personal data is stored for you on the server.'}
                  </p>
                )}
              </section>
            </>
          ) : (
            <form onSubmit={(e) => void handleSaveConsent(e)} className="space-y-3">
              <p className="text-slate-600 dark:text-slate-400">
                {isTr
                  ? 'Aşağıdaki onay kutuları varsayılan olarak işaretsizdir. Her bir başlık için özgür iradenizle ayrı ayrı açık rıza verebilir veya verdiğiniz rızayı dilediğiniz zaman geri alabilirsiniz.'
                  : 'All checkboxes below are unchecked by default. You may grant or withdraw explicit consent for each purpose independently at any time.'}
              </p>

              {loading && (
                <p className="text-[11px] text-slate-500">
                  {isTr ? 'Tercihleriniz yükleniyor...' : 'Loading your preferences...'}
                </p>
              )}

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-stone-200 dark:border-slate-700 bg-stone-50/60 dark:bg-slate-800/40 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent.crossBorderStorage}
                  disabled={!user}
                  onChange={(e) =>
                    setConsent((p) => ({ ...p, crossBorderStorage: e.target.checked }))
                  }
                  className="mt-0.5 w-4 h-4 accent-koha-600 shrink-0"
                />
                <span>
                  <span className="block font-extrabold text-slate-900 dark:text-slate-100">
                    {isTr
                      ? 'Yurt Dışı Bulut Altyapısında Saklama (KVKK Md. 9)'
                      : 'Cross-Border Cloud Storage (KVKK Art. 9)'}
                  </span>
                  <span className="block text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    {isTr
                      ? 'Kendi isteğimle girdiğim verilerin Google Cloud europe-west2 (Londra, Birleşik Krallık) sunucularında şifreli olarak saklanmasına açık rıza veriyorum.'
                      : 'I explicitly consent to data I voluntarily provide being stored encrypted on Google Cloud europe-west2 (London, UK) servers.'}
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-stone-200 dark:border-slate-700 bg-stone-50/60 dark:bg-slate-800/40 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent.vcardSharing}
                  disabled={!user}
                  onChange={(e) =>
                    setConsent((p) => ({ ...p, vcardSharing: e.target.checked }))
                  }
                  className="mt-0.5 w-4 h-4 accent-koha-600 shrink-0"
                />
                <span>
                  <span className="block font-extrabold text-slate-900 dark:text-slate-100">
                    {isTr
                      ? 'Dijital Kartvizit (vCard QR) Verilerinin İşlenmesi'
                      : 'Digital Business Card (vCard QR) Processing'}
                  </span>
                  <span className="block text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    {isTr
                      ? 'Telefon, e-posta, kurum ve unvan gibi kendi seçtiğim bilgilerin yalnızca kartvizit QR kodumda gösterilmek üzere saklanmasına açık rıza veriyorum.'
                      : 'I explicitly consent to selected fields (phone, email, organization, title) being stored solely to generate my opt-in vCard QR.'}
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-stone-200 dark:border-slate-700 bg-stone-50/60 dark:bg-slate-800/40 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent.photoWall}
                  disabled={!user}
                  onChange={(e) =>
                    setConsent((p) => ({ ...p, photoWall: e.target.checked }))
                  }
                  className="mt-0.5 w-4 h-4 accent-koha-600 shrink-0"
                />
                <span>
                  <span className="block font-extrabold text-slate-900 dark:text-slate-100">
                    {isTr
                      ? 'Fotoğraf Duvarı Paylaşımlarının Yayınlanması'
                      : 'Photo Wall Publication'}
                  </span>
                  <span className="block text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    {isTr
                      ? 'Etkinlik fotoğraf duvarına kendi isteğimle yüklediğim görsellerin yönetici onayı sonrasında etkinlik galerisinde yayınlanmasına açık rıza veriyorum.'
                      : 'I explicitly consent to photos I voluntarily upload being published in the event gallery after moderator approval.'}
                  </span>
                </span>
              </label>

              {consent.updatedAt && (
                <p className="inline-flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isTr ? 'Son güncelleme:' : 'Last updated:'}{' '}
                  {new Date(consent.updatedAt).toLocaleString(isTr ? 'tr-TR' : 'en-US')}
                </p>
              )}

              {user ? (
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving
                    ? isTr
                      ? 'Kaydediliyor...'
                      : 'Saving...'
                    : isTr
                    ? 'Açık Rıza Tercihlerimi Kaydet'
                    : 'Save Explicit Consent Preferences'}
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-200 text-[11px] font-semibold">
                  {isTr
                    ? 'Tercihlerinizi hesabınıza kaydetmek için lütfen önce giriş yapın.'
                    : 'Please sign in first to save consent preferences to your account.'}
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
