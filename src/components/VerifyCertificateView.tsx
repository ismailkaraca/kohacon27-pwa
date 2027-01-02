import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

interface VerifyResult {
  valid: boolean;
  regId?: string;
  name?: string;
  org?: string;
  country?: string;
  badgeCategory?: string;
  checkedIn?: boolean;
  event?: string;
  datesTr?: string;
  datesEn?: string;
  venueTr?: string;
  venueEn?: string;
  error?: string;
}

interface VerifyCertificateViewProps {
  initialCode?: string;
  onBack: () => void;
}

export const VerifyCertificateView: React.FC<VerifyCertificateViewProps> = ({
  initialCode = '',
  onBack,
}) => {
  const [inputCode, setInputCode] = useState(initialCode.trim().toUpperCase());
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [searchedCode, setSearchedCode] = useState('');

  const verify = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (!code) return;
    setBusy(true);
    setSearchedCode(code);
    try {
      const res = await fetch(`/api/public/verify-certificate/${encodeURIComponent(code)}`);
      const data = (await res.json()) as VerifyResult;
      setResult(data);
    } catch {
      setResult({
        valid: false,
        regId: code,
        error: 'Doğrulama sunucusuna şu an ulaşılamıyor. / Verification service unavailable.',
      });
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const cleaned = initialCode.trim().toUpperCase();
    if (cleaned) {
      setInputCode(cleaned);
      void verify(cleaned);
    }
  }, [initialCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputCode.trim().toUpperCase();
    if (!cleaned) return;
    try {
      window.history.replaceState({}, '', `/verify?code=${encodeURIComponent(cleaned)}`);
    } catch {
      // ignore history errors
    }
    void verify(cleaned);
  };

  return (
    <div className="min-h-screen bg-rami-bg flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl bg-white rounded-3xl border border-stone-200 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-stone-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/kohacon27-header-logo.png"
              alt="KohaCon27 İstanbul"
              className="h-9 w-auto object-contain block dark:hidden shrink-0"
            />
            <img
              src="/kohacon27-header-logo-dark.png"
              alt="KohaCon27 İstanbul"
              className="h-9 w-auto object-contain hidden dark:block shrink-0"
            />
          </div>
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Ana Sayfa / Home
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          <div className="text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-koha-50 text-koha-700 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Sertifika Doğrulama / Certificate Verification</span>
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
              KohaCon27 İstanbul
            </h1>
            <p className="text-xs text-slate-500">
              Sertifika üzerindeki doğrulama kodunu girerek belgenin gerçekliğini kontrol edebilirsiniz.
              <br />
              <span className="italic">
                Enter the verification code printed on the certificate to confirm its authenticity.
              </span>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              placeholder="KC27-IST-XXXXXX"
              className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 font-mono text-sm font-bold tracking-wide uppercase"
            />
            <button
              type="submit"
              disabled={busy || !inputCode.trim()}
              className="px-5 py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition shrink-0"
            >
              <Search className="w-4 h-4" />
              {busy ? 'Kontrol ediliyor...' : 'Doğrula / Verify'}
            </button>
          </form>

          {result && (
            <div
              className={`rounded-2xl border p-5 space-y-4 ${
                result.valid
                  ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-700/60'
                  : 'bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:border-rose-700/60'
              }`}
            >
              {result.valid ? (
                <>
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-emerald-800 dark:text-emerald-200">
                        Sertifika Doğrulandı / Certificate Verified
                      </p>
                      <p className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-300">
                        {result.regId}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-emerald-200 dark:border-emerald-800/60 text-xs">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Katılımcı / Attendee
                      </p>
                      <p className="font-extrabold text-slate-900 text-sm">{result.name}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Katılım Türü / Role
                      </p>
                      <p className="font-bold text-slate-800">{result.badgeCategory}</p>
                    </div>
                    {(result.org || result.country) && (
                      <div className="sm:col-span-2">
                        <p className="text-[10px] font-bold uppercase text-slate-500">
                          Kurum & Ülke / Organization & Country
                        </p>
                        <p className="font-semibold text-slate-800">
                          {[result.org, result.country].filter(Boolean).join(' • ')}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Etkinlik / Event
                      </p>
                      <p className="font-semibold text-slate-800">
                        {result.datesTr} / {result.datesEn}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {result.venueTr} / {result.venueEn}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Katılım Durumu / Check-In Status
                      </p>
                      {result.checkedIn ? (
                        <span className="inline-flex items-center gap-1 mt-0.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200 text-[11px] font-bold">
                          <Award className="w-3.5 h-3.5" />
                          Giriş Onaylandı / Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 mt-0.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 text-[11px] font-bold">
                          <Clock className="w-3.5 h-3.5" />
                          Kayıtlı / Registered
                        </span>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <XCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-rose-900 dark:text-rose-200">
                      Sertifika Bulunamadı / Certificate Not Found
                    </p>
                    <p className="text-xs text-rose-800 dark:text-rose-200 mt-0.5">
                      <span className="font-mono font-bold">{searchedCode}</span> koduna ait geçerli bir kayıt sistemde bulunamadı.
                      <br />
                      <span className="italic text-[11px]">
                        No valid certificate record was found matching this code.
                      </span>
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          <p className="text-[10px] text-center text-slate-400">
            KVKK gereği doğrulama ekranında e-posta veya telefon gibi iletişim bilgileri gösterilmez.
            <br />
            For privacy, email addresses and phone numbers are never exposed on the verification page.
          </p>
        </div>
      </div>
    </div>
  );
};
