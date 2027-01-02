import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Award,
  Check,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  Linkedin,
  Printer,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AttendeeBadge, Lang } from '../types';

interface CertificateModalProps {
  badge: AttendeeBadge;
  lang: Lang;
  hasCheckIn: boolean;
  onClose: () => void;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

async function renderSocialCardBlob(
  format: 'post' | 'story',
  badge: AttendeeBadge,
  verifyUrl: string
): Promise<Blob> {
  const W = 1080;
  const H = format === 'story' ? 1920 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');

  // Rich crisp white background with subtle crimson radial accent
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const grad = ctx.createRadialGradient(W / 2, H * 0.12, 40, W / 2, H * 0.12, W * 0.72);
  grad.addColorStop(0, 'rgba(224, 0, 0, 0.10)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Double crimson border frame
  const pad = format === 'story' ? 56 : 44;
  ctx.strokeStyle = '#E00000';
  ctx.lineWidth = 8;
  ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(pad + 18, pad + 18, W - (pad + 18) * 2, H - (pad + 18) * 2);

  // Load KohaCon27 logo & QR code
  const [logoImg, qrDataUrl] = await Promise.all([
    loadImage('/kohacon27-header-logo.png'),
    QRCode.toDataURL(verifyUrl, {
      width: 300,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    }),
  ]);
  const qrImg = await loadImage(qrDataUrl);

  const centerX = W / 2;
  let y = format === 'story' ? 220 : 120;

  if (logoImg) {
    const targetH = format === 'story' ? 140 : 112;
    const ratio = logoImg.width / Math.max(1, logoImg.height);
    const targetW = targetH * ratio;
    ctx.drawImage(logoImg, centerX - targetW / 2, y, targetW, targetH);
    y += targetH + (format === 'story' ? 76 : 42);
  } else {
    ctx.fillStyle = '#E00000';
    ctx.font = '800 54px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KohaCon27 İstanbul', centerX, y + 60);
    y += 120;
  }

  ctx.textAlign = 'center';

  // Badge label pill
  ctx.fillStyle = '#E00000';
  ctx.font = `800 ${format === 'story' ? 28 : 22}px Inter, sans-serif`;
  ctx.fillText('KATILIM SERTİFİKASI • CERTIFICATE OF PARTICIPATION', centerX, y);
  y += format === 'story' ? 56 : 36;

  ctx.fillStyle = '#475569';
  ctx.font = `600 ${format === 'story' ? 30 : 23}px Inter, sans-serif`;
  ctx.fillText('23–27 Ağustos / August 2027 • Rami Kütüphanesi, İstanbul', centerX, y);
  y += format === 'story' ? 110 : 66;

  // Divider line
  ctx.strokeStyle = '#e7e5e4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W * 0.16, y);
  ctx.lineTo(W * 0.84, y);
  ctx.stroke();
  y += format === 'story' ? 110 : 72;

  ctx.fillStyle = '#64748b';
  ctx.font = `600 ${format === 'story' ? 28 : 21}px Inter, sans-serif`;
  ctx.fillText('BU BELGE İLE / THIS CERTIFIES THAT', centerX, y);
  y += format === 'story' ? 96 : 68;

  // Attendee name
  ctx.fillStyle = '#0f172a';
  ctx.font = `800 ${format === 'story' ? 76 : 60}px Inter, sans-serif`;
  y = wrapCanvasText(ctx, badge.name, centerX, y, W - 200, format === 'story' ? 86 : 68);
  y += format === 'story' ? 16 : 8;

  // Org + Country
  const meta = [badge.org, badge.country].filter(Boolean).join(' • ');
  if (meta) {
    ctx.fillStyle = '#334155';
    ctx.font = `600 ${format === 'story' ? 34 : 26}px Inter, sans-serif`;
    y = wrapCanvasText(ctx, meta, centerX, y, W - 220, format === 'story' ? 44 : 34);
  }
  y += format === 'story' ? 36 : 22;

  // Role pill
  const roleLabel = badge.badgeCategory.toUpperCase();
  ctx.font = `800 ${format === 'story' ? 26 : 20}px Inter, sans-serif`;
  const pillW = Math.max(220, ctx.measureText(roleLabel).width + 64);
  const pillH = format === 'story' ? 58 : 46;
  ctx.fillStyle = '#fef2f2';
  ctx.beginPath();
  ctx.roundRect(centerX - pillW / 2, y, pillW, pillH, 999);
  ctx.fill();
  ctx.strokeStyle = '#fecaca';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#b91c1c';
  ctx.fillText(roleLabel, centerX, y + (format === 'story' ? 38 : 30));
  y += pillH + (format === 'story' ? 68 : 36);

  // Bilingual message
  ctx.fillStyle = '#475569';
  ctx.font = `500 ${format === 'story' ? 30 : 22}px Inter, sans-serif`;
  y = wrapCanvasText(
    ctx,
    'Rami Kütüphanesi’nde düzenlenen KohaCon27 İstanbul Konferansı ve Hackfest etkinliklerine katılımım onaylandı.',
    centerX,
    y,
    W - 220,
    format === 'story' ? 44 : 32
  );
  y += 14;
  ctx.fillStyle = '#64748b';
  ctx.font = `italic ${format === 'story' ? 26 : 19}px Inter, sans-serif`;
  y = wrapCanvasText(
    ctx,
    'Proud to participate in KohaCon27 İstanbul Conference & Hackfest at Rami Library.',
    centerX,
    y,
    W - 220,
    format === 'story' ? 38 : 28
  );

  // QR code block at bottom
  const qrSize = format === 'story' ? 250 : 168;
  const qrY = format === 'story' ? H - 510 : H - 295;
  if (qrImg) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.strokeRect(centerX - qrSize / 2 - 14, qrY - 14, qrSize + 28, qrSize + 28);
    ctx.drawImage(qrImg, centerX - qrSize / 2, qrY, qrSize, qrSize);
  }

  ctx.fillStyle = '#E00000';
  ctx.font = `700 ${format === 'story' ? 28 : 22}px monospace`;
  ctx.fillText(badge.regId, centerX, qrY + qrSize + (format === 'story' ? 56 : 42));

  ctx.fillStyle = '#475569';
  ctx.font = `600 ${format === 'story' ? 24 : 18}px Inter, sans-serif`;
  ctx.fillText('Doğrulama / Verify: kohacon27.cloud.run/verify', centerX, qrY + qrSize + (format === 'story' ? 96 : 70));

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('blob_failed'));
    }, 'image/png');
  });
}

// True Landscape A4 aspect ratio (297 × 210 mm @ 10 px/mm = 2970 × 2100 px)
async function renderLandscapeCertificatePng(
  badge: AttendeeBadge,
  verifyUrl: string
): Promise<Blob> {
  const W = 2970;
  const H = 2100;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');

  // White background with subtle crimson glow at top center
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  const grad = ctx.createRadialGradient(W / 2, 0, 60, W / 2, 0, W * 0.55);
  grad.addColorStop(0, 'rgba(224, 0, 0, 0.055)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Double crimson border frame
  const pad = 90;
  ctx.strokeStyle = '#E00000';
  ctx.lineWidth = 10;
  ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
  ctx.lineWidth = 4;
  ctx.strokeRect(pad + 28, pad + 28, W - (pad + 28) * 2, H - (pad + 28) * 2);

  // Corner accents
  const cLen = 84;
  const cOff = pad + 56;
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#E00000';
  const corners = [
    [cOff, cOff, 1, 1],
    [W - cOff, cOff, -1, 1],
    [cOff, H - cOff, 1, -1],
    [W - cOff, H - cOff, -1, -1],
  ];
  corners.forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * cLen);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * cLen, cy);
    ctx.stroke();
  });

  // Load logo and QR
  const [logoImg, qrDataUrl] = await Promise.all([
    loadImage('/kohacon27-header-logo.png'),
    QRCode.toDataURL(verifyUrl, {
      width: 360,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    }),
  ]);
  const qrImg = await loadImage(qrDataUrl);

  const centerX = W / 2;
  let y = 240;

  if (logoImg) {
    const targetH = 220;
    const ratio = logoImg.width / Math.max(1, logoImg.height);
    const targetW = targetH * ratio;
    ctx.drawImage(logoImg, centerX - targetW / 2, y, targetW, targetH);
    y += targetH + 78;
  } else {
    ctx.fillStyle = '#E00000';
    ctx.font = '800 84px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KohaCon27 İstanbul', centerX, y + 80);
    y += 170;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#E00000';
  ctx.font = '800 38px Inter, sans-serif';
  ctx.fillText('KATILIM SERTİFİKASI  •  CERTIFICATE OF PARTICIPATION', centerX, y);
  y += 58;

  ctx.fillStyle = '#475569';
  ctx.font = '600 36px Inter, sans-serif';
  ctx.fillText('23–27 Ağustos / August 2027   •   Rami Kütüphanesi / Rami Library, İstanbul', centerX, y);
  y += 90;

  // Top divider
  ctx.strokeStyle = '#e7e5e4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(260, y);
  ctx.lineTo(W - 260, y);
  ctx.stroke();
  y += 108;

  ctx.fillStyle = '#64748b';
  ctx.font = '600 34px Inter, sans-serif';
  ctx.fillText('BU BELGE İLE  /  THIS CERTIFIES THAT', centerX, y);
  y += 130;

  // Attendee name
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 116px Inter, sans-serif';
  y = wrapCanvasText(ctx, badge.name, centerX, y, W - 520, 128);
  y += 18;

  // Org + Country
  const meta = [badge.org, badge.country].filter(Boolean).join(' • ');
  if (meta) {
    ctx.fillStyle = '#334155';
    ctx.font = '600 50px Inter, sans-serif';
    y = wrapCanvasText(ctx, meta, centerX, y, W - 560, 64);
  }
  y += 66;

  // Two-column bilingual body text
  const colW = 1040;
  const colGap = 110;
  const leftX = centerX - colGap / 2 - colW / 2;
  const rightX = centerX + colGap / 2 + colW / 2;

  ctx.fillStyle = '#334155';
  ctx.font = '500 36px Inter, sans-serif';
  wrapCanvasText(
    ctx,
    `Rami Kütüphanesi’nde düzenlenen KohaCon27 İstanbul Konferansı ve Hackfest etkinliklerine “${badge.badgeCategory}” olarak katıldığını belgeleriz.`,
    leftX,
    y,
    colW,
    54
  );

  // Middle vertical divider
  ctx.strokeStyle = '#e7e5e4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(centerX, y - 34);
  ctx.lineTo(centerX, y + 125);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = 'italic 36px Inter, sans-serif';
  wrapCanvasText(
    ctx,
    `has participated as “${badge.badgeCategory}” in the KohaCon27 İstanbul Conference & Hackfest hosted at Rami Library, İstanbul.`,
    rightX,
    y,
    colW,
    54
  );

  // Bottom divider
  const footTop = 1495;
  ctx.strokeStyle = '#e7e5e4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(260, footTop);
  ctx.lineTo(W - 260, footTop);
  ctx.stroke();

  // Bottom left: QR verification block
  const qrSize = 230;
  const qrX = 270;
  const qrY = 1585;
  if (qrImg) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.strokeRect(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36);
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
  }
  ctx.textAlign = 'left';
  const infoX = qrX + qrSize + 52;
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 32px Inter, sans-serif';
  ctx.fillText('DOĞRULAMA / VERIFICATION', infoX, qrY + 52);
  ctx.fillStyle = '#E00000';
  ctx.font = '700 40px monospace';
  ctx.fillText(badge.regId, infoX, qrY + 112);
  ctx.fillStyle = '#475569';
  ctx.font = '600 28px Inter, sans-serif';
  ctx.fillText('kohacon27.cloud.run/verify', infoX, qrY + 162);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 24px Inter, sans-serif';
  ctx.fillText('QR kodu okutarak doğrulayın / Scan QR to verify', infoX, qrY + 204);

  // Bottom center: Crimson seal
  const sealY = 1700;
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, sealY, 126, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(224, 0, 0, 0.04)';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#E00000';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#E00000';
  ctx.font = '800 30px Inter, sans-serif';
  ctx.fillText('KOHACON27', centerX, sealY - 8);
  ctx.fillText('İSTANBUL', centerX, sealY + 32);
  ctx.font = '700 22px Inter, sans-serif';
  ctx.fillText('VERIFIED • 2027', centerX, sealY + 68);
  ctx.restore();

  // Bottom right: Organizing Committee signature
  const sigRight = W - 270;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'italic 800 42px Inter, sans-serif';
  ctx.fillText('KohaCon27 İstanbul', sigRight, 1690);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sigRight - 520, 1716);
  ctx.lineTo(sigRight, 1716);
  ctx.stroke();
  ctx.font = '700 34px Inter, sans-serif';
  ctx.fillText('Düzenleme Kurulu', sigRight, 1768);
  ctx.fillStyle = '#475569';
  ctx.font = '500 30px Inter, sans-serif';
  ctx.fillText('Organizing Committee', sigRight, 1812);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('blob_failed'));
    }, 'image/png');
  });
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

const CERT_I18N: Record<
  Lang,
  {
    skills: string[];
    mediaTitle: (cat: string) => string;
    mediaDesc: (official: string, verify: string) => string;
    caption: (cat: string, verify: string, official: string, site: string) => string;
    title: string;
    subtitle: string;
    verify: string;
    savePng: string;
    savePdf: string;
    generating: string;
    previewBanner: string;
    sharePanelTitle: string;
    liAdd: string;
    liPost: string;
    igPost: string;
    igStory: string;
    captionLabel: string;
    copyText: string;
    skillsTitle: string;
    copyAll: string;
    mediaTitleLabel: string;
    dlMediaPng: string;
    verifyLinkBtn: string;
    titleDescBtn: string;
    liHint: string;
    popupTitle: string;
    popupOpened: string;
    popupManualReady: string;
    popupBlockedHint: string;
    popupCountdown: (s: number) => string;
    popupAutoTitle: string;
    popupAutoBody: string;
    popupManualTitle: string;
    popupManualBody: string;
    openLiNow: string;
    close: string;
  }
> = {
  tr: {
    skills: [
      'Koha ILS',
      'Açık Kaynak Yazılım',
      'Kütüphane Otomasyonu',
      'Kütüphanecilik',
      'Bilgi ve Belge Yönetimi',
      'Kataloglama ve Üstveri',
    ],
    mediaTitle: (cat) => `KohaCon27 İstanbul Katılım Sertifikası (${cat})`,
    mediaDesc: (o, v) => `23–27 Ağustos 2027 • Rami Kütüphanesi, İstanbul. Resmi site: ${o} • Doğrulama: ${v}`,
    caption: (cat, v, o, s) =>
      `🎉 23–27 Ağustos 2027 tarihlerinde Rami Kütüphanesi'nde düzenlenen KohaCon27 İstanbul Konferansı ve Hackfest etkinliklerine "${cat}" olarak katıldım!\n\n✅ Sertifikamı doğrula: ${v}\n🏛️ Resmi site: ${o}\n📱 Etkinlik uygulaması: ${s}\n\n#KohaCon27 #KohaCon27Istanbul #KohaILS #RamiKütüphanesi #AçıkKaynak #Kütüphane`,
    title: 'Katılım Sertifikası (Yatay A4 • TR/EN)',
    subtitle: 'PDF/PNG çıktı, LinkedIn profil ekleme ve Instagram gönderi/hikâye paylaşımı',
    verify: 'Doğrula',
    savePng: 'PNG İndir',
    savePdf: 'Yatay A4 PDF',
    generating: 'Hazırlanıyor...',
    previewBanner:
      'Önizleme modu: Konferans girişinde QR yaka kartınız okutulduğunda doğrulama sayfasında “Giriş Onaylandı” olarak görünecektir.',
    sharePanelTitle: 'LinkedIn Profiline Ekle & Sosyal Medyada Paylaş',
    liAdd: 'LinkedIn Profiline Ekle',
    liPost: 'LinkedIn’de Paylaş',
    igPost: 'Instagram Gönderi (1:1)',
    igStory: 'Instagram Hikâye (9:16)',
    captionLabel: 'Paylaşım Metni (Herhangi bir paylaşım butonuna basınca otomatik kopyalanır)',
    copyText: 'Metni Kopyala',
    skillsTitle: 'LinkedIn Yetenekler (Skills)',
    copyAll: 'Tümünü Kopyala',
    mediaTitleLabel: 'LinkedIn Medya & Resmi Site',
    dlMediaPng: 'Medya Görseli İndir (PNG)',
    verifyLinkBtn: 'Doğrulama Linki',
    titleDescBtn: 'Başlık & Açıklama',
    liHint:
      'LinkedIn güvenlik gereği Medya ve Yetenekler alanlarını URL ile otomatik doldurmaz; yukarıdaki butonlarla kopyalayıp ilgili alana yapıştırabilirsiniz.',
    popupTitle: 'LinkedIn’e Yönlendiriliyorsunuz',
    popupOpened: 'LinkedIn yeni sekmede açıldı',
    popupManualReady: 'Hazır — LinkedIn’i açmak için aşağıdaki butona dokunun',
    popupBlockedHint:
      'Tarayıcınız yeni sekmeyi otomatik açmadıysa aşağıdaki “Şimdi LinkedIn’e Git” butonuna dokunarak devam edebilirsiniz.',
    popupCountdown: (s) => `${s} saniye içinde otomatik açılacak…`,
    popupAutoTitle: '✅ Otomatik Aktarılan Bilgiler:',
    popupAutoBody:
      'Sertifika adı, veren kurum (KohaCon27 İstanbul), tarih (Ağustos 2027), doğrulama kodu ve doğrulama linki LinkedIn’e otomatik aktarılır.',
    popupManualTitle: 'ℹ️ Elle Eklenecek Alanlar (Medya & Yetenekler):',
    popupManualBody:
      'LinkedIn, Medya ve Yetenekler alanlarını dış bağlantı ile otomatik doldurmaz. İsterseniz bu sayfaya geri dönüp aşağıdaki butonlarla sertifika görselini indirebilir ve önerilen yetenekleri kopyalayabilirsiniz.',
    openLiNow: 'Şimdi LinkedIn’e Git',
    close: 'Kapat',
  },
  en: {
    skills: [
      'Koha ILS',
      'Open Source Software',
      'Library Automation',
      'Librarianship',
      'Information Management',
      'Metadata & Cataloging',
    ],
    mediaTitle: (cat) => `KohaCon27 İstanbul Certificate of Participation (${cat})`,
    mediaDesc: (o, v) => `23–27 August 2027 • Rami Library, İstanbul. Official site: ${o} • Verify: ${v}`,
    caption: (cat, v, o, s) =>
      `🎉 Proud to participate as "${cat}" at KohaCon27 İstanbul Conference & Hackfest hosted at Rami Library (23–27 August 2027)!\n\n✅ Verify my certificate: ${v}\n🏛️ Official site: ${o}\n📱 Event app: ${s}\n\n#KohaCon27 #KohaCon27Istanbul #KohaILS #RamiLibrary #OpenSource #Libraries`,
    title: 'Certificate of Attendance (Landscape A4 • TR/EN)',
    subtitle: 'PDF/PNG export, LinkedIn profile credential & Instagram post/story sharing',
    verify: 'Verify',
    savePng: 'Save PNG',
    savePdf: 'Landscape A4 PDF',
    generating: 'Generating...',
    previewBanner:
      'Preview mode: After your QR badge is scanned at check-in, the verification page will display “Verified”.',
    sharePanelTitle: 'Add to LinkedIn Profile & Share on Social Media',
    liAdd: 'Add to LinkedIn',
    liPost: 'Share on LinkedIn',
    igPost: 'Instagram Post (1:1)',
    igStory: 'Instagram Story (9:16)',
    captionLabel: 'Share Caption (auto-copied whenever you tap any share button)',
    copyText: 'Copy Text',
    skillsTitle: 'LinkedIn Skills',
    copyAll: 'Copy All',
    mediaTitleLabel: 'LinkedIn Media & Official Site',
    dlMediaPng: 'Download Media (PNG)',
    verifyLinkBtn: 'Verify Link',
    titleDescBtn: 'Title & Description',
    liHint: 'LinkedIn does not pre-fill Media or Skills via URL; copy them above and paste into the dialog.',
    popupTitle: 'Redirecting to LinkedIn',
    popupOpened: 'LinkedIn opened in a new tab',
    popupManualReady: 'Ready — tap the button below to open LinkedIn',
    popupBlockedHint:
      'If your browser did not open LinkedIn automatically, tap “Open LinkedIn Now” below to continue.',
    popupCountdown: (s) => `Opening automatically in ${s}s…`,
    popupAutoTitle: '✅ Pre-Filled Automatically:',
    popupAutoBody:
      'Certificate name, issuing org (KohaCon27 İstanbul), date (August 2027), credential ID, and verification URL are pre-filled automatically.',
    popupManualTitle: 'ℹ️ Add Manually (Media & Skills):',
    popupManualBody:
      'LinkedIn does not auto-fill Media or Skills via URL. Return to this page anytime to download the certificate PNG and copy suggested skills below.',
    openLiNow: 'Open LinkedIn Now',
    close: 'Close',
  },
  fr: {
    skills: [
      'Koha ILS',
      'Logiciel libre',
      'Automatisation de bibliothèque',
      'Bibliothéconomie',
      'Gestion de l’information',
      'Métadonnées & Catalogage',
    ],
    mediaTitle: (cat) => `Certificat de participation KohaCon27 İstanbul (${cat})`,
    mediaDesc: (o, v) => `23–27 août 2027 • Bibliothèque Rami, İstanbul. Site officiel : ${o} • Vérifier : ${v}`,
    caption: (cat, v, o, s) =>
      `🎉 Ravi(e) de participer en tant que "${cat}" à KohaCon27 İstanbul à la Bibliothèque Rami (23–27 août 2027) !\n\n✅ Vérifier mon certificat : ${v}\n🏛️ Site officiel : ${o}\n📱 Application : ${s}\n\n#KohaCon27 #KohaCon27Istanbul #KohaILS #RamiLibrary #OpenSource #Bibliothèques`,
    title: 'Certificat de participation (A4 Paysage • TR/EN)',
    subtitle: 'Export PDF/PNG, ajout LinkedIn et partage Instagram',
    verify: 'Vérifier',
    savePng: 'Enregistrer PNG',
    savePdf: 'PDF A4 Paysage',
    generating: 'Génération...',
    previewBanner:
      'Mode aperçu : la vérification affichera « Confirmé » après le scan de votre badge.',
    sharePanelTitle: 'Ajouter sur LinkedIn & Partager sur les réseaux',
    liAdd: 'Ajouter sur LinkedIn',
    liPost: 'Partager sur LinkedIn',
    igPost: 'Post Instagram (1:1)',
    igStory: 'Story Instagram (9:16)',
    captionLabel: 'Texte de partage (copié automatiquement à chaque clic)',
    copyText: 'Copier le texte',
    skillsTitle: 'Compétences LinkedIn (Skills)',
    copyAll: 'Tout copier',
    mediaTitleLabel: 'Média LinkedIn & Site officiel',
    dlMediaPng: 'Télécharger Média (PNG)',
    verifyLinkBtn: 'Lien de vérification',
    titleDescBtn: 'Titre & Description',
    liHint:
      'LinkedIn ne préremplit pas les champs Média et Compétences via URL ; copiez-les ci-dessus et collez-les dans la fenêtre.',
    popupTitle: 'Redirection vers LinkedIn',
    popupOpened: 'LinkedIn ouvert dans un nouvel onglet',
    popupManualReady: 'Prêt — appuyez ci-dessous pour ouvrir LinkedIn',
    popupBlockedHint:
      'Si votre navigateur n’a pas ouvert LinkedIn automatiquement, appuyez sur « Ouvrir LinkedIn maintenant » ci-dessous.',
    popupCountdown: (s) => `Ouverture automatique dans ${s}s…`,
    popupAutoTitle: '✅ Prérempli automatiquement :',
    popupAutoBody:
      'Le nom du certificat, l’organisme (KohaCon27 İstanbul), la date (août 2027), le code et le lien de vérification sont transmis automatiquement.',
    popupManualTitle: 'ℹ️ À ajouter manuellement (Média & Compétences) :',
    popupManualBody:
      'LinkedIn ne remplit pas Média ni Compétences via URL. Revenez sur cette page pour télécharger le PNG et copier les compétences.',
    openLiNow: 'Ouvrir LinkedIn maintenant',
    close: 'Fermer',
  },
  de: {
    skills: [
      'Koha ILS',
      'Open-Source-Software',
      'Bibliotheksautomatisierung',
      'Bibliothekswesen',
      'Informationsmanagement',
      'Metadaten & Katalogisierung',
    ],
    mediaTitle: (cat) => `KohaCon27 İstanbul Teilnahmezertifikat (${cat})`,
    mediaDesc: (o, v) => `23.–27. August 2027 • Rami-Bibliothek, İstanbul. Offizielle Seite: ${o} • Prüfen: ${v}`,
    caption: (cat, v, o, s) =>
      `🎉 Ich nehme als "${cat}" an der KohaCon27 İstanbul Konferenz & Hackfest in der Rami-Bibliothek (23.–27. August 2027) teil!\n\n✅ Zertifikat prüfen: ${v}\n🏛️ Offizielle Website: ${o}\n📱 Event-App: ${s}\n\n#KohaCon27 #KohaCon27Istanbul #KohaILS #RamiLibrary #OpenSource #Bibliotheken`,
    title: 'Teilnahmezertifikat (A4 Querformat • TR/EN)',
    subtitle: 'PDF/PNG-Export, LinkedIn-Profil & Instagram-Sharing',
    verify: 'Prüfen',
    savePng: 'PNG speichern',
    savePdf: 'A4 Querformat PDF',
    generating: 'Wird erstellt...',
    previewBanner:
      'Vorschaumodus: Nach dem Scan Ihres Ausweises wird auf der Prüfseite „Bestätigt“ angezeigt.',
    sharePanelTitle: 'Zu LinkedIn hinzufügen & auf Social Media teilen',
    liAdd: 'Zu LinkedIn hinzufügen',
    liPost: 'Auf LinkedIn teilen',
    igPost: 'Instagram-Post (1:1)',
    igStory: 'Instagram-Story (9:16)',
    captionLabel: 'Beitragstext (wird beim Klick automatisch kopiert)',
    copyText: 'Text kopieren',
    skillsTitle: 'LinkedIn-Kenntnisse (Skills)',
    copyAll: 'Alle kopieren',
    mediaTitleLabel: 'LinkedIn-Medien & Offizielle Website',
    dlMediaPng: 'Medienbild (PNG)',
    verifyLinkBtn: 'Prüflink',
    titleDescBtn: 'Titel & Beschreibung',
    liHint:
      'LinkedIn füllt Medien und Kenntnisse nicht per URL aus; kopieren Sie sie oben und fügen Sie sie im Dialog ein.',
    popupTitle: 'Weiterleitung zu LinkedIn',
    popupOpened: 'LinkedIn in neuem Tab geöffnet',
    popupManualReady: 'Bereit — unten tippen, um LinkedIn zu öffnen',
    popupBlockedHint:
      'Falls Ihr Browser LinkedIn nicht automatisch geöffnet hat, tippen Sie unten auf „Jetzt LinkedIn öffnen“.',
    popupCountdown: (s) => `Automatische Öffnung in ${s} Sek.…`,
    popupAutoTitle: '✅ Automatisch ausgefüllt:',
    popupAutoBody:
      'Zertifikatsname, Aussteller (KohaCon27 İstanbul), Datum (August 2027), Code und Prüflink werden automatisch übertragen.',
    popupManualTitle: 'ℹ️ Manuell hinzufügen (Medien & Kenntnisse):',
    popupManualBody:
      'LinkedIn füllt Medien und Kenntnisse nicht per URL aus. Kehren Sie jederzeit zurück, um das PNG zu laden und Kenntnisse zu kopieren.',
    openLiNow: 'Jetzt LinkedIn öffnen',
    close: 'Schließen',
  },
  mi: {
    skills: [
      'Koha ILS',
      'Pūmanawa Puna Tuwhera',
      'Aunoa Whare Pukapuka',
      'Mātauranga Whare Pukapuka',
      'Whakahaere Mōhiohio',
      'Raraunga & Kātara',
    ],
    mediaTitle: (cat) => `Tiwhikete Whakauru KohaCon27 İstanbul (${cat})`,
    mediaDesc: (o, v) => `23–27 Ākuhata 2027 • Whare Pukapuka o Rami, İstanbul. Pae whaimana: ${o} • Manatoko: ${v}`,
    caption: (cat, v, o, s) =>
      `🎉 E hari ana ki te whai wāhi hei "${cat}" ki KohaCon27 İstanbul i te Whare Pukapuka o Rami (23–27 Ākuhata 2027)!\n\n✅ Manatoko tōku tiwhikete: ${v}\n🏛️ Pae whaimana: ${o}\n📱 Taupānga: ${s}\n\n#KohaCon27 #KohaCon27Istanbul #KohaILS #RamiLibrary #OpenSource #Libraries`,
    title: 'Tiwhikete Whakauru (A4 Whakapae • TR/EN)',
    subtitle: 'PDF/PNG, LinkedIn me Instagram',
    verify: 'Manatoko',
    savePng: 'Tiaki PNG',
    savePdf: 'PDF A4 Whakapae',
    generating: 'E waihanga ana...',
    previewBanner:
      'Aratau arokite: ka whakaatuhia «Kua Whakaaetia» i muri i te karapa o tō kāri.',
    sharePanelTitle: 'Tāpiri ki LinkedIn & Tohatoha',
    liAdd: 'Tāpiri ki LinkedIn',
    liPost: 'Tohatoha ki LinkedIn',
    igPost: 'Pou Instagram (1:1)',
    igStory: 'Kōrero Instagram (9:16)',
    captionLabel: 'Kupu tohatoha (ka tāruatia aunoatia ina pāwhiria)',
    copyText: 'Tārua Kupu',
    skillsTitle: 'Ngā Pūkenga LinkedIn (Skills)',
    copyAll: 'Tārua Katoa',
    mediaTitleLabel: 'Pāpāho LinkedIn & Pae Whaimana',
    dlMediaPng: 'Tikiake PNG',
    verifyLinkBtn: 'Hononga Manatoko',
    titleDescBtn: 'Taitara & Whakaahuatanga',
    liHint:
      'Kāore a LinkedIn e whakakī aunoa i te Pāpāho me ngā Pūkenga mā te URL; tāruatia i runga nei.',
    popupTitle: 'E whakawhiti ana ki LinkedIn',
    popupOpened: 'Kua huakina a LinkedIn i tētahi ripa hou',
    popupManualReady: 'Kua rite — pāwhiritia te pātene i raro hei huaki i a LinkedIn',
    popupBlockedHint:
      'Ki te kore tō pūtirotiro e huaki aunoa i a LinkedIn, pāwhiritia « Huaki LinkedIn Ināianei » i raro nei.',
    popupCountdown: (s) => `Ka huaki aunoa i roto i te ${s} hēkona…`,
    popupAutoTitle: '✅ Kua whakakīa aunoatia:',
    popupAutoBody:
      'Ko te ingoa tiwhikete, te whakahaere (KohaCon27 İstanbul), te rā (Ākuhata 2027), te waehere me te hononga manatoko ka whakakīa aunoatia.',
    popupManualTitle: 'ℹ️ Tāpiri ā-ringa (Pāpāho & Pūkenga):',
    popupManualBody:
      'Kāore a LinkedIn e whakakī aunoa i te Pāpāho me ngā Pūkenga. Hoki mai ki konei hei tikiake PNG me te tārua pūkenga.',
    openLiNow: 'Huaki LinkedIn Ināianei',
    close: 'Kati',
  },
};

export const CertificateModal: React.FC<CertificateModalProps> = ({
  badge,
  lang,
  hasCheckIn,
  onClose,
}) => {
  const c = CERT_I18N[lang] || CERT_I18N.en;
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const verifyUrl = `https://kohacon27.cloud.run/verify?code=${encodeURIComponent(badge.regId)}`;
  const siteUrl = 'https://kohacon27.cloud.run';
  const officialSiteUrl = 'https://kohacon27.ktb.gov.tr/';

  const linkedInSkills = c.skills;
  const mediaTitle = c.mediaTitle(badge.badgeCategory);
  const mediaDesc = c.mediaDesc(officialSiteUrl, verifyUrl);

  const defaultCaption = useMemo(
    () => c.caption(badge.badgeCategory, verifyUrl, officialSiteUrl, siteUrl),
    [c, badge.badgeCategory, verifyUrl]
  );

  const [caption, setCaption] = useState(defaultCaption);
  const [copiedNotice, setCopiedNotice] = useState<string>('');
  const [busyFormat, setBusyFormat] = useState<'post' | 'story' | null>(null);
  const [busyPng, setBusyPng] = useState(false);
  const [linkedInGuideOpen, setLinkedInGuideOpen] = useState(false);
  const [redirectSec, setRedirectSec] = useState<number>(2);
  const [redirectDone, setRedirectDone] = useState(false);
  const [redirectManual, setRedirectManual] = useState(false);
  const redirectTimerRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);

  const clearRedirectTimers = () => {
    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearRedirectTimers();
  }, []);

  useEffect(() => {
    setCaption(defaultCaption);
  }, [defaultCaption]);

  useEffect(() => {
    if (!qrCanvasRef.current) return;
    QRCode.toCanvas(qrCanvasRef.current, verifyUrl, {
      width: 112,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    }).catch(() => {});
  }, [verifyUrl]);

  const flashNotice = (msg: string) => {
    setCopiedNotice(msg);
    window.setTimeout(() => setCopiedNotice(''), 4200);
  };

  // Official LinkedIn "Add to Profile — Licenses & Certifications" deep link
  const linkedInProfileUrl = useMemo(() => {
    const params = new URLSearchParams({
      startTask: 'CERTIFICATION_NAME',
      name: `KohaCon27 İstanbul — Certificate of Participation (${badge.badgeCategory})`,
      organizationName: 'KohaCon27 İstanbul',
      issueYear: '2027',
      issueMonth: '8',
      certUrl: verifyUrl,
      certId: badge.regId,
    });
    return `https://www.linkedin.com/profile/add?${params.toString()}`;
  }, [badge.badgeCategory, badge.regId, verifyUrl]);

  const handleCopyOnly = async () => {
    await copyText(caption);
    const msgs: Record<Lang, string> = {
      tr: 'Paylaşım metni kopyalandı!',
      en: 'Share caption copied!',
      fr: 'Texte de partage copié !',
      de: 'Beitragstext kopiert!',
      mi: 'Kua tāruatia te kupu tohatoha!',
    };
    flashNotice(msgs[lang] || msgs.en);
  };

  const handleDownloadCertificatePng = async () => {
    setBusyPng(true);
    try {
      const blob = await renderLandscapeCertificatePng(badge, verifyUrl);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kohacon27-sertifika-${badge.regId}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      const ok: Record<Lang, string> = {
        tr: 'Yatay A4 sertifika PNG olarak indirildi (2970×2100).',
        en: 'Landscape A4 certificate downloaded as PNG (2970×2100).',
        fr: 'Certificat A4 paysage téléchargé en PNG (2970×2100).',
        de: 'A4-Querformat-Zertifikat als PNG heruntergeladen (2970×2100).',
        mi: 'Kua tikiakehia te tiwhikete A4 PNG (2970×2100).',
      };
      flashNotice(ok[lang] || ok.en);
    } catch {
      const err: Record<Lang, string> = {
        tr: 'PNG sertifika oluşturulamadı.',
        en: 'Could not generate PNG certificate.',
        fr: 'Impossible de générer le certificat PNG.',
        de: 'PNG-Zertifikat konnte nicht erstellt werden.',
        mi: 'Kāore i taea te waihanga i te PNG.',
      };
      flashNotice(err[lang] || err.en);
    } finally {
      setBusyPng(false);
    }
  };

  const handleLinkedInProfile = async () => {
    clearRedirectTimers();
    await copyText(caption);
    setRedirectSec(2);
    setRedirectDone(false);
    setRedirectManual(false);
    setLinkedInGuideOpen(true);

    countdownIntervalRef.current = window.setInterval(() => {
      setRedirectSec((prev) => Math.max(0, prev - 1));
    }, 1000);

    redirectTimerRef.current = window.setTimeout(() => {
      clearRedirectTimers();
      setRedirectSec(0);
      const opened = window.open(linkedInProfileUrl, '_blank', 'noopener,noreferrer');
      if (opened) {
        setRedirectDone(true);
        setRedirectManual(false);
      } else {
        setRedirectDone(false);
        setRedirectManual(true);
      }
    }, 2000);
  };

  const handleLinkedInPost = async () => {
    await copyText(caption);
    const msgs: Record<Lang, string> = {
      tr: 'Paylaşım metni kopyalandı! LinkedIn gönderisine yapıştırabilirsiniz.',
      en: 'Caption copied! Paste it into your LinkedIn post.',
      fr: 'Texte copié ! Collez-le dans votre post LinkedIn.',
      de: 'Text kopiert! In Ihren LinkedIn-Beitrag einfügen.',
      mi: 'Kua tāruatia te kupu! Whakapiri ki tō pou LinkedIn.',
    };
    flashNotice(msgs[lang] || msgs.en);
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verifyUrl)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleInstagramShare = async (format: 'post' | 'story') => {
    setBusyFormat(format);
    try {
      await copyText(caption);
      const blob = await renderSocialCardBlob(format, badge, verifyUrl);
      const filename =
        format === 'story'
          ? `kohacon27-instagram-hikaye-${badge.regId}.png`
          : `kohacon27-instagram-gonderi-${badge.regId}.png`;
      const file = new File([blob], filename, { type: 'image/png' });

      const navShare = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (navigator.share && navShare.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'KohaCon27 İstanbul',
            text: caption,
          });
          const shared: Record<Lang, string> = {
            tr: 'Paylaşım metni kopyalandı ve paylaşım menüsü açıldı!',
            en: 'Caption copied and share sheet opened!',
            fr: 'Texte copié et menu de partage ouvert !',
            de: 'Text kopiert und Teilen-Menü geöffnet!',
            mi: 'Kua tāruatia te kupu, kua huaki te tahua tohatoha!',
          };
          flashNotice(shared[lang] || shared.en);
          return;
        } catch {
          // user cancelled or fallback to download below
        }
      }

      // Desktop / fallback: download PNG automatically
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      const label = format === 'story' ? c.igStory : c.igPost;
      const dlMsgs: Record<Lang, string> = {
        tr: `${label} indirildi ve paylaşım metni panoya kopyalandı!`,
        en: `${label} downloaded and caption copied!`,
        fr: `${label} téléchargé et texte copié !`,
        de: `${label} heruntergeladen und Text kopiert!`,
        mi: `Kua tikiakehia ${label}, kua tāruatia te kupu!`,
      };
      flashNotice(dlMsgs[lang] || dlMsgs.en);
    } catch {
      const err: Record<Lang, string> = {
        tr: 'Görsel oluşturulamadı, lütfen tekrar deneyin.',
        en: 'Could not generate image, please try again.',
        fr: 'Impossible de générer l’image, veuillez réessayer.',
        de: 'Bild konnte nicht erstellt werden, bitte erneut versuchen.',
        mi: 'Kāore i taea te waihanga i te whakaahua.',
      };
      flashNotice(err[lang] || err.en);
    } finally {
      setBusyFormat(null);
    }
  };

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
                {c.title}
              </h3>
              <p className="text-[10px] text-slate-500">
                {c.subtitle}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/verify?code=${encodeURIComponent(badge.regId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {c.verify}
            </a>
            <button
              type="button"
              disabled={busyPng}
              onClick={() => void handleDownloadCertificatePng()}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              {busyPng ? c.generating : c.savePng}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              {c.savePdf}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700"
              aria-label={c.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Preview + Social Sharing wrapper */}
        <div className="p-4 sm:p-6 overflow-auto bg-stone-100 flex-1 flex flex-col items-center gap-4">
          {!hasCheckIn && (
            <p className="w-full max-w-[960px] px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold print:hidden">
              {c.previewBanner}
            </p>
          )}

          {/* Landscape A4 Sheet (297:210 ratio on sm+ and print; unclipped vertical card on narrow mobile) */}
          <div
            id="kc27-certificate-print"
            className="light-surface w-full max-w-[960px] sm:aspect-[297/210] sm:overflow-hidden print:aspect-[297/210] print:overflow-hidden bg-white text-slate-900 shadow-lg rounded-lg relative flex flex-col justify-between shrink-0 p-3 sm:p-4 md:p-[22px] print:p-[22px]"
            style={{
              backgroundColor: '#ffffff',
              color: '#0f172a',
            }}
          >
            {/* Outer crimson double border frame */}
            <div
              className="w-full sm:h-full print:h-full flex flex-col justify-between gap-3 sm:gap-2 md:gap-0 px-4 py-5 sm:px-7 sm:py-5 md:px-10 md:py-6 lg:px-12 lg:py-8 print:px-12 print:py-8 relative"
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
                className="absolute top-3 left-3 w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 print:w-6 print:h-6 border-t-4 border-l-4"
                style={{ borderColor: '#E00000' }}
              />
              <span
                aria-hidden
                className="absolute top-3 right-3 w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 print:w-6 print:h-6 border-t-4 border-r-4"
                style={{ borderColor: '#E00000' }}
              />
              <span
                aria-hidden
                className="absolute bottom-3 left-3 w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 print:w-6 print:h-6 border-b-4 border-l-4"
                style={{ borderColor: '#E00000' }}
              />
              <span
                aria-hidden
                className="absolute bottom-3 right-3 w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 print:w-6 print:h-6 border-b-4 border-r-4"
                style={{ borderColor: '#E00000' }}
              />

              {/* Top Header */}
              <div className="flex flex-col items-center text-center gap-1.5 sm:gap-2">
                <img
                  src="/kohacon27-header-logo.png"
                  alt="KohaCon27 İstanbul"
                  className="h-10 sm:h-11 md:h-14 lg:h-16 print:h-16 w-auto object-contain"
                />
                <div className="space-y-0.5">
                  <p
                    className="text-[9px] sm:text-[10px] md:text-[11px] print:text-[11px] font-extrabold uppercase tracking-[0.14em] sm:tracking-[0.22em] md:tracking-[0.26em] print:tracking-[0.26em]"
                    style={{ color: '#E00000' }}
                  >
                    Katılım Sertifikası • Certificate of Participation
                  </p>
                  <p className="text-[10px] md:text-[11px] print:text-[11px] font-semibold text-slate-600">
                    23–27 Ağustos / August 2027 &nbsp;•&nbsp; Rami Kütüphanesi / Rami Library, İstanbul
                  </p>
                </div>
              </div>

              {/* Center Recipient & Bilingual Statement */}
              <div className="text-center space-y-2 md:space-y-3 print:space-y-3 my-auto py-2.5 sm:py-2 md:py-3 print:py-3 border-y border-stone-200">
                <p className="text-[10px] md:text-[11px] print:text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.2em] font-semibold text-slate-500">
                  Bu belge ile / This certifies that
                </p>

                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl print:text-4xl font-extrabold tracking-tight text-slate-900 break-words">
                  {badge.name}
                </h2>

                {(badge.org || badge.country) && (
                  <p className="text-xs sm:text-sm md:text-base print:text-base font-semibold text-slate-700">
                    {[badge.org, badge.country].filter(Boolean).join(' • ')}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 md:gap-4 pt-1 sm:pt-1.5 md:pt-2 max-w-3xl mx-auto text-[11px] sm:text-[10px] md:text-xs print:text-xs leading-relaxed text-slate-700">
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
              <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-3 sm:gap-3 md:gap-4 pt-2">
                <div className="flex items-center gap-2.5 sm:gap-3 text-left">
                  <div className="p-1.5 bg-white border border-stone-300 rounded-md shrink-0">
                    <canvas
                      ref={qrCanvasRef}
                      className="w-[64px] h-[64px] md:w-[74px] md:h-[74px] print:w-[74px] print:h-[74px]"
                    />
                  </div>
                  <div className="space-y-0.5 text-[10px] text-slate-600 leading-tight">
                    <p className="font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" style={{ color: '#059669' }} />
                      Doğrulama / Verification
                    </p>
                    <p className="font-mono font-bold text-xs" style={{ color: '#E00000' }}>
                      {badge.regId}
                    </p>
                    <p className="text-[9px] text-slate-500">kohacon27.cloud.run/verify</p>
                    <p className="text-[9px] text-slate-400">
                      QR kodu okutarak doğrulayın / Scan QR to verify
                    </p>
                  </div>
                </div>

                <div
                  className="hidden sm:flex print:flex flex-col items-center justify-center w-16 h-16 md:w-20 md:h-20 print:w-20 print:h-20 rounded-full border-2 text-center shrink-0"
                  style={{
                    borderColor: '#E00000',
                    backgroundColor: 'rgba(224, 0, 0, 0.04)',
                    color: '#E00000',
                  }}
                >
                  <Award className="w-4 h-4 md:w-5 md:h-5 print:w-5 print:h-5" />
                  <span className="text-[7px] md:text-[8px] print:text-[8px] font-extrabold uppercase tracking-wider leading-tight mt-0.5">
                    KohaCon27
                    <br />
                    İstanbul
                  </span>
                </div>

                <div className="text-center sm:text-right space-y-0.5 sm:space-y-1 sm:min-w-[150px] md:min-w-[180px] print:min-w-[180px]">
                  <div className="w-40 md:w-44 print:w-44 mx-auto sm:ml-auto sm:mr-0 border-b border-slate-400 pb-1">
                    <p className="text-xs font-extrabold italic text-slate-800">
                      KohaCon27 İstanbul
                    </p>
                  </div>
                  <p className="text-[11px] font-bold text-slate-900">Düzenleme Kurulu</p>
                  <p className="text-[10px] text-slate-500">Organizing Committee</p>
                </div>
              </div>
            </div>
          </div>

          {/* LinkedIn & Instagram Sharing Panel (hidden in PDF print) */}
          <div className="w-full max-w-[960px] bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm space-y-3 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-koha-600" />
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                  {c.sharePanelTitle}
                </h4>
              </div>
              {copiedNotice && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                  <Check className="w-3.5 h-3.5" />
                  {copiedNotice}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => void handleLinkedInProfile()}
                className="px-3.5 py-2.5 rounded-xl bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
              >
                <Linkedin className="w-4 h-4 shrink-0" />
                {c.liAdd}
              </button>

              <button
                type="button"
                onClick={() => void handleLinkedInPost()}
                className="px-3.5 py-2.5 rounded-xl bg-[#0A66C2]/10 hover:bg-[#0A66C2]/20 dark:bg-sky-500/15 dark:hover:bg-sky-500/25 text-[#0A66C2] dark:text-sky-300 border border-[#0A66C2]/30 dark:border-sky-400/40 text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                {c.liPost}
              </button>

              <button
                type="button"
                disabled={busyFormat !== null}
                onClick={() => void handleInstagramShare('post')}
                className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 hover:opacity-95 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
              >
                <Instagram className="w-4 h-4 shrink-0" />
                {busyFormat === 'post' ? c.generating : c.igPost}
              </button>

              <button
                type="button"
                disabled={busyFormat !== null}
                onClick={() => void handleInstagramShare('story')}
                className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-rose-600 to-orange-500 hover:opacity-95 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
              >
                <Instagram className="w-4 h-4 shrink-0" />
                {busyFormat === 'story' ? c.generating : c.igStory}
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-600">
                  {c.captionLabel}
                </label>
                <button
                  type="button"
                  onClick={() => void handleCopyOnly()}
                  className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 transition"
                >
                  <Copy className="w-3 h-3" />
                  {c.copyText}
                </button>
              </div>
              <textarea
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-koha-500"
              />
            </div>

            {/* LinkedIn Skills & Media quick-copy helper */}
            <div className="pt-3 border-t border-stone-200 grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Skills */}
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-extrabold text-slate-800">
                    {c.skillsTitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void copyText(linkedInSkills.join(', '));
                      flashNotice(c.copyAll);
                    }}
                    className="px-2 py-0.5 rounded-md bg-white border border-stone-200 hover:bg-stone-100 text-[10px] font-bold text-slate-700 inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    {c.copyAll}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {linkedInSkills.map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => {
                        void copyText(sk);
                        flashNotice(`“${sk}” ✓`);
                      }}
                      className="px-2 py-1 rounded-full bg-white hover:bg-[#0A66C2]/10 border border-stone-200 hover:border-[#0A66C2]/40 text-[10px] font-semibold text-slate-700 hover:text-[#0A66C2] dark:hover:text-sky-300 transition"
                    >
                      + {sk}
                    </button>
                  ))}
                </div>
              </div>

              {/* Media */}
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <p className="text-[11px] font-extrabold text-slate-800">
                  {c.mediaTitleLabel}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={busyPng}
                    onClick={() => void handleDownloadCertificatePng()}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-stone-100 disabled:opacity-60 border border-stone-200 text-[10px] font-bold text-slate-800 inline-flex items-center gap-1"
                  >
                    <Download className="w-3 h-3 text-koha-600" />
                    {busyPng ? c.generating : c.dlMediaPng}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void copyText(verifyUrl);
                      flashNotice(`${c.verifyLinkBtn} ✓`);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-[10px] font-bold text-slate-800 inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3 text-emerald-600" />
                    {c.verifyLinkBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void copyText(`${mediaTitle}\n${mediaDesc}`);
                      flashNotice(`${c.titleDescBtn} ✓`);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-[10px] font-bold text-slate-800 inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3 text-[#0A66C2] dark:text-sky-400" />
                    {c.titleDescBtn}
                  </button>
                  <a
                    href={officialSiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-koha-50 hover:bg-koha-100 dark:hover:bg-red-900/40 border border-koha-200 text-[10px] font-bold text-koha-700 inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                    kohacon27.ktb.gov.tr
                  </a>
                </div>
                <p className="text-[10px] text-slate-500 leading-snug">
                  {c.liHint}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LinkedIn 2-Second Info & Auto-Redirect Pop-up */}
      {linkedInGuideOpen && (
        <div
          onClick={() => {
            clearRedirectTimers();
            setLinkedInGuideOpen(false);
          }}
          className="fixed inset-0 z-[95] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 print:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-stone-200 shadow-2xl max-w-md w-full p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#0A66C2] text-white flex items-center justify-center shrink-0">
                  <Linkedin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    {c.popupTitle}
                  </h4>
                  <p className="text-[11px] font-bold text-[#0A66C2] dark:text-sky-400">
                    {redirectDone
                      ? c.popupOpened
                      : redirectManual
                      ? c.popupManualReady
                      : c.popupCountdown(redirectSec)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearRedirectTimers();
                  setLinkedInGuideOpen(false);
                }}
                className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700"
                aria-label={c.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
              {redirectManual && (
                <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-700/60 text-sky-900 dark:text-sky-200">
                  <p className="text-[11px] font-semibold">{c.popupBlockedHint}</p>
                </div>
              )}

              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/50 text-emerald-800 dark:text-emerald-200">
                <p className="font-bold">{c.popupAutoTitle}</p>
                <p className="text-[11px] mt-0.5">{c.popupAutoBody}</p>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/50 text-amber-800 dark:text-amber-200">
                <p className="font-bold">{c.popupManualTitle}</p>
                <p className="text-[11px] mt-0.5">{c.popupManualBody}</p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {linkedInSkills.slice(0, 4).map((sk) => (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => {
                      void copyText(sk);
                      flashNotice(`“${sk}” ✓`);
                    }}
                    className="px-2 py-1 rounded-full bg-stone-100 hover:bg-[#0A66C2]/10 border border-stone-200 text-[10px] font-semibold text-slate-700"
                  >
                    + {sk}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={linkedInProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  clearRedirectTimers();
                  setRedirectManual(false);
                  setRedirectDone(true);
                }}
                className={`flex-1 min-w-[140px] py-2.5 rounded-xl bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                  redirectManual
                    ? 'ring-2 ring-[#0A66C2]/50 ring-offset-2 dark:ring-sky-400/60 dark:ring-offset-slate-900 shadow-md'
                    : ''
                }`}
              >
                <Linkedin className="w-4 h-4" />
                {c.openLiNow}
              </a>
              <button
                type="button"
                disabled={busyPng}
                onClick={() => void handleDownloadCertificatePng()}
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                PNG
              </button>
              <button
                type="button"
                onClick={() => {
                  clearRedirectTimers();
                  setLinkedInGuideOpen(false);
                }}
                className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 text-xs font-bold"
              >
                {c.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
