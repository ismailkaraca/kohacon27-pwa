import React from 'react';
import { Award, Printer, X } from 'lucide-react';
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

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
        <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-koha-600" />
            <h3 className="text-sm font-extrabold text-slate-900">
              {isTr ? 'Katılım Sertifikası' : 'Certificate of Attendance'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              {isTr ? 'Yazdır / PDF Kaydet' : 'Print / Save PDF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-8 overflow-y-auto bg-stone-50">
          {!hasCheckIn && (
            <p className="mb-4 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold print:hidden">
              {isTr
                ? 'Önizleme modu: Resmi katılım doğrulaması için konferans girişinde QR yaka kartınızı okutmanız gerekir.'
                : 'Preview mode: Official verification activates after your QR badge is scanned at check-in.'}
            </p>
          )}
          <div
            id="kc27-certificate-print"
            className="bg-white border-4 border-double border-koha-600 rounded-2xl p-8 sm:p-12 text-center space-y-6 shadow-sm"
          >
            <img
              src="/kohacon27-header-logo.png"
              alt="KohaCon27 İstanbul"
              className="h-16 sm:h-20 w-auto mx-auto object-contain"
            />
            <div className="space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-koha-600">
                {isTr ? 'Resmi Katılım Sertifikası' : 'Official Certificate of Participation'}
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {isTr ? 'KohaCon27 İstanbul' : 'KohaCon27 İstanbul'}
              </h2>
              <p className="text-xs text-slate-500">
                23–27 {isTr ? 'Ağustos' : 'August'} 2027 • Rami {isTr ? 'Kütüphanesi' : 'Library'}, İstanbul
              </p>
            </div>

            <div className="py-4 border-y border-stone-200 space-y-1.5">
              <p className="text-xs text-slate-500">
                {isTr ? 'Bu belge ile' : 'This certifies that'}
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {badge.name}
              </p>
              <p className="text-sm font-semibold text-slate-600">
                {badge.org} • {badge.country}
              </p>
              <p className="text-xs text-slate-600 max-w-lg mx-auto pt-2 leading-relaxed">
                {isTr
                  ? `Rami Kütüphanesi'nde düzenlenen KohaCon27 İstanbul Konferansı ve Hackfest etkinliklerine "${badge.badgeCategory}" olarak katıldığı onaylanır.`
                  : `has participated as "${badge.badgeCategory}" in the KohaCon27 İstanbul Conference & Hackfest hosted at Rami Library.`}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500 pt-2">
              <div className="text-center sm:text-left">
                <p className="font-bold text-slate-800">
                  {isTr ? 'Doğrulama Kodu' : 'Verification Code'}
                </p>
                <p className="font-mono font-bold text-koha-600">{badge.regId}</p>
              </div>
              <div className="text-center sm:text-right">
                <p className="font-bold text-slate-800">KohaCon27 İstanbul</p>
                <p>{isTr ? 'Düzenleme Kurulu' : 'Organizing Committee'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
