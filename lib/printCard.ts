import { Student } from './supabase';

export function printStudentCard(student: Student) {
  const printWindow = window.open('', '_blank', 'width=500,height=360');
  if (!printWindow) {
    alert('กรุณาอนุญาต Pop-up เพื่อพิมพ์บัตรนักเรียน');
    return;
  }

  const paddedSid = String(student.sid).padStart(4, '0');
  const phoneText = student.phone?.trim() || '-';
  const photoHtml = student.image
    ? `<img src="${student.image}" alt="${escapeHtml(student.sname)}" class="photo" />`
    : `<div class="photo-placeholder">ไม่มีรูปภาพ</div>`;

  const html = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <title>บัตรนักเรียน - ${escapeHtml(student.sname)}</title>
  <style>
    @page {
      size: 85.6mm 53.98mm;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: 'Sarabun', 'Segoe UI', Tahoma, sans-serif;
      background: #e5e7eb;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
    }
    @media print {
      body {
        background: none;
        min-height: auto;
        display: block;
      }
    }
    .card {
      width: 85.6mm;
      height: 53.98mm;
      background-color: #f8fafc;
      background-image:
        linear-gradient(to right, rgba(15, 23, 42, 0.04) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(15, 23, 42, 0.04) 1px, transparent 1px);
      background-size: 4mm 4mm;
      border-radius: 2.5mm;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      position: relative;
      border: 0.3mm solid #334155;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }
    @media print {
      .card {
        box-shadow: none;
        border: none;
        border-radius: 0;
      }
    }
    .header {
      background: repeating-linear-gradient(
        45deg,
        #18181b,
        #18181b 2px,
        #27272a 2px,
        #27272a 4px
      );
      color: #ffffff;
      padding: 2.2mm 4mm;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 0.6mm solid #09090b;
    }
    .header-title {
      font-size: 11pt;
      font-weight: 700;
      letter-spacing: 0.2px;
    }
    .header-sub {
      font-size: 6.5pt;
      font-weight: 600;
      color: #d4d4d8;
      letter-spacing: 0.8px;
    }
    .body {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 3.5mm;
      padding: 2.5mm 4mm;
      position: relative;
      z-index: 1;
    }
    .gear-watermark {
      position: absolute;
      right: 2mm;
      bottom: 1mm;
      width: 22mm;
      height: 22mm;
      opacity: 0.06;
      pointer-events: none;
      z-index: 0;
    }
    .photo-box {
      width: 21mm;
      height: 27mm;
      border: 0.4mm solid #27272a;
      border-radius: 1.2mm;
      overflow: hidden;
      background: #e4e4e7;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .photo {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .photo-placeholder {
      font-size: 7pt;
      color: #71717a;
      text-align: center;
    }
    .info {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 1.8mm;
      z-index: 1;
    }
    .field {
      display: flex;
      flex-direction: column;
    }
    .label {
      font-size: 6.5pt;
      color: #52525b;
      font-weight: 600;
      line-height: 1.1;
    }
    .value {
      font-size: 9pt;
      color: #09090b;
      font-weight: 700;
      line-height: 1.25;
      word-break: break-word;
    }
    .footer-strip {
      height: 3mm;
      background: #18181b;
      border-top: 0.4mm solid #3f3f46;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="header-title">วิทยาลัยเทคนิคระยอง</div>
      <div class="header-sub">STUDENT ID CARD</div>
    </div>
    <div class="body">
      <svg class="gear-watermark" viewBox="0 0 24 24" fill="#09090b">
        <path d="M12 15.5A3.5 3.5 0 0 1 8.5 12 3.5 3.5 0 0 1 12 8.5a3.5 3.5 0 0 1 3.5 3.5 3.5 3.5 0 0 1-3.5 3.5m7.43-2.53c.04-.32.07-.64.07-.97s-.03-.66-.07-1l2.11-1.63c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.31-.61-.22l-2.49 1c-.52-.39-1.06-.73-1.69-.98l-.37-2.65A.506.506 0 0 0 14 2h-4c-.25 0-.46.18-.5.42l-.37 2.65c-.63.25-1.17.59-1.69.98l-2.49-1c-.22-.09-.49 0-.61.22l-2 3.46c-.13.22-.07.49.12.64L4.57 11c-.04.34-.07.67-.07 1s.03.65.07.97l-2.11 1.66c-.19.15-.25.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1.01c.52.4 1.06.74 1.69.99l.37 2.65c.04.24.25.42.5.42h4c.25 0 .46-.18.5-.42l.37-2.65c.63-.26 1.17-.59 1.69-.99l2.49 1.01c.22.08.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.66Z"/>
      </svg>
      <div class="photo-box">
        ${photoHtml}
      </div>
      <div class="info">
        <div class="field">
          <span class="label">รหัสนักเรียน</span>
          <span class="value">${paddedSid}</span>
        </div>
        <div class="field">
          <span class="label">ชื่อ - สกุล</span>
          <span class="value">${escapeHtml(student.sname)}</span>
        </div>
        <div class="field">
          <span class="label">เบอร์โทร</span>
          <span class="value">${escapeHtml(phoneText)}</span>
        </div>
      </div>
    </div>
    <div class="footer-strip"></div>
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 250);
    };
  </script>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
