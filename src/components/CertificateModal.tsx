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

export const CertificateModal: React.FC<CertificateModalProps> = ({
  badge,
  lang,
  hasCheckIn,
  onClose,
}) => {
  const isTr = lang === 'tr';
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const verifyUrl = `https://kohacon27.cloud.run/verify?code=${encodeURIComponent(badge.regId)}`;
  const siteUrl = 'https://kohacon27.cloud.run';
  const officialSiteUrl = 'https://kohacon27.ktb.gov.tr/';

  const linkedInSkills = useMemo(
    () =>
      isTr
        ? [
            'Koha ILS',
            'Açık Kaynak Yazılım',
            'Kütüphane Otomasyonu',
            'Kütüphanecilik',
            'Bilgi ve Belge Yönetimi',
            'Kataloglama ve Üstveri',
          ]
        : [
            'Koha ILS',
            'Open Source Software',
            'Library Automation',
            'Librarianship',
            'Information Management',
            'Metadata & Cataloging',
          ],
    [isTr]
  );

  const mediaTitle = isTr
    ? `KohaCon27 İstanbul Katılım Sertifikası (${badge.badgeCategory})`
    : `KohaCon27 İstanbul Certificate of Participation (${badge.badgeCategory})`;
  const mediaDesc = isTr
    ? `23–27 Ağustos 2027 • Rami Kütüphanesi, İstanbul. Resmi site: ${officialSiteUrl} • Doğrulama: ${verifyUrl}`
    : `23–27 August 2027 • Rami Library, İstanbul. Official site: ${officialSiteUrl} • Verify: ${verifyUrl}`;

  const defaultCaption = useMemo(() => {
    if (isTr) {
      return `🎉 23–27 Ağustos 2027 tarihlerinde Rami Kütüphanesi'nde düzenlenen KohaCon27 İstanbul Konferansı ve Hackfest etkinliklerine "${badge.badgeCategory}" olarak katıldım!\n\n✅ Sertifikamı doğrula: ${verifyUrl}\n🏛️ Resmi site: ${officialSiteUrl}\n📱 Etkinlik uygulaması: ${siteUrl}\n\n#KohaCon27 #KohaCon27Istanbul #KohaILS #RamiKütüphanesi #AçıkKaynak #Kütüphane`;
    }
    return `🎉 Proud to participate as "${badge.badgeCategory}" at KohaCon27 İstanbul Conference & Hackfest hosted at Rami Library (23–27 August 2027)!\n\n✅ Verify my certificate: ${verifyUrl}\n🏛️ Official site: ${officialSiteUrl}\n📱 Event app: ${siteUrl}\n\n#KohaCon27 #KohaCon27Istanbul #KohaILS #RamiLibrary #OpenSource #Libraries`;
  }, [isTr, badge.badgeCategory, verifyUrl]);

  const [caption, setCaption] = useState(defaultCaption);
  const [copiedNotice, setCopiedNotice] = useState<string>('');
  const [busyFormat, setBusyFormat] = useState<'post' | 'story' | null>(null);
  const [busyPng, setBusyPng] = useState(false);
  const [linkedInGuideOpen, setLinkedInGuideOpen] = useState(false);
  const [redirectSec, setRedirectSec] = useState<number>(2);
  const [redirectDone, setRedirectDone] = useState(false);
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
    flashNotice(isTr ? 'Paylaşım metni kopyalandı!' : 'Share caption copied!');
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
      flashNotice(
        isTr
          ? 'Yatay A4 sertifika PNG olarak indirildi (2970×2100).'
          : 'Landscape A4 certificate downloaded as PNG (2970×2100).'
      );
    } catch {
      flashNotice(
        isTr ? 'PNG sertifika oluşturulamadı.' : 'Could not generate PNG certificate.'
      );
    } finally {
      setBusyPng(false);
    }
  };

  const handleLinkedInProfile = async () => {
    clearRedirectTimers();
    await copyText(caption);
    setRedirectSec(2);
    setRedirectDone(false);
    setLinkedInGuideOpen(true);

    countdownIntervalRef.current = window.setInterval(() => {
      setRedirectSec((prev) => Math.max(0, prev - 1));
    }, 1000);

    redirectTimerRef.current = window.setTimeout(() => {
      clearRedirectTimers();
      setRedirectSec(0);
      setRedirectDone(true);
      window.open(linkedInProfileUrl, '_blank', 'noopener,noreferrer');
    }, 2000);
  };

  const handleLinkedInPost = async () => {
    await copyText(caption);
    flashNotice(
      isTr
        ? 'Paylaşım metni kopyalandı! LinkedIn gönderisine yapıştırabilirsiniz.'
        : 'Caption copied! Paste it into your LinkedIn post.'
    );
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
          flashNotice(
            isTr
              ? 'Paylaşım metni kopyalandı ve paylaşım menüsü açıldı!'
              : 'Caption copied and share sheet opened!'
          );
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

      flashNotice(
        isTr
          ? `${format === 'story' ? 'Instagram Hikâye (1080×1920)' : 'Instagram Gönderi (1080×1080)'} indirildi ve paylaşım metni panoya kopyalandı!`
          : `${format === 'story' ? 'Instagram Story (1080×1920)' : 'Instagram Post (1080×1080)'} downloaded and caption copied!`
      );
    } catch {
      flashNotice(
        isTr ? 'Görsel oluşturulamadı, lütfen tekrar deneyin.' : 'Could not generate image, please try again.'
      );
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
                {isTr
                  ? 'Katılım Sertifikası (Yatay A4 • TR/EN)'
                  : 'Certificate of Attendance (Landscape A4 • TR/EN)'}
              </h3>
              <p className="text-[10px] text-slate-500">
                {isTr
                  ? 'PDF çıktı, LinkedIn profil ekleme ve Instagram gönderi/hikâye paylaşımı'
                  : 'PDF export, LinkedIn profile credential & Instagram post/story sharing'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/verify?code=${encodeURIComponent(badge.regId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {isTr ? 'Doğrula' : 'Verify'}
            </a>
            <button
              type="button"
              disabled={busyPng}
              onClick={() => void handleDownloadCertificatePng()}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              {busyPng ? (isTr ? 'Hazırlanıyor...' : 'Generating...') : isTr ? 'PNG İndir' : 'Save PNG'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              {isTr ? 'Yatay A4 PDF' : 'Landscape A4 PDF'}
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

        {/* Preview + Social Sharing wrapper */}
        <div className="p-4 sm:p-6 overflow-auto bg-stone-100 flex-1 flex flex-col items-center gap-4">
          {!hasCheckIn && (
            <p className="w-full max-w-[960px] px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold print:hidden">
              {isTr
                ? 'Önizleme modu: Konferans girişinde QR yaka kartınız okutulduğunda doğrulama sayfasında “Giriş Onaylandı” olarak görünecektir.'
                : 'Preview mode: After your QR badge is scanned at check-in, the verification page will display “Verified”.'}
            </p>
          )}

          {/* Landscape A4 Sheet (297:210 ratio) */}
          <div
            id="kc27-certificate-print"
            className="w-full max-w-[960px] aspect-[297/210] bg-white text-slate-900 shadow-lg rounded-lg overflow-hidden relative flex flex-col justify-between shrink-0"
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
                    <p className="text-[9px] text-slate-500">kohacon27.cloud.run/verify</p>
                    <p className="text-[9px] text-slate-400">
                      QR kodu okutarak doğrulayın / Scan QR to verify
                    </p>
                  </div>
                </div>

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

                <div className="text-right space-y-1 min-w-[180px]">
                  <div className="w-44 ml-auto border-b border-slate-400 pb-1">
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
                  {isTr
                    ? 'LinkedIn Profiline Ekle & Sosyal Medyada Paylaş'
                    : 'Add to LinkedIn Profile & Share on Social Media'}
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
                {isTr ? 'LinkedIn Profiline Ekle' : 'Add to LinkedIn'}
              </button>

              <button
                type="button"
                onClick={() => void handleLinkedInPost()}
                className="px-3.5 py-2.5 rounded-xl bg-[#0A66C2]/10 hover:bg-[#0A66C2]/20 text-[#0A66C2] border border-[#0A66C2]/30 text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                {isTr ? 'LinkedIn’de Paylaş' : 'Share on LinkedIn'}
              </button>

              <button
                type="button"
                disabled={busyFormat !== null}
                onClick={() => void handleInstagramShare('post')}
                className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 hover:opacity-95 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
              >
                <Instagram className="w-4 h-4 shrink-0" />
                {busyFormat === 'post'
                  ? isTr
                    ? 'Hazırlanıyor...'
                    : 'Generating...'
                  : isTr
                  ? 'Instagram Gönderi (1:1)'
                  : 'Instagram Post (1:1)'}
              </button>

              <button
                type="button"
                disabled={busyFormat !== null}
                onClick={() => void handleInstagramShare('story')}
                className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-rose-600 to-orange-500 hover:opacity-95 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
              >
                <Instagram className="w-4 h-4 shrink-0" />
                {busyFormat === 'story'
                  ? isTr
                    ? 'Hazırlanıyor...'
                    : 'Generating...'
                  : isTr
                  ? 'Instagram Hikâye (9:16)'
                  : 'Instagram Story (9:16)'}
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-600">
                  {isTr
                    ? 'Paylaşım Metni (Herhangi bir paylaşım butonuna basınca otomatik kopyalanır)'
                    : 'Share Caption (auto-copied whenever you tap any share button)'}
                </label>
                <button
                  type="button"
                  onClick={() => void handleCopyOnly()}
                  className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 transition"
                >
                  <Copy className="w-3 h-3" />
                  {isTr ? 'Metni Kopyala' : 'Copy Text'}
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
                    {isTr ? 'LinkedIn Yetenekler (Skills)' : 'LinkedIn Skills'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void copyText(linkedInSkills.join(', '));
                      flashNotice(isTr ? 'Tüm yetenekler kopyalandı!' : 'All skills copied!');
                    }}
                    className="px-2 py-0.5 rounded-md bg-white border border-stone-200 hover:bg-stone-100 text-[10px] font-bold text-slate-700 inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    {isTr ? 'Tümünü Kopyala' : 'Copy All'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {linkedInSkills.map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => {
                        void copyText(sk);
                        flashNotice(isTr ? `“${sk}” kopyalandı!` : `Copied “${sk}”!`);
                      }}
                      className="px-2 py-1 rounded-full bg-white hover:bg-[#0A66C2]/10 border border-stone-200 hover:border-[#0A66C2]/40 text-[10px] font-semibold text-slate-700 hover:text-[#0A66C2] transition"
                    >
                      + {sk}
                    </button>
                  ))}
                </div>
              </div>

              {/* Media */}
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <p className="text-[11px] font-extrabold text-slate-800">
                  {isTr ? 'LinkedIn Medya & Resmi Site' : 'LinkedIn Media & Official Site'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleInstagramShare('post')}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-[10px] font-bold text-slate-800 inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3 text-koha-600" />
                    {isTr ? 'Medya Görseli İndir (PNG)' : 'Download Media (PNG)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void copyText(verifyUrl);
                      flashNotice(isTr ? 'Doğrulama linki kopyalandı!' : 'Verification URL copied!');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-[10px] font-bold text-slate-800 inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3 text-emerald-600" />
                    {isTr ? 'Doğrulama Linki' : 'Verify Link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void copyText(`${mediaTitle}\n${mediaDesc}`);
                      flashNotice(isTr ? 'Medya başlık ve açıklaması kopyalandı!' : 'Media title & description copied!');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-[10px] font-bold text-slate-800 inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3 text-[#0A66C2]" />
                    {isTr ? 'Başlık & Açıklama' : 'Title & Description'}
                  </button>
                  <a
                    href={officialSiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-koha-50 hover:bg-koha-100 border border-koha-200 text-[10px] font-bold text-koha-700 inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                    kohacon27.ktb.gov.tr
                  </a>
                </div>
                <p className="text-[10px] text-slate-500 leading-snug">
                  {isTr
                    ? 'LinkedIn güvenlik gereği Medya ve Yetenekler alanlarını URL ile otomatik doldurmaz; yukarıdaki butonlarla kopyalayıp ilgili alana yapıştırabilirsiniz.'
                    : 'LinkedIn does not pre-fill Media or Skills via URL; copy them above and paste into the dialog.'}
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
                    {isTr ? 'LinkedIn’e Yönlendiriliyorsunuz' : 'Redirecting to LinkedIn'}
                  </h4>
                  <p className="text-[11px] font-bold text-[#0A66C2]">
                    {redirectDone
                      ? isTr
                        ? 'LinkedIn yeni sekmede açıldı'
                        : 'LinkedIn opened in a new tab'
                      : isTr
                      ? `${redirectSec} saniye içinde otomatik açılacak…`
                      : `Opening automatically in ${redirectSec}s…`}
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
                aria-label={isTr ? 'Kapat' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                <p className="font-bold">
                  {isTr ? '✅ Otomatik Aktarılan Bilgiler:' : '✅ Pre-Filled Automatically:'}
                </p>
                <p className="text-[11px] mt-0.5">
                  {isTr
                    ? 'Sertifika adı, veren kurum (KohaCon27 İstanbul), tarih (Ağustos 2027), doğrulama kodu ve doğrulama linki LinkedIn’e otomatik aktarılır.'
                    : 'Certificate name, issuing org (KohaCon27 İstanbul), date (August 2027), credential ID, and verification URL are pre-filled automatically.'}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                <p className="font-bold">
                  {isTr ? 'ℹ️ Elle Eklenecek Alanlar (Medya & Yetenekler):' : 'ℹ️ Add Manually (Media & Skills):'}
                </p>
                <p className="text-[11px] mt-0.5">
                  {isTr
                    ? 'LinkedIn, Medya ve Yetenekler alanlarını dış bağlantı ile otomatik doldurmaz. İsterseniz bu sayfaya geri dönüp aşağıdaki butonlarla sertifika görselini indirebilir ve önerilen yetenekleri kopyalayabilirsiniz.'
                    : 'LinkedIn does not auto-fill Media or Skills via URL. Return to this page anytime to download the certificate PNG and copy suggested skills below.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {linkedInSkills.slice(0, 4).map((sk) => (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => {
                      void copyText(sk);
                      flashNotice(isTr ? `“${sk}” kopyalandı!` : `Copied “${sk}”!`);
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
                  setRedirectDone(true);
                }}
                className="flex-1 min-w-[140px] py-2.5 rounded-xl bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
              >
                <Linkedin className="w-4 h-4" />
                {isTr ? 'Şimdi LinkedIn’e Git' : 'Open LinkedIn Now'}
              </a>
              <button
                type="button"
                disabled={busyPng}
                onClick={() => void handleDownloadCertificatePng()}
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5"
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
                {isTr ? 'Kapat' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
