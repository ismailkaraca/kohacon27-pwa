import React, { useEffect, useState } from 'react';
import { Award, Camera, Check, Download, Edit3, Heart, Plus, Save, Trash2 } from 'lucide-react';
import type { Lang } from '../types';
import type { PhotoWallItem, SponsorItem } from './CommunityExtras';

interface AdminCommunityTabProps {
  lang: Lang;
  getToken: () => Promise<string>;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
}

export const AdminCommunityTab: React.FC<AdminCommunityTabProps> = ({
  lang,
  getToken,
  onNotify,
}) => {
  const isTr = lang === 'tr';
  const [sponsors, setSponsors] = useState<SponsorItem[]>([]);
  const [photos, setPhotos] = useState<PhotoWallItem[]>([]);
  const [maxVotesPerUser, setMaxVotesPerUser] = useState<number>(6);
  const [driveFolderUrl, setDriveFolderUrl] = useState<string>('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [maxMealsPerDay, setMaxMealsPerDay] = useState<number>(1);
  const [savingMeal, setSavingMeal] = useState(false);
  const [editingId, setEditingId] = useState<string>('');
  const [name, setName] = useState('');
  const [tier, setTier] = useState<SponsorItem['tier']>('gold');
  const [website, setWebsite] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [descTr, setDescTr] = useState('');
  const [descEn, setDescEn] = useState('');

  const loadAll = async () => {
    fetch('/api/public/sponsors')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { sponsors?: SponsorItem[] } | null) => {
        if (d?.sponsors) setSponsors(d.sponsors);
      })
      .catch(() => {});
    fetch('/api/public/meal-settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { maxMealsPerDay?: number } | null) => {
        if (typeof d?.maxMealsPerDay === 'number') setMaxMealsPerDay(d.maxMealsPerDay);
      })
      .catch(() => {});
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/photos', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const d = (await res.json()) as {
          photos?: PhotoWallItem[];
          settings?: { maxVotesPerUser?: number; driveFolderUrl?: string };
        };
        if (d?.photos) setPhotos(d.photos);
        if (typeof d?.settings?.maxVotesPerUser === 'number') {
          setMaxVotesPerUser(d.settings.maxVotesPerUser);
        }
        if (typeof d?.settings?.driveFolderUrl === 'string') {
          setDriveFolderUrl(d.settings.driveFolderUrl);
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = () => {
    setEditingId('');
    setName('');
    setTier('gold');
    setWebsite('');
    setLogoUrl('');
    setDescTr('');
    setDescEn('');
  };

  const handleSaveSponsor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/sponsors/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: editingId, name, tier, website, logoUrl, descTr, descEn }),
      });
      if (!res.ok) throw new Error('save_failed');
      onNotify(isTr ? 'Sponsor kaydedildi.' : 'Sponsor saved.', 'success');
      resetForm();
      await loadAll();
    } catch {
      onNotify(isTr ? 'Sponsor kaydedilemedi.' : 'Could not save sponsor.', 'warning');
    }
  };

  const handleDeleteSponsor = async (sp: SponsorItem) => {
    if (!window.confirm(isTr ? `"${sp.name}" silinsin mi?` : `Delete "${sp.name}"?`)) return;
    try {
      const token = await getToken();
      await fetch('/api/admin/sponsors/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: sp.id }),
      });
      onNotify(isTr ? 'Sponsor silindi.' : 'Sponsor deleted.', 'info');
      await loadAll();
    } catch {
      onNotify(isTr ? 'Sponsor silinemedi.' : 'Could not delete sponsor.', 'warning');
    }
  };

  const handleModeratePhoto = async (id: string, action: 'approve' | 'unapprove' | 'delete') => {
    if (action === 'delete' && !window.confirm(isTr ? 'Fotoğraf silinsin mi?' : 'Delete photo?')) {
      return;
    }
    try {
      const token = await getToken();
      await fetch('/api/admin/photos/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id, action }),
      });
      onNotify(
        action === 'approve'
          ? isTr ? 'Fotoğraf onaylandı ve galeride yayınlandı.' : 'Photo approved.'
          : isTr ? 'Fotoğraf güncellendi.' : 'Photo updated.',
        'success'
      );
      await loadAll();
    } catch {
      onNotify(isTr ? 'İşlem başarısız.' : 'Action failed.', 'warning');
    }
  };

  const handleSavePhotoSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/photos/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          maxVotesPerUser: Math.max(1, Math.min(50, Number(maxVotesPerUser) || 6)),
          driveFolderUrl: driveFolderUrl.trim(),
        }),
      });
      if (!res.ok) throw new Error('settings_failed');
      onNotify(
        isTr ? 'Fotoğraf oylama ve Drive ayarları kaydedildi.' : 'Photo voting & Drive settings saved.',
        'success'
      );
      await loadAll();
    } catch {
      onNotify(isTr ? 'Ayarlar kaydedilemedi.' : 'Could not save settings.', 'warning');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveMealSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMeal(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/meal-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          maxMealsPerDay: Math.max(1, Math.min(10, Number(maxMealsPerDay) || 1)),
        }),
      });
      if (!res.ok) throw new Error('meal_settings_failed');
      onNotify(
        isTr
          ? `Günlük öğle yemeği check-in limiti ${maxMealsPerDay} olarak kaydedildi.`
          : `Daily lunch check-in limit saved (${maxMealsPerDay}).`,
        'success'
      );
    } catch {
      onNotify(isTr ? 'Yemek limiti kaydedilemedi.' : 'Could not save meal limit.', 'warning');
    } finally {
      setSavingMeal(false);
    }
  };

  const handleDownloadPhoto = (ph: PhotoWallItem) => {
    const a = document.createElement('a');
    a.href = ph.imageData;
    const safeAuthor = ph.authorName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30) || 'photo';
    a.download = `kohacon27-${safeAuthor}-${ph.id.slice(0, 6)}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const pendingCount = photos.filter((p) => !p.approved).length;

  return (
    <div className="space-y-6">
      {/* DAILY LUNCH / MEAL CHECK-IN LIMIT */}
      <form
        onSubmit={(e) => void handleSaveMealSettings(e)}
        className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm flex flex-col sm:flex-row sm:items-end justify-between gap-3"
      >
        <div className="space-y-1">
          <h3 className="text-sm font-extrabold text-slate-900">
            {isTr ? 'Öğle Yemeği QR Check-In Limiti' : 'Daily Lunch QR Check-In Limit'}
          </h3>
          <p className="text-[11px] text-slate-500">
            {isTr
              ? 'Katılımcı QR kartı yalnızca günlük öğle yemeği takibi için kullanılır. Varsayılan: günde 1 kez (İstanbul saati).'
              : 'Attendee QR pass is used for daily lunch check-in tracking. Default: 1 per day (Istanbul time).'}
          </p>
        </div>
        <div className="flex items-end gap-2 shrink-0">
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">
              {isTr ? 'Günlük Hak' : 'Max / Day'}
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={maxMealsPerDay}
              onChange={(e) => setMaxMealsPerDay(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
              className="w-20 px-3 py-2 rounded-xl border border-stone-200 text-xs font-extrabold text-center"
            />
          </div>
          <button
            type="submit"
            disabled={savingMeal}
            className="px-4 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            {savingMeal ? (isTr ? 'Kaydediliyor...' : 'Saving...') : isTr ? 'Kaydet' : 'Save'}
          </button>
        </div>
      </form>

      {/* SPONSORS */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <form
          onSubmit={(e) => void handleSaveSponsor(e)}
          className="xl:col-span-5 bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-koha-600" />
              {editingId
                ? isTr ? 'Sponsor Düzenle' : 'Edit Sponsor'
                : isTr ? 'Yeni Sponsor Ekle' : 'Add Sponsor'}
            </h3>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs font-bold text-slate-500">
                {isTr ? 'İptal' : 'Cancel'}
              </button>
            )}
          </div>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isTr ? 'Kurum / Sponsor Adı' : 'Sponsor Name'}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
          />
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value as SponsorItem['tier'])}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
          >
            <option value="host">{isTr ? 'Ev Sahibi' : 'Host'}</option>
            <option value="gold">{isTr ? 'Altın Sponsor' : 'Gold Sponsor'}</option>
            <option value="silver">{isTr ? 'Gümüş Sponsor' : 'Silver Sponsor'}</option>
            <option value="community">{isTr ? 'Topluluk' : 'Community'}</option>
          </select>
          <input
            type="text"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="Web (https://...)"
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
          />
          <input
            type="text"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder={isTr ? 'Logo Linki (opsiyonel https://...)' : 'Logo URL (optional)'}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
          />
          <input
            type="text"
            value={descTr}
            onChange={(e) => setDescTr(e.target.value)}
            placeholder="Kısa açıklama (TR)"
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
          />
          <input
            type="text"
            value={descEn}
            onChange={(e) => setDescEn(e.target.value)}
            placeholder="Short description (EN)"
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
          />
          <button
            type="submit"
            className="w-full py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold flex items-center justify-center gap-1"
          >
            <Plus className="w-4 h-4" />
            {editingId ? (isTr ? 'Güncelle' : 'Update') : isTr ? 'Sponsor Ekle' : 'Add Sponsor'}
          </button>
        </form>

        <div className="xl:col-span-7 bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100 shadow-sm overflow-hidden">
          {sponsors.map((sp) => (
            <div key={sp.id} className="p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{sp.name}</p>
                <p className="text-[11px] text-slate-500 uppercase font-semibold">{sp.tier}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(sp.id);
                    setName(sp.name);
                    setTier(sp.tier);
                    setWebsite(sp.website);
                    setLogoUrl(sp.logoUrl);
                    setDescTr(sp.descTr);
                    setDescEn(sp.descEn);
                  }}
                  className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteSponsor(sp)}
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* PHOTO MODERATION, VOTING & DRIVE SETTINGS */}
      <div className="space-y-4">
        <form
          onSubmit={(e) => void handleSavePhotoSettings(e)}
          className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {isTr ? 'Kişi Başı Maks. Oy' : 'Max Votes Per Person'}
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={maxVotesPerUser}
              onChange={(e) => setMaxVotesPerUser(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs font-bold"
            />
          </div>
          <div className="md:col-span-6">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {isTr ? 'Google Drive Paylaşım Klasörü Linki (opsiyonel)' : 'Google Drive Folder URL (optional)'}
            </label>
            <input
              type="url"
              value={driveFolderUrl}
              onChange={(e) => setDriveFolderUrl(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={savingSettings}
              className="w-full py-2 rounded-xl bg-koha-600 hover:bg-koha-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {savingSettings ? (isTr ? 'Kaydediliyor...' : 'Saving...') : isTr ? 'Ayarları Kaydet' : 'Save Settings'}
            </button>
          </div>
        </form>

        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Camera className="w-4 h-4 text-koha-600" />
          <span>
            {isTr ? 'Fotoğraf Duvarı Onay & Oylama Sıralaması' : 'Photo Wall Moderation & Leaderboard'} ({pendingCount}{' '}
            {isTr ? 'bekleyen' : 'pending'})
          </span>
        </h3>
        {photos.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-6 text-center text-xs text-slate-500">
            {isTr ? 'Henüz yüklenmiş fotoğraf yok.' : 'No photos uploaded yet.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {photos.map((ph, idx) => (
              <div
                key={ph.id}
                className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm flex flex-col"
              >
                <div className="relative">
                  <img src={ph.imageData} alt={ph.caption} className="w-full h-44 object-cover bg-stone-100" />
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold inline-flex items-center gap-1 shadow">
                    <Heart className="w-3 h-3 fill-current" />
                    {ph.voteCount ?? 0} {isTr ? 'oy' : 'votes'}
                  </span>
                  {ph.approved && (ph.voteCount || 0) > 0 && idx < 3 && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-900/85 text-white text-[10px] font-bold">
                      {idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : '🥉 #3'}
                    </span>
                  )}
                </div>
                <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mb-1 ${
                        ph.approved
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {ph.approved ? (isTr ? 'Yayında' : 'Approved') : isTr ? 'Onay Bekliyor' : 'Pending'}
                    </span>
                    <p className="text-xs font-bold text-slate-900">{ph.authorName}</p>
                    {ph.caption && <p className="text-[11px] text-slate-600">{ph.caption}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {!ph.approved && (
                      <button
                        type="button"
                        onClick={() => void handleModeratePhoto(ph.id, 'approve')}
                        className="flex-1 py-1.5 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {isTr ? 'Onayla' : 'Approve'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDownloadPhoto(ph)}
                      className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 text-[11px] font-bold flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {isTr ? 'İndir' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleModeratePhoto(ph.id, 'delete')}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {isTr ? 'Sil' : 'Delete'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
