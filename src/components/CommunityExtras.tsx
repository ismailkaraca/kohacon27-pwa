import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Award, Camera, ExternalLink, Heart, ImagePlus, Trophy, X } from 'lucide-react';
import type { Lang } from '../types';

export interface SponsorItem {
  id: string;
  name: string;
  tier: 'host' | 'gold' | 'silver' | 'community';
  website: string;
  logoUrl: string;
  descTr: string;
  descEn: string;
}

export interface PhotoWallItem {
  id: string;
  authorName: string;
  caption: string;
  imageData: string;
  approved?: boolean;
  voteCount?: number;
  createdAt?: number | null;
}

const TIER_META: Record<SponsorItem['tier'], { tr: string; en: string; cls: string }> = {
  host: { tr: 'Ev Sahibi', en: 'Host', cls: 'bg-koha-50 text-koha-700 border-koha-200' },
  gold: { tr: 'Altın Sponsor', en: 'Gold Sponsor', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  silver: { tr: 'Gümüş Sponsor', en: 'Silver Sponsor', cls: 'bg-stone-100 text-slate-700 border-stone-300' },
  community: { tr: 'Topluluk', en: 'Community', cls: 'bg-bosphorus-50 text-bosphorus-700 border-bosphorus-100' },
};

export const SponsorsSection: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isTr = lang === 'tr';
  const [sponsors, setSponsors] = useState<SponsorItem[]>([]);

  useEffect(() => {
    fetch('/api/public/sponsors')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { sponsors?: SponsorItem[] } | null) => {
        if (d?.sponsors) setSponsors(d.sponsors);
      })
      .catch(() => {});
  }, []);

  if (sponsors.length === 0) return null;

  return (
    <div className="pt-4 space-y-3">
      <div>
        <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
          <Award className="w-4 h-4 text-koha-600" />
          <span>{isTr ? 'Sponsorlar & Destekçiler' : 'Sponsors & Supporters'}</span>
        </h3>
        <p className="text-xs text-slate-500">
          {isTr
            ? 'KohaCon27 İstanbul’u mümkün kılan kurum ve topluluk destekçilerimiz'
            : 'Institutions and community partners supporting KohaCon27 İstanbul'}
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {sponsors.map((sp) => {
          const meta = TIER_META[sp.tier] || TIER_META.community;
          return (
            <div
              key={sp.id}
              className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  {sp.logoUrl ? (
                    <img
                      src={sp.logoUrl}
                      alt={sp.name}
                      className="h-9 max-w-[140px] object-contain"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-koha-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                      {sp.name
                        .split(/\s+/)
                        .map((w) => w[0] || '')
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}
                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${meta.cls}`}>
                    {isTr ? meta.tr : meta.en}
                  </span>
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900 leading-snug">{sp.name}</h4>
                  <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                    {isTr ? sp.descTr : sp.descEn}
                  </p>
                </div>
              </div>
              {sp.website && (
                <a
                  href={sp.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-koha-600 hover:text-koha-700"
                >
                  <span>{isTr ? 'Web Sitesi' : 'Website'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

function compressImageToDataUrl(file: File, maxDim = 960, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('img_failed'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('canvas_failed'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface PhotoWallProps {
  lang: Lang;
  authUser: User | null;
  authorNameDefault: string;
  ensureSignedIn: () => Promise<User | null>;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
}

export const PhotoWallSection: React.FC<PhotoWallProps> = ({
  lang,
  authUser,
  authorNameDefault,
  ensureSignedIn,
  onNotify,
}) => {
  const isTr = lang === 'tr';
  const [photos, setPhotos] = useState<PhotoWallItem[]>([]);
  const [maxVotes, setMaxVotes] = useState<number>(6);
  const [driveFolderUrl, setDriveFolderUrl] = useState<string>('');
  const [myVotedIds, setMyVotedIds] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'votes' | 'newest'>('votes');
  const [votingId, setVotingId] = useState<string>('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewImg, setPreviewImg] = useState<PhotoWallItem | null>(null);
  const [caption, setCaption] = useState('');
  const [imageData, setImageData] = useState('');
  const [kvkkConsent, setKvkkConsent] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadPhotos = async () => {
    try {
      const headers: Record<string, string> = {};
      if (authUser) {
        const token = await authUser.getIdToken();
        headers.Authorization = `Bearer ${token}`;
      }
      const r = await fetch('/api/public/photos', { headers });
      if (!r.ok) return;
      const d = (await r.json()) as {
        photos?: PhotoWallItem[];
        maxVotesPerUser?: number;
        driveFolderUrl?: string;
        myVotedIds?: string[];
      };
      if (d?.photos) setPhotos(d.photos);
      if (typeof d?.maxVotesPerUser === 'number') setMaxVotes(d.maxVotesPerUser);
      if (typeof d?.driveFolderUrl === 'string') setDriveFolderUrl(d.driveFolderUrl);
      if (Array.isArray(d?.myVotedIds)) setMyVotedIds(d.myVotedIds);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadPhotos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser]);

  const handleVote = async (photoId: string) => {
    if (votingId) return;
    const user = authUser || (await ensureSignedIn());
    if (!user) return;
    setVotingId(photoId);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/photos/vote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ photoId }),
      });
      const d = (await res.json().catch(() => ({}))) as {
        voted?: boolean;
        voteCount?: number;
        myVotedIds?: string[];
        maxVotesPerUser?: number;
        error?: string;
      };
      if (res.status === 409) {
        onNotify(
          isTr
            ? `En fazla ${d.maxVotesPerUser ?? maxVotes} fotoğraf için oy kullanabilirsiniz. Başka bir oyu geri alıp değiştirebilirsiniz.`
            : `You can vote for up to ${d.maxVotesPerUser ?? maxVotes} photos. Remove an existing vote to change it.`,
          'warning'
        );
        return;
      }
      if (!res.ok) throw new Error(d.error || 'vote_failed');
      if (Array.isArray(d.myVotedIds)) setMyVotedIds(d.myVotedIds);
      if (typeof d.maxVotesPerUser === 'number') setMaxVotes(d.maxVotesPerUser);
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photoId ? { ...p, voteCount: typeof d.voteCount === 'number' ? d.voteCount : p.voteCount } : p
        )
      );
      onNotify(
        d.voted
          ? isTr
            ? 'Oyunuz kaydedildi!'
            : 'Vote recorded!'
          : isTr
          ? 'Oyunuz geri alındı.'
          : 'Vote removed.',
        'success'
      );
    } catch {
      onNotify(
        isTr ? 'Oy kaydedilemedi.' : 'Could not record vote.',
        'warning'
      );
    } finally {
      setVotingId('');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 960, 0.72);
      setImageData(dataUrl);
    } catch {
      onNotify(
        isTr ? 'Fotoğraf işlenemedi.' : 'Could not process image.',
        'warning'
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageData || busy) return;
    if (!kvkkConsent) {
      onNotify(
        isTr
          ? 'Fotoğraf paylaşmak için lütfen KVKK yayın izni kutusunu işaretleyin.'
          : 'Please check the KVKK publication consent box before uploading.',
        'warning'
      );
      return;
    }
    const user = authUser || (await ensureSignedIn());
    if (!user) return;
    setBusy(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/photos/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          imageData,
          caption: caption.trim(),
          authorName: authorNameDefault || user.displayName || 'KohaCon27 Guest',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { approved?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error || 'upload_failed');
      void fetch('/api/privacy/consent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ photoWall: true }),
      }).catch(() => {});
      onNotify(
        data.approved
          ? isTr
            ? 'Fotoğraf galeriye eklendi!'
            : 'Photo published to the gallery!'
          : isTr
          ? 'Fotoğraf gönderildi! Yönetici onayından sonra galeride görünecektir.'
          : 'Photo submitted! It will appear after organizer approval.',
        'success'
      );
      setUploadOpen(false);
      setCaption('');
      setImageData('');
      setKvkkConsent(false);
      if (data.approved) void loadPhotos();
    } catch {
      onNotify(
        isTr ? 'Fotoğraf yüklenemedi. Daha küçük bir görsel deneyin.' : 'Could not upload photo.',
        'warning'
      );
    } finally {
      setBusy(false);
    }
  };

  const sortedPhotos = [...photos].sort((a, b) =>
    sortBy === 'votes'
      ? Number(b.voteCount || 0) - Number(a.voteCount || 0) ||
        Number(b.createdAt || 0) - Number(a.createdAt || 0)
      : Number(b.createdAt || 0) - Number(a.createdAt || 0)
  );

  return (
    <div className="pt-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Camera className="w-4 h-4 text-koha-600" />
            <span>{isTr ? 'Konferans Fotoğraf & Anı Duvarı' : 'Conference Photo & Memory Wall'}</span>
          </h3>
          <p className="text-xs text-slate-500">
            {isTr
              ? `Anılarınızı paylaşın ve en sevdiğiniz fotoğraflara oy verin (kişi başı en fazla ${maxVotes} oy)`
              : `Share event moments and vote for your favorites (up to ${maxVotes} votes per person)`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold inline-flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 fill-current" />
            {isTr
              ? `Oylarınız: ${myVotedIds.length} / ${maxVotes}`
              : `Votes: ${myVotedIds.length} / ${maxVotes}`}
          </span>
          {driveFolderUrl && (
            <a
              href={driveFolderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-800 text-[11px] font-bold inline-flex items-center gap-1 transition"
            >
              <ExternalLink className="w-3.5 h-3.5 text-koha-600" />
              {isTr ? 'Drive Galerisi' : 'Drive Folder'}
            </a>
          )}
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
          >
            <ImagePlus className="w-4 h-4" />
            {isTr ? 'Fotoğraf Paylaş' : 'Share Photo'}
          </button>
        </div>
      </div>

      {photos.length > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSortBy('votes')}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 transition ${
              sortBy === 'votes'
                ? 'bg-koha-600 text-white shadow-sm'
                : 'bg-white border border-stone-200 text-slate-600 hover:bg-stone-50'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            {isTr ? 'En Çok Oy Alanlar' : 'Top Voted'}
          </button>
          <button
            type="button"
            onClick={() => setSortBy('newest')}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
              sortBy === 'newest'
                ? 'bg-koha-600 text-white shadow-sm'
                : 'bg-white border border-stone-200 text-slate-600 hover:bg-stone-50'
            }`}
          >
            {isTr ? 'En Yeni' : 'Newest'}
          </button>
        </div>
      )}

      {sortedPhotos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-xs text-slate-500">
          {isTr
            ? 'Henüz onaylanmış fotoğraf yok. İlk anıyı siz paylaşın!'
            : 'No approved photos yet. Be the first to share a moment!'}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {sortedPhotos.map((ph, idx) => {
            const voted = myVotedIds.includes(ph.id);
            const isTop3 = sortBy === 'votes' && (ph.voteCount || 0) > 0 && idx < 3;
            return (
              <div
                key={ph.id}
                className="group bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm flex flex-col hover:border-koha-500 transition"
              >
                <button
                  type="button"
                  onClick={() => setPreviewImg(ph)}
                  className="relative aspect-square w-full bg-stone-100 overflow-hidden block"
                >
                  <img
                    src={ph.imageData}
                    alt={ph.caption || ph.authorName}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  {isTop3 && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-900/80 text-white text-[10px] font-bold">
                      {idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : '🥉 #3'}
                    </span>
                  )}
                </button>
                <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-0.5">
                    {ph.caption && (
                      <p className="text-[11px] font-semibold text-slate-800 line-clamp-1">
                        {ph.caption}
                      </p>
                    )}
                    <p className="text-[10px] text-slate-500 truncate">{ph.authorName}</p>
                  </div>
                  <button
                    type="button"
                    disabled={votingId === ph.id}
                    onClick={() => void handleVote(ph.id)}
                    className={`w-full py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition ${
                      voted
                        ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                        : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 dark:text-rose-200 dark:border-rose-700/60'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${voted ? 'fill-current' : ''}`} />
                    <span>{ph.voteCount ?? 0}</span>
                    <span>•</span>
                    <span>{voted ? (isTr ? 'Oy Verildi' : 'Voted') : isTr ? 'Oy Ver' : 'Vote'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {uploadOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setUploadOpen(false);
          }}
          className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="bg-white w-full max-w-md rounded-3xl shadow-2xl p-5 space-y-4 max-h-[86dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-slate-900">
                {isTr ? 'Fotoğraf Paylaş' : 'Share Event Photo'}
              </h4>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-600 transition"
                aria-label={isTr ? 'Kapat' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block border-2 border-dashed border-stone-300 rounded-2xl p-4 text-center cursor-pointer hover:border-koha-500 transition">
              {imageData ? (
                <img src={imageData} alt="preview" className="max-h-52 mx-auto rounded-xl object-contain" />
              ) : (
                <div className="space-y-1 text-xs text-slate-500 py-6">
                  <ImagePlus className="w-7 h-7 mx-auto text-koha-600" />
                  <p className="font-bold text-slate-700">
                    {isTr ? 'Cihazdan fotoğraf seçin' : 'Choose a photo from your device'}
                  </p>
                  <p className="text-[11px]">{isTr ? 'Otomatik olarak optimize edilir' : 'Automatically compressed'}</p>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
            </label>
            <input
              type="text"
              maxLength={200}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={isTr ? 'Kısa açıklama (opsiyonel)...' : 'Short caption (optional)...'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs"
            />
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 text-[11px] text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={kvkkConsent}
                onChange={(e) => setKvkkConsent(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-koha-600 shrink-0"
              />
              <span>
                {isTr
                  ? 'Yüklediğim fotoğrafın yönetici onayından sonra etkinlik Fotoğraf Duvarı’nda ve oylama galerisinde yayınlanmasına KVKK kapsamında açık rıza veriyorum.'
                  : 'I explicitly consent to this photo being published in the Conference Photo Wall and voting gallery after organizer approval.'}
              </span>
            </label>
            <button
              type="submit"
              disabled={!imageData || busy}
              className="w-full py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 disabled:opacity-50 text-white text-xs font-bold transition"
            >
              {busy ? (isTr ? 'Gönderiliyor...' : 'Uploading...') : isTr ? 'Onaya Gönder' : 'Submit for Approval'}
            </button>
          </form>
        </div>
      )}

      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-[80] bg-black/85 flex items-center justify-center p-4"
        >
          <div className="max-w-3xl w-full space-y-2 text-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={previewImg.imageData}
              alt={previewImg.caption}
              className="max-h-[80dvh] mx-auto rounded-2xl object-contain"
            />
            <div className="text-white text-xs">
              {previewImg.caption && <p className="font-bold">{previewImg.caption}</p>}
              <p className="text-white/70">{previewImg.authorName}</p>
            </div>
            <button
              type="button"
              onClick={() => setPreviewImg(null)}
              className="px-4 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
            >
              {isTr ? 'Kapat' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
