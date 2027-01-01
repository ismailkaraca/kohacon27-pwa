import React, { useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Award, ExternalLink, Printer, ShieldCheck, X } from 'lucide-react';
import type { AttendeeBadge, Lang } from '../types';

interface CertificateModalProps {
  badge: AttendeeBadge;
  lang: Lang;
  hasCheckIn: boolean;
  onClose: () => void;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  badge,
  lang,
  hasCheckIn,
  onClose,
}) => {
  const isTr = lang === 'tr';
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const verifyUrl = `https://kohacon27.cloud.run/verify?code=${encodeURIComponent(badge.regId)}`;

  useEffect(() => {
    if (!qrCanvasRef.current) return;
    QRCode.toCanvas(qrCanvasRef.current, verifyUrl, {
      width: 112,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    }).catch(() => {});
  }, [verifyUrl]);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/75 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 pt-12 sm:p-4"
    >
      <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden max-h-[88dvh] flex flex-col">
        {/* Toolbar (hidden in print) */}
        <div className="px-5 py-3.5 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2 shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-koha-600" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 leading-tight">
                {isTr
                  ? 'Katılım Sertifikası (Yatay A4 • TR/EN)'
                  : 'Certificate of Attendance (Landscape A4 • TR/EN)'}
              </h3>
              <p className="text-[10px] text-slate-500">
                {isTr
                  ? 'Yazdır penceresinde “Yatay (Landscape)” ve “Arka plan grafikleri” seçeneği otomatik uygulanır.'
                  : 'Landscape A4 layout and exact colors are configured automatically for PDF export.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`/verify?code=${encodeURIComponent(badge.regId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {isTr ? 'Doğrulama Sayfası' : 'Verify Online'}
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              {isTr ? 'Yatay A4 PDF Kaydet' : 'Save Landscape A4 PDF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700"
              aria-label={isTr ? 'Kapat' : 'Close'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Preview wrapper */}
        <div className="p-4 sm:p-6 overflow-auto bg-stone-100 flex-1 flex flex-col items-center">
          {!hasCheckIn && (
            <p className="mb-3 w-full max-w-[960px] px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold print:hidden">
              {isTr
                ? 'Önizleme modu: Konferans girişinde QR yaka kartınız okutulduğunda doğrulama sayfasında “Giriş Onaylandı” olarak görünecektir.'
                : 'Preview mode: After your QR badge is scanned at check-in, the verification page will display “Verified”.'}
            </p>
          )}

          {/* Landscape A4 Sheet (297:210 ratio) */}
          <div
            id="kc27-certificate-print"
            className="w-full max-w-[960px] aspect-[297/210] bg-white text-slate-900 shadow-lg rounded-lg overflow-hidden relative flex flex-col justify-between"
            style={{
              backgroundColor: '#ffffff',
              color: '#0f172a',
              padding: '22px',
            }}
          >
            {/* Outer crimson double border frame */}
            <div
              className="w-full h-full flex flex-col justify-between px-8 py-6 sm:px-12 sm:py-8 relative"
              style={{
                border: '3px solid #E00000',
                outline: '1.5px solid #E00000',
                outlineOffset: '-8px',
                background:
                  'radial-gradient(circle at 50% 0%, rgba(224,0,0,0.04) 0%, rgba(255,255,255,0) 60%), #ffffff',
              }}
            >
              {/* Corner accents */}
              <span
                aria-hidden
                className="absolute top-3 left-3 w-6 h-6 border-t-4 border-l-4"
                style={{ borderColor: '#E00000' }}
              />
              <span
                aria-hidden
                className="absolute top-3 right-3 w-6 h-6 border-t-4 border-r-4"
                style={{ borderColor: '#E00000' }}
              />
              <span
                aria-hidden
                className="absolute bottom-3 left-3 w-6 h-6 border-b-4 border-l-4"
                style={{ borderColor: '#E00000' }}
              />
              <span
                aria-hidden
                className="absolute bottom-3 right-3 w-6 h-6 border-b-4 border-r-4"
                style={{ borderColor: '#E00000' }}
              />

              {/* Top Header */}
              <div className="flex flex-col items-center text-center gap-2">
                <img
                  src="/kohacon27-header-logo.png"
                  alt="KohaCon27 İstanbul"
                  className="h-14 sm:h-16 w-auto object-contain"
                />
                <div className="space-y-0.5">
                  <p
                    className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.26em]"
                    style={{ color: '#E00000' }}
                  >
                    Katılım Sertifikası • Certificate of Participation
                  </p>
                  <p className="text-[11px] font-semibold text-slate-600">
                    23–27 Ağustos / August 2027 &nbsp;•&nbsp; Rami Kütüphanesi / Rami Library, İstanbul
                  </p>
                </div>
              </div>

              {/* Center Recipient & Bilingual Statement */}
              <div className="text-center space-y-3 my-auto py-3 border-y border-stone-200">
                <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-slate-500">
                  Bu belge ile / This certifies that
                </p>

                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                  {badge.name}
                </h2>

                {(badge.org || badge.country) && (
                  <p className="text-sm sm:text-base font-semibold text-slate-700">
                    {[badge.org, badge.country].filter(Boolean).join(' • ')}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 max-w-3xl mx-auto text-[11px] sm:text-xs leading-relaxed text-slate-700">
                  <p className="sm:border-r sm:border-stone-200 sm:pr-4">
                    Rami Kütüphanesi’nde düzenlenen <strong>KohaCon27 İstanbul</strong> Konferansı ve Hackfest etkinliklerine{' '}
                    <strong>“{badge.badgeCategory}”</strong> olarak katıldığını belgeleriz.
                  </p>
                  <p className="italic text-slate-600 sm:pl-1">
                    has participated as <strong>“{badge.badgeCategory}”</strong> in the{' '}
                    <strong>KohaCon27 İstanbul</strong> Conference &amp; Hackfest hosted at Rami Library, İstanbul.
                  </p>
                </div>
              </div>

              {/* Bottom Verification QR, Seal & Signature */}
              <div className="flex items-end justify-between gap-4 pt-2">
                {/* Left: Real QR Verification */}
                <div className="flex items-center gap-3 text-left">
                  <div className="p-1.5 bg-white border border-stone-300 rounded-md shrink-0">
                    <canvas ref={qrCanvasRef} className="w-[74px] h-[74px]" />
                  </div>
                  <div className="space-y-0.5 text-[10px] text-slate-600 leading-tight">
                    <p className="font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" style={{ color: '#059669' }} />
                      Doğrulama / Verification
                    </p>
                    <p className="font-mono font-bold text-xs" style={{ color: '#E00000' }}>
                      {badge.regId}
                    </p>
                    <p className="text-[9px] text-slate-500">
                      kohacon27.cloud.run/verify
                    </p>
                    <p className="text-[9px] text-slate-400">
                      QR kodu okutarak doğrulayın / Scan QR to verify
                    </p>
                  </div>
                </div>

                {/* Center: Seal */}
                <div
                  className="hidden sm:flex flex-col items-center justify-center w-20 h-20 rounded-full border-2 text-center shrink-0"
                  style={{
                    borderColor: '#E00000',
                    backgroundColor: 'rgba(224, 0, 0, 0.04)',
                    color: '#E00000',
                  }}
                >
                  <Award className="w-5 h-5" />
                  <span className="text-[8px] font-extrabold uppercase tracking-wider leading-tight mt-0.5">
                    KohaCon27
                    <br />
                    İstanbul
                  </span>
                </div>

                {/* Right: Signature Block */}
                <div className="text-right space-y-1 min-w-[180px]">
                  <div className="w-44 ml-auto border-b border-slate-400 pb-1">
                    <p className="text-xs font-extrabold italic text-slate-800">
                      KohaCon27 İstanbul
                    </p>
                  </div>
                  <p className="text-[11px] font-bold text-slate-900">
                    Düzenleme Kurulu
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Organizing Committee
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
