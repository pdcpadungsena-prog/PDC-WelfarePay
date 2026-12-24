/* ============================================================================
   PDC WelfarePay — Quick Fix 2/4: OFFICIAL THAI A4 DOCUMENT ENGINE & SIGNATURE PAD
   ระบบสวัสดิการออมทรัพย์และสินเชื่อครู วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ
   ตำแหน่งไฟล์: วางไว้ในโฟลเดอร์หลักคู่กับ style.css, api.js, index.html

   ส่วนประกอบภายในไฟล์:
   1. Safe Formatters & Thai Baht Text Converter (แปลงตัวเลขเป็นตัวอักษรภาษาไทย)
   2. Loan Calculation Helpers (คำนวณยอดรวมสัญญาสำหรับกู้เพิ่มเติม / ทั่วไป / ฉุกเฉิน)
   3. Template 1A: ใบคำขอกู้ประเภท "กู้เพิ่มเติม" (A4 แนวตั้ง ตรงต้นฉบับแผ่นที่ 1 100%)
   4. Template 1B: ใบคำขอกู้ประเภท "ทั่วไป / ฉุกเฉิน" (A4 แนวตั้ง ตรงต้นฉบับแผ่นที่ 4 100%)
   5. Template 2:  หนังสือสัญญากู้เงิน 7 ข้อ (A4 แนวตั้ง ตรงต้นฉบับแผ่นที่ 2 100%)
   6. Template 3:  หนังสือสัญญาค้ำประกัน 3 ข้อ (A4 แนวตั้ง ตรงต้นฉบับแผ่นที่ 3 100%)
   7. Monthly Report Template: รายงานบัญชีคุม 16 คอลัมน์ A4 แนวนอน (Landscape)
      - ขึ้นหน้าใหม่อัตโนมัติพร้อมหัวตารางซ้ำทุกหน้า ไม่ตัดแถว/ไม่ตัดบล็อกลายเซ็น 3 ระดับ
      - รองรับงวดคร่อมปีอัตโนมัติ (เช่น ลูกหนี้ ธ.ค. 2569 / เจ้าหนี้ ม.ค. 2570)
   8. Historical Closed Period Snapshot Engine (ดูตาราง / พิมพ์ซ้ำ / ส่งออก CSV ย้อนหลัง)
   9. Zoom Wrapper, Dynamic Orientation Print/PDF Engine & HTML5 Digital Signature Pad
   ============================================================================ */

(function (global) {
  'use strict';

  // ชื่อประธานสวัสดิการครูและสถานศึกษาตามแบบฟอร์มต้นฉบับ
  const DEFAULT_CHAIRMAN_NAME = 'นายธิภัทร  สุวานิช';
  const DEFAULT_COLLEGE_NAME = 'วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ';

  // ==========================================================================
  // 0. AUTO-INJECT OFFICIAL A4 STYLESHEET (รองรับทั้ง A4 แนวตั้ง และ A4 แนวนอน)
  // ==========================================================================
  function injectA4Styles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('pdc-a4-official-styles')) return;

    const style = document.createElement('style');
    style.id = 'pdc-a4-official-styles';
    style.textContent = `
      @font-face {
        font-family: 'TH SarabunPSK';
        src: local('TH SarabunPSK'), local('THSarabunPSK'), local('TH Sarabun New'), local('THSarabunNew');
        font-weight: 400;
        font-style: normal;
        size-adjust: 138%;
      }
      @font-face {
        font-family: 'TH SarabunPSK';
        src: local('TH SarabunPSK Bold'), local('THSarabunPSK-Bold'), local('TH Sarabun New Bold'), local('THSarabunNew-Bold');
        font-weight: 700;
        font-style: normal;
        size-adjust: 138%;
      }
      .a4-viewport {
        background: #cbd5e1 !important;
        border-radius: 1.25rem;
        padding: 1.25rem;
        overflow: auto;
        border: 1px solid #94a3b8;
      }
      .a4-scale-container {
        position: relative;
        margin: 0 auto;
      }
      .a4-scale-inner {
        transform-origin: top left !important;
        width: 210mm !important;
      }
      /* เอกสารคำขอกู้/สัญญา (A4 แนวตั้ง พอดี 1 หน้าเป๊ะ) */
      .a4-sheet {
        width: 210mm !important;
        height: 297mm !important;
        min-height: 297mm !important;
        max-height: 297mm !important;
        background: #ffffff !important;
        color: #000000 !important;
        font-family: 'TH SarabunPSK', 'Sarabun', sans-serif !important;
        font-size: 14px !important;
        line-height: 1.52 !important;
        padding: 15mm 18mm 14mm 20mm !important;
        box-shadow: 0 10px 30px rgba(15, 23, 42, 0.18);
        position: relative;
        text-align: left;
        overflow: hidden;
        margin: 0 auto;
        box-sizing: border-box;
      }
      .a4-sheet *,
      .a4-sheet-landscape * {
        box-sizing: border-box;
      }
      /* รายงานตารางบัญชีคุม 16 คอลัมน์ (A4 แนวนอน ขึ้นหน้าใหม่อัตโนมัติไม่ตัดแถว) */
      .a4-sheet-landscape {
        width: 297mm !important;
        min-height: 210mm !important;
        height: auto !important;
        max-height: none !important;
        background: #ffffff !important;
        color: #000000 !important;
        font-family: 'TH SarabunPSK', 'Sarabun', sans-serif !important;
        font-size: 13.5px !important;
        line-height: 1.38 !important;
        padding: 10mm 10mm 12mm 10mm !important;
        box-shadow: 0 10px 30px rgba(15, 23, 42, 0.18);
        position: relative;
        text-align: left;
        overflow: visible !important;
        margin: 0 auto;
        box-sizing: border-box;
      }
      .ledger-print-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12.2px;
        text-align: right;
        font-variant-numeric: tabular-nums;
      }
      .ledger-print-table th,
      .ledger-print-table td {
        border: 1px solid #334155;
        padding: 3px 4.5px;
      }
      .ledger-print-table thead {
        display: table-header-group;
      }
      .ledger-print-table tfoot {
        display: table-row-group;
      }
      .ledger-print-table tr {
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .ledger-report-footer-block {
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .a4-title-center {
        text-align: center !important;
        font-family: 'TH SarabunPSK', 'Sarabun', sans-serif !important;
        font-size: 16.5px !important;
        font-weight: 700 !important;
        line-height: 1.45 !important;
        margin-bottom: 10px;
      }
      .a4-header-right {
        width: 56%;
        margin-left: auto;
        margin-bottom: 12px;
        font-size: 14px;
        line-height: 1.55;
      }
      .a4-flex-row {
        display: flex !important;
        align-items: baseline;
        width: 100%;
        margin-bottom: 4px;
        line-height: 1.5;
        gap: 3px;
      }
      .a4-flex-row.indent {
        padding-left: 1.8cm;
      }
      .a4-nowrap {
        white-space: nowrap;
        flex-shrink: 0;
      }
      .a4-row {
        margin-bottom: 4px;
        line-height: 1.5;
      }
      .a4-indent {
        text-indent: 1.8cm;
      }
      .a4-indent-sm {
        text-indent: 1cm;
      }
      .doc-field {
        position: relative;
        display: inline-block !important;
        border-bottom: none !important;
        padding: 0 5px 2px 5px;
        margin: 0 1px;
        line-height: 1.24;
        min-height: 19px;
        text-align: center !important;
        text-indent: 0 !important;
        vertical-align: baseline;
        color: #000000 !important;
        font-family: 'TH SarabunPSK', 'Sarabun', sans-serif !important;
      }
      .doc-field::after,
      .doc-sig-dots::after,
      .doc-dotted-line::after {
        content: '................................................................................................................................................................................................................................................';
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        overflow: hidden;
        white-space: nowrap;
        font-family: Arial, 'Sarabun', sans-serif !important;
        font-size: 11px !important;
        font-weight: 400 !important;
        line-height: 0.8 !important;
        letter-spacing: 1.4px !important;
        color: #1f2937 !important;
        text-align: left !important;
        text-indent: 0 !important;
        pointer-events: none;
      }
      .doc-field.grow {
        flex: 1 1 0%;
        min-width: 32px;
        text-indent: 0 !important;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .doc-field-bold {
        font-weight: 700 !important;
      }
      .doc-checkbox {
        display: inline-flex !important;
        align-items: center;
        justify-content: center;
        width: 15px;
        height: 15px;
        border: 1.3px solid #000000 !important;
        background: #ffffff;
        vertical-align: middle;
        margin: 0 5px;
        text-indent: 0 !important;
        font-family: Arial, sans-serif;
        font-size: 12px;
        font-weight: 700;
        line-height: 1;
        color: #000000;
        flex-shrink: 0;
      }
      .doc-checkbox.checked::after {
        content: '✓';
      }
      .doc-clause {
        margin-top: 3px;
        margin-bottom: 4px;
        line-height: 1.5;
        text-indent: 1.6cm;
        word-break: break-word;
      }
      .doc-sig-line-wrap {
        display: inline-flex !important;
        flex-direction: column;
        align-items: center;
        position: relative;
        vertical-align: bottom;
        min-width: 165px;
        text-indent: 0 !important;
      }
      .doc-sig-img {
        position: absolute;
        bottom: 2px;
        left: 50%;
        transform: translateX(-50%);
        max-height: 44px;
        max-width: 165px;
        object-fit: contain;
        pointer-events: none;
        z-index: 2;
      }
      .doc-sig-dots {
        position: relative;
        display: inline-block !important;
        width: 100%;
        border-bottom: none !important;
        height: 20px;
      }
      .doc-sig-block-right {
        width: 60%;
        margin-left: auto;
        margin-top: 12px;
        line-height: 1.5;
      }
      .doc-review-split {
        display: grid !important;
        grid-template-columns: 44% 56%;
        gap: 10px;
        align-items: start;
        margin-top: 8px;
      }
      .doc-obligation-list {
        font-size: 13.8px;
        line-height: 1.62;
        padding-top: 2px;
      }
      .doc-committee-sigs {
        font-size: 13.8px;
        line-height: 1.48;
      }
      .doc-committee-sigs .sig-row {
        margin-bottom: 6px;
      }
      .doc-chairman-section {
        margin-top: 14px;
        padding-top: 4px;
        line-height: 1.52;
      }
      .doc-dotted-line {
        position: relative;
        display: block !important;
        width: 100%;
        border-bottom: none !important;
        min-height: 21px;
        padding: 0 6px 2px 6px;
        text-align: center !important;
        text-indent: 0 !important;
        font-family: 'TH SarabunPSK', 'Sarabun', sans-serif !important;
        color: #000000 !important;
      }
      #print-root {
        display: none;
      }
      @media print {
        .no-print { display: none !important; }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          width: auto !important;
          height: auto !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #print-root { display: block !important; }
        #print-root .a4-sheet {
          box-shadow: none !important;
          margin: 0 !important;
          page-break-after: always;
          break-after: page;
        }
        #print-root .a4-sheet:last-child {
          page-break-after: auto;
          break-after: auto;
        }
        #print-root .a4-sheet-landscape {
          width: 100% !important;
          min-height: 0 !important;
          height: auto !important;
          max-height: none !important;
          padding: 0 !important;
          box-shadow: none !important;
          margin: 0 !important;
          overflow: visible !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * สลับทิศทางกระดาษ @page แบบไดนามิกก่อนสั่งพิมพ์
   * - 'portrait': สำหรับใบคำขอกู้, หนังสือสัญญากู้เงิน, หนังสือสัญญาค้ำประกัน
   * - 'landscape': สำหรับรายงานตารางบัญชีคุม 16 คอลัมน์ (เว้นขอบ 8mm ทุกด้านเพื่อขึ้นหน้าใหม่อัตโนมัติ)
   */
  function setPrintOrientation(mode = 'portrait') {
    if (typeof document === 'undefined' || !document.head) return;
    let el = document.getElementById('pdc-print-page-rule');
    if (!el) {
      el = document.createElement('style');
      el.id = 'pdc-print-page-rule';
      document.head.appendChild(el);
    }
    if (mode === 'landscape') {
      el.textContent = '@page { size: A4 landscape; margin: 8mm; }';
    } else {
      el.textContent = '@page { size: A4 portrait; margin: 0; }';
    }
  }

  if (typeof document !== 'undefined') {
    if (document.head) {
      injectA4Styles();
      setPrintOrientation('portrait');
    } else {
      document.addEventListener('DOMContentLoaded', () => {
        injectA4Styles();
        setPrintOrientation('portrait');
      });
    }
  }

  // ==========================================================================
  // 1. SAFE FORMATTERS & THAI BAHT TEXT CONVERTER
  // ==========================================================================
  function esc(str) {
    if (global.PDC && typeof global.PDC.esc === 'function') {
      return global.PDC.esc(str);
    }
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmt(num, decimals = 0) {
    if (global.PDC && typeof global.PDC.fmt === 'function') {
      return global.PDC.fmt(num, decimals);
    }
    const n = Number(num);
    if (!Number.isFinite(n)) return '0';
    return n.toLocaleString('th-TH', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  /**
   * แปลงตัวเลขจำนวนเงินเป็นคำอ่านภาษาไทยมาตรฐาน (เช่น 92400 -> "เก้าหมื่นสองพันสี่ร้อยบาทถ้วน")
   */
  function bahtText(amount) {
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return 'ศูนย์บาทถ้วน';

    const digits = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
    const positions = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];

    function readInteger(intStr) {
      if (!intStr || /^0+$/.test(intStr)) return '';
      if (intStr.length > 6) {
        const head = intStr.slice(0, intStr.length - 6);
        const tail = intStr.slice(intStr.length - 6);
        return readInteger(head) + 'ล้าน' + readInteger(tail);
      }
      let out = '';
      const len = intStr.length;
      for (let i = 0; i < len; i++) {
        const d = parseInt(intStr[i], 10);
        const pos = len - i - 1;
        if (d === 0) continue;

        if (pos === 0 && d === 1 && len > 1) {
          out += 'เอ็ด';
        } else if (pos === 1 && d === 2) {
          out += 'ยี่สิบ';
        } else if (pos === 1 && d === 1) {
          out += 'สิบ';
        } else {
          out += digits[d] + positions[pos];
        }
      }
      return out;
    }

    const fixed = num.toFixed(2);
    const [intPart, decPart] = fixed.split('.');
    const intText = readInteger(intPart.replace(/^0+/, '')) || 'ศูนย์';
    const satangNum = parseInt(decPart, 10);

    if (satangNum === 0) {
      return intText + 'บาทถ้วน';
    }
    return intText + 'บาท' + readInteger(String(satangNum)) + 'สตางค์';
  }

  // ==========================================================================
  // 2. DOCUMENT FIELD HELPERS & CONTRACT CALCULATION
  // ==========================================================================

  function df(value, minWidthPx = 70, align = 'center', bold = false) {
    const raw = value === null || value === undefined ? '' : String(value).trim();
    const content = raw !== '' ? esc(raw) : '&nbsp;';
    const cls = [
      'doc-field',
      bold ? 'doc-field-bold' : ''
    ].filter(Boolean).join(' ');
    return `<span class="${cls}" style="min-width:${minWidthPx}px;text-align:center;text-indent:0;">${content}</span>`;
  }

  function dfGrow(value, minWidthPx = 40, bold = false, flexWeight = 1) {
    const raw = value === null || value === undefined ? '' : String(value).trim();
    const content = raw !== '' ? esc(raw) : '&nbsp;';
    const cls = [
      'doc-field grow',
      bold ? 'doc-field-bold' : ''
    ].filter(Boolean).join(' ');
    return `<span class="${cls}" style="flex:${flexWeight} 1 0%;min-width:${minWidthPx}px;text-align:center;text-indent:0;">${content}</span>`;
  }

  function docCheckbox(isChecked) {
    return `<span class="doc-checkbox ${isChecked ? 'checked' : ''}"></span>`;
  }

  function sigLine(sigDataUrl, showDigitalSig = true, widthPx = 175) {
    const hasImg = Boolean(showDigitalSig && sigDataUrl && String(sigDataUrl).startsWith('data:image/'));
    return `
      <span class="doc-sig-line-wrap" style="min-width:${widthPx}px;width:${widthPx}px;">
        ${hasImg ? `<img src="${sigDataUrl}" alt="ลายเซ็นดิจิทัล" class="doc-sig-img" />` : ''}
        <span class="doc-sig-dots"></span>
      </span>
    `;
  }

  function getEffectiveContractTotal(formData) {
    const f = formData || {};
    const amt = Math.max(0, Number(f.loanAmount) || 0);
    const oldDebt = Math.max(0, Number(f.existingDebt) || 0);
    if (f.loanType === 'additional' && f.useCombinedInContract !== false) {
      return amt + oldDebt;
    }
    return amt;
  }

  function getBorrowerDisplayName(formData) {
    const f = formData || {};
    return `${f.prefix || ''}${f.fullNameOnly || ''}`.trim();
  }

  function normalizeFormData(formData) {
    const f = formData || {};
    const loanAmount = Math.max(0, Number(f.loanAmount) || 0);
    const existingDebt = Math.max(0, Number(f.existingDebt) || 0);
    const totalCombined = loanAmount + existingDebt;
    const effectiveTotal = getEffectiveContractTotal(f);
    const installments = Math.max(1, Number(f.installments) || 1);
    const monthlyPrincipal = Math.max(0, Number(f.monthlyPrincipal) || Math.ceil(effectiveTotal / installments));

    return {
      loanType: f.loanType || 'additional',
      location: f.location || DEFAULT_COLLEGE_NAME,
      day: f.day || '',
      month: f.month || '',
      year: f.year || '',
      loanAmount,
      existingDebt,
      totalCombined,
      effectiveTotal,
      useCombinedInContract: f.useCombinedInContract !== false,
      installments,
      monthlyPrincipal,
      purpose: f.purpose || '',
      prefix: f.prefix || '',
      fullNameOnly: f.fullNameOnly || '',
      fullName: getBorrowerDisplayName(f),
      age: f.age || '',
      position: f.position || '',
      college: f.college || DEFAULT_COLLEGE_NAME,
      salary: Number(f.salary) || 0,
      savings: Number(f.savings) || 0,
      payoffDate: f.payoffDate || '',
      houseNo: f.houseNo || '',
      moo: f.moo || '',
      road: f.road || '',
      subdistrict: f.subdistrict || '',
      district: f.district || '',
      province: f.province || '',
      includeGuarantor: Boolean(f.includeGuarantor),
      guarantorName: f.guarantorName || '',
      guarantorAge: f.guarantorAge || '',
      guarantorRelation: f.guarantorRelation || '',
      gHouseNo: f.gHouseNo || '',
      gMoo: f.gMoo || '',
      gRoad: f.gRoad || '',
      gSubdistrict: f.gSubdistrict || '',
      gDistrict: f.gDistrict || '',
      gProvince: f.gProvince || '',
      witness1: f.witness1 || '',
      witness2: f.witness2 || '',
      writerWitness: f.writerWitness || '',
      showDigitalSig: f.showDigitalSig !== false,
      borrowerSigData: f.borrowerSigData || '',
      guarantorSigData: f.guarantorSigData || ''
    };
  }

  function splitTwoLines(text, firstLineLimit = 36) {
    const clean = String(text || '').trim();
    if (!clean) return ['', ''];
    if (clean.length <= firstLineLimit) return [clean, ''];
    return [clean.slice(0, firstLineLimit), clean.slice(firstLineLimit)];
  }

  // ==========================================================================
  // 3 & 4. DOCUMENT 1: ใบคำขอกู้เงิน (สลับอัตโนมัติระหว่าง "กู้เพิ่มเติม" กับ "ทั่วไป/ฉุกเฉิน")
  // ==========================================================================
  function buildDoc1HTML(formData, reviewMeta = {}) {
    const d = normalizeFormData(formData);
    const rev = reviewMeta || {};
    const commApprove = rev.committeeDecision === 'approve';
    const commReject = rev.committeeDecision === 'reject';
    const chairmanNote = rev.chairmanNote || '';
    const chairmanSig = rev.chairmanSigData || '';
    const adminVerifier = rev.adminVerifiedBy || '';
    const chairmanDisplayName = rev.chairmanName || DEFAULT_CHAIRMAN_NAME;

    const [noteLine1, noteLine2] = splitTwoLines(chairmanNote, 68);

    // TEMPLATE 1A: ใบคำขอกู้ประเภท "กู้เพิ่มเติม"
    if (d.loanType === 'additional') {
      const [purp1, purp2] = splitTwoLines(d.purpose, 26);

      return `
      <div class="a4-sheet" data-doc-type="request-additional">
        <div class="a4-header-right">
          <div class="a4-flex-row">
            <span class="a4-nowrap">เขียนที่</span>
            ${dfGrow(d.location, 160)}
          </div>
          <div class="a4-flex-row">
            <span class="a4-nowrap">วันที่</span>
            ${df(d.day, 38)}
            <span class="a4-nowrap">เดือน</span>
            ${dfGrow(d.month, 85)}
            <span class="a4-nowrap">พ.ศ.</span>
            ${df(d.year, 52)}
          </div>
        </div>

        <div class="a4-row">เรื่อง &nbsp;ขอกู้เงินประเภท “กู้เพิ่มเติม”</div>
        <div class="a4-row" style="margin-bottom:8px;">เรียน &nbsp;ประธานสวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</div>

        <div class="a4-flex-row indent">
          <span class="a4-nowrap">ข้าพเจ้า</span>
          ${dfGrow(d.fullName, 150, false, 1.4)}
          <span class="a4-nowrap">ตำแหน่ง</span>
          ${dfGrow(d.position, 110, false, 1)}
        </div>
        <div class="a4-flex-row">
          <span class="a4-nowrap">วิทยาลัย</span>
          ${dfGrow(d.college, 180, false, 1.8)}
          <span class="a4-nowrap">อัตราเงินเดือน เดือนละ</span>
          ${df(d.salary ? fmt(d.salary) : '', 85)}
          <span class="a4-nowrap">บาท</span>
        </div>
        <div class="a4-flex-row">
          <span class="a4-nowrap">ข้าพเจ้ามีเงินสะสมรวมทั้งสิ้น เป็นเงิน</span>
          ${dfGrow(d.savings ? fmt(d.savings) : '', 90)}
          <span class="a4-nowrap">บาท มีความประสงค์จะขอกู้เงินสวัสดิการครู</span>
        </div>
        <div class="a4-flex-row">
          <span class="a4-nowrap">“วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ” เป็นเงิน</span>
          ${df(d.loanAmount ? fmt(d.loanAmount) : '', 95, 'center', true)}
          <span class="a4-nowrap">บาท เพื่อ</span>
          ${dfGrow(purp1, 90)}
        </div>
        <div class="a4-flex-row">
          ${dfGrow(purp2, 160)}
          <span class="a4-nowrap">และมีหนี้เก่าค้างชำระอยู่เป็นเงิน</span>
          ${df(d.existingDebt ? fmt(d.existingDebt) : '0', 90)}
          <span class="a4-nowrap">บาท</span>
        </div>
        <div class="a4-flex-row indent">
          <span class="a4-nowrap">ในการกู้ครั้งนี้ ข้าพเจ้าขอผ่อนส่งระยะ</span>
          ${dfGrow(d.installments, 65)}
          <span class="a4-nowrap">เดือน ข้าพเจ้ายินยอมให้หักหนี้สิน</span>
        </div>
        <div class="a4-flex-row">
          <span class="a4-nowrap">เดือนละ</span>
          ${df(d.monthlyPrincipal ? fmt(d.monthlyPrincipal) : '', 120)}
          <span class="a4-nowrap">บาท พร้อมดอกเบี้ยทุกเดือน</span>
        </div>
        <div class="a4-row a4-indent" style="margin-top:6px;">
          จึงเรียนมาเพื่อทราบ และได้โปรดพิจารณาการขอกู้เงินของข้าพเจ้าด้วย
        </div>

        <div style="width:54%;margin-left:auto;text-align:center;margin-top:16px;margin-bottom:14px;line-height:1.5;">
          <div>ขอแสดงความนับถือ</div>
          <div style="margin-top:10px;">
            (ลงชื่อ) ${sigLine(d.borrowerSigData, d.showDigitalSig, 165)} ผู้กู้
          </div>
          <div>(${df(d.fullName, 165)})</div>
        </div>

        <div class="a4-row" style="font-weight:700;margin-top:4px;">เรียนเสนอ &nbsp;ประธาน</div>
        <div class="a4-flex-row indent" style="margin-top:4px;">
          <span class="a4-nowrap">ตรวจสอบบัญชีแล้ว ปรากฏว่า &nbsp;&nbsp;สมควร</span>
          ${docCheckbox(commApprove)}
          <span class="a4-nowrap">อนุมัติ &nbsp;&nbsp;&nbsp;&nbsp;</span>
          ${docCheckbox(commReject)}
          <span class="a4-nowrap">ไม่อนุมัติ</span>
        </div>
        <div class="a4-flex-row" style="margin-top:4px;width:72%;">
          <span class="a4-nowrap">นาย/นาง/นางสาว</span>
          ${dfGrow(d.fullNameOnly, 180)}
        </div>
        <div class="a4-row a4-indent-sm" style="margin-top:2px;">มีข้อผูกพัน ดังนี้</div>

        <div class="doc-review-split">
          <div class="doc-obligation-list">
            <div class="a4-flex-row"><span class="a4-nowrap">1. &nbsp;มีเงินสะสม</span>${dfGrow(fmt(d.savings), 75)}<span class="a4-nowrap">บาท</span></div>
            <div class="a4-flex-row"><span class="a4-nowrap">2. &nbsp;มีหนี้ค้างชำระ</span>${dfGrow(fmt(d.existingDebt), 75)}<span class="a4-nowrap">บาท</span></div>
            <div class="a4-flex-row"><span class="a4-nowrap">3. &nbsp;กู้เพิ่ม</span>${dfGrow(fmt(d.loanAmount), 75)}<span class="a4-nowrap">บาท</span></div>
            <div class="a4-flex-row"><span class="a4-nowrap">4. &nbsp;รวมกู้ทั้งสิ้น</span>${dfGrow(fmt(d.totalCombined), 75, true)}<span class="a4-nowrap">บาท</span></div>
          </div>

          <div class="doc-committee-sigs">
            <div class="sig-row">
              <div class="a4-flex-row"><span class="a4-nowrap">(ลงชื่อ)</span>${dfGrow('', 140)}<span class="a4-nowrap" style="min-width:68px;">กรรมการ</span></div>
              <div style="padding-left:38px;padding-right:68px;"><div class="a4-flex-row"><span class="a4-nowrap">(</span>${dfGrow('', 120)}<span class="a4-nowrap">)</span></div></div>
            </div>
            <div class="sig-row">
              <div class="a4-flex-row"><span class="a4-nowrap">(ลงชื่อ)</span>${dfGrow('', 140)}<span class="a4-nowrap" style="min-width:68px;">กรรมการ</span></div>
              <div style="padding-left:38px;padding-right:68px;"><div class="a4-flex-row"><span class="a4-nowrap">(</span>${dfGrow('', 120)}<span class="a4-nowrap">)</span></div></div>
            </div>
            <div class="sig-row">
              <div class="a4-flex-row"><span class="a4-nowrap">(ลงชื่อ)</span>${dfGrow('', 140)}<span class="a4-nowrap" style="min-width:68px;">เลขานุการ</span></div>
              <div style="padding-left:38px;padding-right:68px;"><div class="a4-flex-row"><span class="a4-nowrap">(</span>${dfGrow('', 120)}<span class="a4-nowrap">)</span></div></div>
            </div>
            <div class="sig-row">
              <div class="a4-flex-row"><span class="a4-nowrap">(ลงชื่อ)</span>${dfGrow('', 140)}<span class="a4-nowrap" style="min-width:68px;">รองประธาน</span></div>
              <div style="padding-left:38px;padding-right:68px;"><div class="a4-flex-row"><span class="a4-nowrap">(</span>${dfGrow('', 120)}<span class="a4-nowrap">)</span></div></div>
            </div>
          </div>
        </div>

        <div class="doc-chairman-section">
          <div style="display:flex;align-items:flex-end;gap:10px;">
            <span style="text-decoration:underline;white-space:nowrap;">การพิจารณา</span>
            <span class="doc-dotted-line">${esc(noteLine1)}</span>
          </div>
          <div style="padding-left:76px;margin-top:5px;">
            <span class="doc-dotted-line">${esc(noteLine2)}</span>
          </div>

          <div style="text-align:center;margin-top:18px;line-height:1.52;">
            <div>(ลงชื่อ) ${sigLine(chairmanSig, true, 185)}</div>
            <div>(${esc(chairmanDisplayName)})</div>
            <div>ประธานสวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</div>
          </div>
        </div>
      </div>
      `;
    }

    // TEMPLATE 1B: ใบคำขอกู้ประเภท "ทั่วไป / ฉุกเฉิน"
    const isGeneral = d.loanType === 'general' || d.loanType === 'normal';
    const isEmergency = d.loanType === 'emergency';
    const [purp1, purp2] = splitTwoLines(d.purpose, 26);

    return `
    <div class="a4-sheet" data-doc-type="request-general-emergency">
      <div class="a4-header-right">
        <div class="a4-flex-row">
          <span class="a4-nowrap">เขียนที่</span>
          ${dfGrow(d.location, 160)}
        </div>
        <div class="a4-flex-row">
          <span class="a4-nowrap">วันที่</span>
          ${df(d.day, 38)}
          <span class="a4-nowrap">เดือน</span>
          ${dfGrow(d.month, 85)}
          <span class="a4-nowrap">พ.ศ.</span>
          ${df(d.year, 52)}
        </div>
      </div>

      <div class="a4-flex-row">
        <span class="a4-nowrap">เรื่อง &nbsp;ขอกู้เงินประเภท</span>
        ${docCheckbox(isGeneral)}
        <span class="a4-nowrap">ทั่วไป &nbsp;&nbsp;&nbsp;&nbsp;</span>
        ${docCheckbox(isEmergency)}
        <span class="a4-nowrap">ฉุกเฉิน</span>
      </div>
      <div class="a4-row" style="margin-bottom:8px;">เรียน &nbsp;ประธานสวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</div>

      <div class="a4-flex-row indent">
        <span class="a4-nowrap">ข้าพเจ้า</span>
        ${dfGrow(d.fullName, 150, false, 1.4)}
        <span class="a4-nowrap">ตำแหน่ง</span>
        ${dfGrow(d.position, 110, false, 1)}
      </div>
      <div class="a4-flex-row">
        <span class="a4-nowrap">วิทยาลัย</span>
        ${dfGrow(d.college, 180, false, 1.8)}
        <span class="a4-nowrap">อัตราเงินเดือน เดือนละ</span>
        ${df(d.salary ? fmt(d.salary) : '', 85)}
        <span class="a4-nowrap">บาท</span>
      </div>
      <div class="a4-flex-row">
        <span class="a4-nowrap">ข้าพเจ้ามีเงินสะสมรวมทั้งสิ้น เป็นเงิน</span>
        ${dfGrow(d.savings ? fmt(d.savings) : '', 90)}
        <span class="a4-nowrap">บาท มีความประสงค์จะขอกู้เงินสวัสดิการครู</span>
      </div>
      <div class="a4-flex-row">
        <span class="a4-nowrap">“วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ” เป็นเงิน</span>
        ${df(d.loanAmount ? fmt(d.loanAmount) : '', 95, 'center', true)}
        <span class="a4-nowrap">บาท เพื่อ</span>
        ${dfGrow(purp1, 90)}
      </div>
      <div class="a4-flex-row">
        ${dfGrow(purp2, 200)}
      </div>
      <div class="a4-flex-row indent">
        <span class="a4-nowrap">ในการกู้ครั้งนี้ ข้าพเจ้าขอผ่อนส่งระยะ</span>
        ${dfGrow(d.installments, 65)}
        <span class="a4-nowrap">เดือน ข้าพเจ้ายินยอมให้หักหนี้สิน</span>
      </div>
      <div class="a4-flex-row">
        <span class="a4-nowrap">เดือนละ</span>
        ${df(d.monthlyPrincipal ? fmt(d.monthlyPrincipal) : '', 120)}
        <span class="a4-nowrap">บาท พร้อมดอกเบี้ยทุกเดือน</span>
      </div>
      <div class="a4-row a4-indent" style="margin-top:4px;">
        จึงเรียนมาเพื่อทราบ และได้โปรดพิจารณาการขอกู้เงินของข้าพเจ้าด้วย
      </div>

      <div style="width:54%;margin-left:auto;text-align:center;margin-top:12px;margin-bottom:10px;line-height:1.48;">
        <div>ขอแสดงความนับถือ</div>
        <div style="margin-top:8px;">
          (ลงชื่อ) ${sigLine(d.borrowerSigData, d.showDigitalSig, 165)} ผู้กู้
        </div>
        <div>(${df(d.fullName, 165)})</div>
      </div>

      <div class="a4-row" style="font-weight:700;margin-top:4px;">เรียนเสนอ &nbsp;ประธาน</div>
      <div class="a4-flex-row indent">
        <span class="a4-nowrap">ตรวจสอบบัญชีแล้ว ปรากฏว่า นาย/นาง/นางสาว</span>
        ${dfGrow(d.fullNameOnly, 160)}
      </div>
      <div class="a4-row">มีข้อผูกพัน ดังนี้</div>
      <div class="a4-flex-row">
        <span class="a4-nowrap">มีเงินสะสม</span>
        ${dfGrow(fmt(d.savings), 70)}
        <span class="a4-nowrap">บาท มีหนี้ค้างชำระ</span>
        ${dfGrow(fmt(d.existingDebt), 70)}
        <span class="a4-nowrap">บาท ชำระเสร็จสิ้นเมื่อ</span>
        ${dfGrow(d.payoffDate, 80)}
      </div>

      <div style="width:66%;margin-left:auto;margin-top:6px;">
        <div class="a4-flex-row">
          <span class="a4-nowrap">(ลงชื่อ)</span>
          ${dfGrow(adminVerifier, 150)}
          <span class="a4-nowrap">ผู้ตรวจสอบบัญชีหนี้สิน</span>
        </div>
      </div>

      <div style="width:62%;margin-left:auto;margin-top:8px;">
        <div class="a4-flex-row" style="margin-bottom:6px;">
          <span class="a4-nowrap">สมควร</span>
          ${docCheckbox(commApprove)}
          <span class="a4-nowrap">อนุมัติ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>
          ${docCheckbox(commReject)}
          <span class="a4-nowrap">ไม่อนุมัติ</span>
        </div>
        <div class="doc-committee-sigs">
          <div class="sig-row">
            <div class="a4-flex-row"><span class="a4-nowrap">(ลงชื่อ)</span>${dfGrow('', 150)}<span class="a4-nowrap" style="min-width:72px;">กรรมการ</span></div>
            <div style="padding-left:38px;padding-right:72px;"><div class="a4-flex-row"><span class="a4-nowrap">(</span>${dfGrow('', 120)}<span class="a4-nowrap">)</span></div></div>
          </div>
          <div class="sig-row">
            <div class="a4-flex-row"><span class="a4-nowrap">(ลงชื่อ)</span>${dfGrow('', 150)}<span class="a4-nowrap" style="min-width:72px;">กรรมการ</span></div>
            <div style="padding-left:38px;padding-right:72px;"><div class="a4-flex-row"><span class="a4-nowrap">(</span>${dfGrow('', 120)}<span class="a4-nowrap">)</span></div></div>
          </div>
          <div class="sig-row">
            <div class="a4-flex-row"><span class="a4-nowrap">(ลงชื่อ)</span>${dfGrow('', 150)}<span class="a4-nowrap" style="min-width:72px;">เลขานุการ</span></div>
            <div style="padding-left:38px;padding-right:72px;"><div class="a4-flex-row"><span class="a4-nowrap">(</span>${dfGrow('', 120)}<span class="a4-nowrap">)</span></div></div>
          </div>
          <div class="sig-row">
            <div class="a4-flex-row"><span class="a4-nowrap">(ลงชื่อ)</span>${dfGrow('', 150)}<span class="a4-nowrap" style="min-width:72px;">รองประธาน</span></div>
            <div style="padding-left:38px;padding-right:72px;"><div class="a4-flex-row"><span class="a4-nowrap">(</span>${dfGrow('', 120)}<span class="a4-nowrap">)</span></div></div>
          </div>
        </div>
      </div>

      <div class="doc-chairman-section" style="margin-top:10px;">
        <div style="display:flex;align-items:flex-end;gap:10px;">
          <span style="text-decoration:underline;white-space:nowrap;">การพิจารณา</span>
          <span class="doc-dotted-line">${esc(noteLine1)}</span>
        </div>
        <div style="padding-left:76px;margin-top:4px;">
          <span class="doc-dotted-line">${esc(noteLine2)}</span>
        </div>

        <div style="text-align:center;margin-top:14px;line-height:1.48;">
          <div>(ลงชื่อ) ${sigLine(chairmanSig, true, 185)}</div>
          <div>(${esc(chairmanDisplayName)})</div>
          <div>ประธานสวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</div>
        </div>
      </div>
    </div>
    `;
  }

  // ==========================================================================
  // 5. DOCUMENT 2: หนังสือสัญญากู้เงิน 7 ข้อ (ตรงต้นฉบับ 100% พอดี 1 หน้า A4)
  // ==========================================================================
  function buildDoc2HTML(formData, reviewMeta = {}) {
    const d = normalizeFormData(formData);
    const rev = reviewMeta || {};
    const chairmanSig = rev.chairmanSigData || '';
    const chairmanDisplayName = rev.chairmanName || DEFAULT_CHAIRMAN_NAME;
    const contractAmt = d.effectiveTotal;
    const contractAmtWords = bahtText(contractAmt);

    return `
    <div class="a4-sheet" data-doc-type="loan-contract">
      <div class="a4-title-center">
        <div>สวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</div>
        <div>หนังสือสัญญากู้เงิน</div>
      </div>

      <div class="a4-header-right" style="margin-bottom:8px;">
        <div class="a4-flex-row">
          <span class="a4-nowrap">เขียนที่</span>
          ${dfGrow(d.location, 160)}
        </div>
        <div class="a4-flex-row">
          <span class="a4-nowrap">วันที่</span>
          ${df(d.day, 38)}
          <span class="a4-nowrap">เดือน</span>
          ${dfGrow(d.month, 85)}
          <span class="a4-nowrap">พ.ศ.</span>
          ${df(d.year, 52)}
        </div>
      </div>

      <div class="a4-flex-row indent">
        <span class="a4-nowrap">ข้าพเจ้า</span>
        ${dfGrow(d.fullName, 145, false, 1.4)}
        <span class="a4-nowrap">อายุ</span>
        ${df(d.age, 36)}
        <span class="a4-nowrap">ปี เป็นครู</span>
        ${dfGrow(d.position, 100, false, 1)}
      </div>
      <div class="a4-flex-row">
        <span class="a4-nowrap">อยู่บ้านเลขที่</span>
        ${df(d.houseNo, 50)}
        <span class="a4-nowrap">หมู่ที่</span>
        ${df(d.moo, 34)}
        <span class="a4-nowrap">ถนน</span>
        ${dfGrow(d.road, 65)}
        <span class="a4-nowrap">ตำบล</span>
        ${dfGrow(d.subdistrict, 65)}
        <span class="a4-nowrap">อำเภอ</span>
        ${dfGrow(d.district, 65)}
      </div>
      <div class="a4-flex-row" style="margin-bottom:6px;">
        <span class="a4-nowrap">จังหวัด</span>
        ${df(d.province, 115)}
        <span class="a4-nowrap">ได้ทำหนังสือสัญญากู้เงินให้ไว้แก่สวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</span>
      </div>

      <div class="doc-clause">
        ข้อ 1. ข้าพเจ้า ${df(d.fullName, 165)} ได้กู้เงินของ สวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ” ไปเป็นเงิน ${df(contractAmt ? fmt(contractAmt) : '', 90, 'center', true)} บาท (${df(contractAmtWords, 200)}) เงินจำนวนนี้ ข้าพเจ้าได้รับครบถ้วนแล้วแต่วันทำสัญญานี้
      </div>

      <div class="doc-clause">
        ข้อ 2. เพื่อเป็นหลักฐานในการกู้เงิน ข้าพเจ้าขอเอาเงินเดือนซึ่งได้รับเดือนละ ${df(d.salary ? fmt(d.salary) : '', 95)} บาท ไว้เป็นประกัน และข้าพเจ้ารับรองว่าเงินดังกล่าวนี้เป็นกรรมสิทธิ์ของข้าพเจ้าจริงและไม่มีหนี้สินอื่น
      </div>

      <div class="doc-clause">
        ข้อ 3. ในจำนวนเงินที่ข้าพเจ้ากู้ไปนี้ ข้าพเจ้ายอมตกลงว่าจะนำมาใช้ในการผ่อนส่งแบ่งออกเป็น ${df(d.installments, 55)} งวด งวดละเท่ากันของเงินที่กู้ไป พร้อมทั้งดอกเบี้ย ภายในวันที่ 3 ของทุกเดือนไปจนครบ ตั้งแต่วันทำสัญญานี้ เป็นต้นไป
      </div>

      <div class="doc-clause">
        ข้อ 4. ข้าพเจ้ายอมให้ดอกเบี้ยร้อยละ 1 บาท แก่สวัสดิการทุกเดือนไปจนกว่าจะครบเงินที่กู้ไป
      </div>

      <div class="doc-clause">
        ข้อ 5. ข้าพเจ้าล้มตาย หรือต้องออกจากหน้าที่ครู ข้าพเจ้ายอมให้สวัสดิการยึดเงินเดือนของข้าพเจ้ามาชำระหนี้ให้ครบทั้งเงินต้นและดอกเบี้ยจนครบ
      </div>

      <div class="doc-clause">
        ข้อ 6. ถ้าเงินเดือนของข้าพเจ้าไม่พอชำระหนี้ ใน ข้อ 5 ข้าพเจ้ายอมให้หักเงินสะสมของข้าพเจ้าที่มีอยู่ในสวัสดิการ รวมทั้งเงินที่ข้าพเจ้ามีสิทธิ์รับบำเหน็จในการสะสมกับรัฐบาล จำนวน 3% จนครบถ้วนและหากไม่ครบข้าพเจ้ายินยอมให้เรียกเก็บเงินในทรัพย์สินอื่นของข้าพเจ้าที่มีอยู่จนครบถ้วนและเพียงพอชำระหนี้ที่ขาดพร้อมทั้ง ดอกเบี้ยจนครบถ้วน หากเงินจำนวนดังกล่าวไม่พอ ข้าพเจ้าจะนำเงินของข้าพเจ้ามาชำระให้ครบทั้งต้นและดอกเบี้ยจนครบ
      </div>

      <div class="doc-clause">
        ข้อ 7. ถ้าข้าพเจ้าไม่ปฏิบัติตาม ข้อ 2 ถึง ข้อ 6 ข้าพเจ้ายอมให้สวัสดิการ ทำการฟ้องร้องยึดทรัพย์สินของข้าพเจ้า เพื่อมาชำระหนี้ทั้งเงินต้นและดอกเบี้ย พร้อมทั้งค่าธรรมเนียมต่าง ๆ ที่สวัสดิการต้องเสียไปในการฟ้องร้องเนื่องจากบิดพลิ้วของข้าพเจ้าทุกประการจนครบถ้วน
      </div>

      <div class="doc-sig-block-right" style="margin-top:12px;">
        <div>(ลงชื่อ) ${sigLine(d.borrowerSigData, d.showDigitalSig, 175)} ผู้กู้</div>
        <div style="padding-left:38px;">(${df(d.fullName, 170)})</div>
        <div style="margin-top:8px;">(ลงชื่อ) ${sigLine(chairmanSig, true, 175)} ประธานกรรมการ</div>
        <div style="padding-left:38px;">(<span style="display:inline-block;min-width:170px;text-align:center;text-indent:0;">${esc(chairmanDisplayName)}</span>)</div>
      </div>

      <div class="a4-row a4-indent" style="margin-top:12px;">
        ข้าพเจ้า พยาน ขอรับรองว่า ข้าพเจ้าเข้าใจข้อความในหนังสือสัญญากู้เงินนี้ตลอดแล้ว และได้เห็น คู่สัญญาตกลงยินยอมทำหนังสือสัญญา และลงลายมือชื่อ ต่อหน้าข้าพเจ้าจริง
      </div>

      <div class="doc-sig-block-right" style="margin-top:10px;line-height:1.48;">
        <div>(ลงชื่อ) ${df('', 180)} พยาน</div>
        <div style="padding-left:38px;">(${df(d.witness1, 170)})</div>
        <div style="margin-top:4px;">(ลงชื่อ) ${df('', 180)} พยาน</div>
        <div style="padding-left:38px;">(${df(d.witness2, 170)})</div>
        <div style="margin-top:4px;">(ลงชื่อ) ${df('', 180)} ผู้เขียนและพยาน</div>
        <div style="padding-left:38px;">(${df(d.writerWitness, 170)})</div>
      </div>
    </div>
    `;
  }

  // ==========================================================================
  // 6. DOCUMENT 3: หนังสือสัญญาค้ำประกัน 3 ข้อ (ตรงต้นฉบับ 100% พอดี 1 หน้า A4)
  // ==========================================================================
  function buildDoc3HTML(formData, reviewMeta = {}) {
    const d = normalizeFormData(formData);
    const rev = reviewMeta || {};
    const chairmanSig = rev.chairmanSigData || '';
    const chairmanDisplayName = rev.chairmanName || DEFAULT_CHAIRMAN_NAME;
    const contractAmt = d.effectiveTotal;
    const contractAmtWords = bahtText(contractAmt);

    return `
    <div class="a4-sheet" data-doc-type="guarantor-contract">
      <div class="a4-title-center">
        <div>สวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</div>
        <div>หนังสือสัญญาค้ำประกัน</div>
      </div>

      <div class="a4-header-right" style="margin-bottom:8px;">
        <div class="a4-flex-row">
          <span class="a4-nowrap">เขียนที่</span>
          ${dfGrow(d.location, 160)}
        </div>
        <div class="a4-flex-row">
          <span class="a4-nowrap">วันที่</span>
          ${df(d.day, 38)}
          <span class="a4-nowrap">เดือน</span>
          ${dfGrow(d.month, 85)}
          <span class="a4-nowrap">พ.ศ.</span>
          ${df(d.year, 52)}
        </div>
      </div>

      <div class="doc-clause" style="margin-top:0;margin-bottom:4px;">
        ข้าพเจ้า ${df(d.guarantorName, 165)} อายุ ${df(d.guarantorAge, 40)} ปี เกี่ยวข้องกับผู้ทำสัญญากู้เงินสวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ” โดยเป็น ${df(d.guarantorRelation, 130)} อยู่บ้านเลขที่ ${df(d.gHouseNo, 52)} หมู่ที่ ${df(d.gMoo, 34)} ถนน ${df(d.gRoad, 75)} ตำบล ${df(d.gSubdistrict, 80)} อำเภอ ${df(d.gDistrict, 80)} จังหวัด ${df(d.gProvince, 105)} ได้ทำหนังสือสัญญาค้ำประกันเงินกู้ให้แก่สวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ” ดังมีข้อสัญญาต่อไปนี้
      </div>

      <div class="doc-clause">
        ข้อที่ 1. ข้าพเจ้า ${df(d.guarantorName, 165)} ผู้ค้ำประกัน ได้ทราบข้อความในสัญญากู้เงิน ซึ่ง ${df(d.fullName, 160)} ผู้กู้ ได้ทำสัญญากู้เงินไว้กับสวัสดิการ เป็นเงิน ${df(contractAmt ? fmt(contractAmt) : '', 90, 'center', true)} บาท (${df(contractAmtWords, 200)}) เมื่อวันที่ ${df(d.day, 36)} เดือน ${df(d.month, 85)} พ.ศ. ${df(d.year, 48)} นั้นโดยตลอดแล้ว จึงขอรับรองว่า ถ้าหาก ${df(d.fullName, 165)} ผู้กู้ ไม่นำเงินต้นและดอกเบี้ยมาชำระให้แก่สวัสดิการตามสัญญาเงินกู้นั้นโดยเหตุใด ๆ เป็นต้นว่า ผู้กู้ตาย หลบหลีกหนีหายไปเสียก็ดี ข้าพเจ้า ${df(d.guarantorName, 165)} ผู้ค้ำประกัน ยอมใช้เงินต้น ดอกเบี้ย และค่าเสียหายอื่น ๆ ที่สวัสดิการจ่าย ไปในการนี้ ให้แก่สวัสดิการ ตามที่ ${df(d.fullName, 165)} ผู้กู้ ได้ทำสัญญาให้ไว้แก่สวัสดิการจนครบทันที
      </div>

      <div class="doc-clause">
        ข้อที่ 2. ข้าพเจ้ายินยอมให้สวัสดิการหักรายได้ของข้าพเจ้าผู้ค้ำประกัน จนครบหนี้สินของ ${df(d.fullName, 165)} ผู้กู้ ที่มีอยู่กับสวัสดิการทันที โดยไม่เกี่ยวข้องกับหนี้สินอื่นใดของข้าพเจ้า
      </div>

      <div class="doc-clause">
        ข้อที่ 3. หาก ข้าพเจ้า ไม่ปฏิบัติตาม ข้อ 1 และ ข้อ 2 ข้าพเจ้า ยอมให้สวัสดิการปฏิบัติกับข้าพเจ้า ได้เช่นเดียวกับ ${df(d.fullName, 165)} ผู้กู้ ซึ่งทำสัญญาไว้กับสวัสดิการ
      </div>

      <div class="a4-row a4-indent" style="margin-top:8px;">
        ข้าพเจ้า เข้าใจข้อความในสัญญานี้โดยละเอียดแล้ว โดยผู้เขียนสัญญา อ่านทานให้ข้าพเจ้าฟัง ข้าพเจ้าจึงได้ลงลายมือไว้ต่อหน้าพยานเป็นสำคัญ
      </div>

      <div class="doc-sig-block-right" style="margin-top:14px;">
        <div>(ลงชื่อ) ${sigLine(d.guarantorSigData, d.showDigitalSig, 175)} ผู้ค้ำประกัน</div>
        <div style="padding-left:38px;">(${df(d.guarantorName, 170)})</div>
        <div style="margin-top:8px;">(ลงชื่อ) ${sigLine(chairmanSig, true, 175)} ประธานกรรมการ</div>
        <div style="padding-left:38px;">(<span style="display:inline-block;min-width:170px;text-align:center;text-indent:0;">${esc(chairmanDisplayName)}</span>)</div>
      </div>

      <div class="a4-row a4-indent" style="margin-top:14px;">
        ข้าพเจ้า พยาน ขอรับรองว่า ข้าพเจ้าเข้าใจข้อความในหนังสือสัญญากู้เงินนี้ตลอดแล้ว และได้เห็น คู่สัญญาตกลงยินยอมทำหนังสือสัญญา และลงลายมือชื่อ ต่อหน้าข้าพเจ้าจริง
      </div>

      <div class="doc-sig-block-right" style="margin-top:10px;line-height:1.48;">
        <div>(ลงชื่อ) ${df('', 180)} พยาน</div>
        <div style="padding-left:38px;">(${df(d.witness1, 170)})</div>
        <div style="margin-top:4px;">(ลงชื่อ) ${df('', 180)} พยาน</div>
        <div style="padding-left:38px;">(${df(d.witness2, 170)})</div>
        <div style="margin-top:4px;">(ลงชื่อ) ${df('', 180)} ผู้เขียนและพยาน</div>
        <div style="padding-left:38px;">(${df(d.writerWitness, 170)})</div>
      </div>
    </div>
    `;
  }

  // ==========================================================================
  // 7. MONTHLY 16-COLUMN LEDGER REPORT TEMPLATE (A4 LANDSCAPE — ขึ้นหน้าใหม่อัตโนมัติไม่ตัดแถว)
  // ==========================================================================
  function buildMonthlyLedgerReportHTML(rows, totals, period, activeLoans = [], members = [], options = {}) {
    const months = (global.PDC && global.PDC.THAI_MONTHS) || [
      'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
      'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
    ];
    const debtorMonth = period?.debtorMonthName || (period ? months[Number(period.debtorMonthIndex)] : '-');
    const creditorMonth = period?.creditorMonthName || (period ? months[Number(period.creditorMonthIndex)] : '-');
    const creditorYear = Number(period?.year) || 2569;

    const dIdx = period?.debtorMonthName ? months.indexOf(period.debtorMonthName) : Number(period?.debtorMonthIndex ?? 0);
    const cIdx = period?.creditorMonthName ? months.indexOf(period.creditorMonthName) : Number(period?.creditorMonthIndex ?? 0);
    const debtorYear = dIdx > cIdx && cIdx >= 0 ? creditorYear - 1 : creditorYear;

    const collegeName = options.collegeName || DEFAULT_COLLEGE_NAME;
    const chairmanName = options.chairmanName || period?.approvedBy || DEFAULT_CHAIRMAN_NAME;
    const treasurerName = options.treasurerName || period?.preparedBy || period?.closedBy || '............................................................';
    const subtitleNote = options.subtitleNote || '';

    const guarantorLoans = (activeLoans || []).filter(l => l.status === 'active' && l.guarantorName);
    const getBorrowerName = (memberId) => {
      const m = (members || []).find(x => x.id === memberId);
      return m ? `${m.prefix}${m.fullNameOnly}` : '-';
    };

    const getRowDisplayName = (r) => {
      if (r.displayName) return r.displayName;
      if (r.name) return r.name;
      if (r.member) return `${r.member.prefix || ''}${r.member.fullNameOnly || ''}`;
      return '-';
    };

    return `
    <div class="a4-sheet-landscape">
      <div style="text-align:center;margin-bottom:8px;">
        <div style="font-weight:700;font-size:17px;">สวัสดิการครู “วท. ผดุงเสนาบริหารธุรกิจ”</div>
        <div style="font-weight:700;font-size:15.5px;">รายการชำระหนี้เงินกู้และเงินฝากสะสมทรัพย์ ${esc(collegeName)}</div>
        <div style="font-size:14px;">
          ประจำเดือน <strong>${esc(debtorMonth)} พ.ศ. ${esc(debtorYear)}</strong> (กรณีลูกหนี้)
          &nbsp;&nbsp;|&nbsp;&nbsp;
          ประจำเดือน <strong>${esc(creditorMonth)} พ.ศ. ${esc(creditorYear)}</strong> (กรณีเจ้าหนี้)
        </div>
        ${subtitleNote ? `<div style="font-size:12.5px;color:#475569;margin-top:2px;">${esc(subtitleNote)}</div>` : ''}
      </div>

      <table class="ledger-print-table">
        <thead>
          <tr style="background:#e2e8f0;text-align:center;font-weight:700;">
            <th rowspan="2" style="width:28px;">ที่</th>
            <th rowspan="2" style="min-width:145px;">ชื่อ - สกุล</th>
            <th colspan="7">ลูกหนี้ (เงินกู้สวัสดิการ)</th>
            <th colspan="3">เจ้าหนี้ (เงินสะสม)</th>
            <th rowspan="2">สถานะสุทธิ<br/>9=(8-5)</th>
            <th rowspan="2">รวมชำระสุทธิ<br/>10=(4+7)</th>
          </tr>
          <tr style="background:#f8fafc;text-align:center;font-weight:700;">
            <th>ประเภท</th>
            <th>ต้นยกมา<br/>(1)</th>
            <th>งวดที่</th>
            <th>ชำระต้น<br/>(2)</th>
            <th>ดอกเบี้ย 1%<br/>(3)</th>
            <th>รวมชำระ<br/>4=(2+3)</th>
            <th>ต้นยกไป<br/>5=(1-2)</th>
            <th>สะสมยกมา<br/>(6)</th>
            <th>ส่งเดือนนี้<br/>(7)</th>
            <th>สะสมยกไป<br/>8=(6+7)</th>
          </tr>
        </thead>
        <tbody>
          ${(rows || []).map(r => {
            const pBF = Number(r.pBF) || 0;
            const pPaid = Number(r.pPaid) || 0;
            const interest = Number(r.interest) || 0;
            const debtPay = r.debtPay !== undefined ? Number(r.debtPay) : round2(pPaid + interest);
            const pCF = Number(r.pCF) || 0;
            const sBF = Number(r.sBF) || 0;
            const sPaid = Number(r.sPaid) || 0;
            const sCF = Number(r.sCF) || 0;
            const statusNet = r.statusNet !== undefined ? Number(r.statusNet) : round2(sCF - pCF);
            const netPayable = r.netPayable !== undefined ? Number(r.netPayable) : round2(debtPay + sPaid);
            const showSavings = r.isPrimary !== undefined ? Boolean(r.isPrimary) : (sBF > 0 || sPaid > 0 || sCF > 0 || String(r.no ?? '') !== '');

            return `
            <tr>
              <td style="text-align:center;">${esc(r.no ?? '')}</td>
              <td style="text-align:left;white-space:nowrap;">${esc(getRowDisplayName(r))}</td>
              <td style="text-align:center;">${esc(r.loanType || r.type || '—')}</td>
              <td>${pBF ? fmt(pBF) : '—'}</td>
              <td style="text-align:center;">${esc(r.inst || '—')}</td>
              <td>${pPaid ? fmt(pPaid) : '—'}</td>
              <td>${interest ? fmt(interest, 2) : '—'}</td>
              <td>${debtPay ? fmt(debtPay, 2) : '—'}</td>
              <td>${pCF ? fmt(pCF) : '—'}</td>
              <td>${showSavings ? fmt(sBF) : ''}</td>
              <td>${showSavings ? fmt(sPaid) : ''}</td>
              <td>${showSavings ? fmt(sCF) : ''}</td>
              <td>${fmt(statusNet)}</td>
              <td style="font-weight:700;background:#f8fafc;">${fmt(netPayable, 2)}</td>
            </tr>
            `;
          }).join('')}
        </tbody>
        <tfoot>
          <tr style="background:#e2e8f0;font-weight:700;">
            <td colspan="3" style="text-align:center;">รวมทั้งสิ้น (${(rows || []).length} แถว)</td>
            <td>${fmt(totals?.pBF)}</td>
            <td></td>
            <td>${fmt(totals?.pPaid)}</td>
            <td>${fmt(totals?.interest, 2)}</td>
            <td>${fmt(totals?.debtPay, 2)}</td>
            <td>${fmt(totals?.pCF)}</td>
            <td>${fmt(totals?.sBF)}</td>
            <td>${fmt(totals?.sPaid)}</td>
            <td>${fmt(totals?.sCF)}</td>
            <td>${fmt(totals?.statusNet)}</td>
            <td>${fmt(totals?.netPayable, 2)}</td>
          </tr>
        </tfoot>
      </table>

      <div class="ledger-report-footer-block">
        ${guarantorLoans.length ? `
        <div style="margin-top:10px;font-size:12.5px;">
          <div style="font-weight:700;margin-bottom:3px;">รายการค้ำประกันที่ยังมีผลจนถึงเดือน ${esc(creditorMonth)} พ.ศ. ${esc(creditorYear)}</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;">
            ${guarantorLoans.map((l, i) => `
              <div>${i + 1}. ${esc(l.guarantorName)} ค้ำประกัน ${esc(getBorrowerName(l.memberId))} จำนวน ${fmt(l.guaranteedAmount || l.remaining)} บาท (${l.type === 'emergency' ? 'ฉุกเฉิน' : 'ปกติ'})</div>
            `).join('')}
          </div>
        </div>
        ` : ''}

        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin-top:24px;text-align:center;font-size:13.5px;">
          <div>
            <div>ลงชื่อ........................................................ผู้ทำบัญชี</div>
            <div style="margin-top:3px;">(${esc(treasurerName)})</div>
            <div>เหรัญญิก</div>
          </div>
          <div>
            <div>ลงชื่อ........................................................ผู้ตรวจบัญชี</div>
            <div style="margin-top:3px;">(........................................................)</div>
            <div>คณะกรรมการ</div>
          </div>
          <div>
            <div>ลงชื่อ........................................................ผู้รับรอง</div>
            <div style="margin-top:3px;">(${esc(chairmanName)})</div>
            <div>ประธานสวัสดิการครู</div>
          </div>
        </div>
      </div>
    </div>
    `;
  }

  // ==========================================================================
  // 8. HISTORICAL CLOSED PERIOD SNAPSHOT ENGINE (ดูตาราง / พิมพ์ซ้ำ / ส่งออก CSV ย้อนหลัง)
  // ==========================================================================
  function normalizeHistorySnapshot(historyItem) {
    const h = historyItem || {};
    const rawRows = Array.isArray(h.snapshotRows) ? h.snapshotRows : [];
    const totals = {
      pBF: 0, pPaid: 0, interest: 0, debtPay: 0, pCF: 0,
      sBF: 0, sPaid: 0, sCF: 0, statusNet: 0, netPayable: 0
    };

    const rows = rawRows.map((r, idx) => {
      const pBF = round2(r.pBF);
      const pPaid = round2(r.pPaid);
      const interest = round2(r.interest);
      const debtPay = r.debtPay !== undefined ? round2(r.debtPay) : round2(pPaid + interest);
      const pCF = r.pCF !== undefined ? round2(r.pCF) : Math.max(0, round2(pBF - pPaid));
      const sBF = round2(r.sBF);
      const sPaid = round2(r.sPaid);
      const sCF = r.sCF !== undefined ? round2(r.sCF) : round2(sBF + sPaid);
      const statusNet = r.statusNet !== undefined ? round2(r.statusNet) : round2(sCF - pCF);
      const netPayable = r.netPayable !== undefined ? round2(r.netPayable) : round2(debtPay + sPaid);
      const no = r.no !== undefined && r.no !== null ? r.no : (idx + 1);
      const isPrimary = r.isPrimary !== undefined ? Boolean(r.isPrimary) : (sBF > 0 || sPaid > 0 || sCF > 0 || String(no) !== '');

      totals.pBF += pBF;
      totals.pPaid += pPaid;
      totals.interest += interest;
      totals.debtPay += debtPay;
      totals.pCF += pCF;
      totals.sBF += sBF;
      totals.sPaid += sPaid;
      totals.sCF += sCF;
      totals.statusNet += statusNet;
      totals.netPayable += netPayable;

      return {
        no,
        isPrimary,
        displayName: r.name || r.displayName || '-',
        loanType: r.type || r.loanType || '—',
        pBF,
        inst: r.inst || '—',
        pPaid,
        interest,
        debtPay,
        pCF,
        sBF,
        sPaid,
        sCF,
        statusNet,
        netPayable
      };
    });

    Object.keys(totals).forEach(k => {
      totals[k] = round2(totals[k]);
    });

    // กรณีงวดประวัติไม่มี snapshotRows แต่มีข้อมูลยอดรวมระดับงวด
    if (rows.length === 0) {
      totals.pPaid = round2(h.totalPrincipalPaid);
      totals.interest = round2(h.totalInterestPaid);
      totals.debtPay = round2(totals.pPaid + totals.interest);
      totals.sPaid = round2(h.totalSavingsPaid);
      totals.netPayable = round2(h.totalNetPayable);
    }

    const period = {
      debtorMonthName: h.debtorMonth || '-',
      creditorMonthName: h.creditorMonth || '-',
      year: Number(h.year) || 2569,
      preparedBy: h.closedBy || '',
      closedBy: h.closedBy || ''
    };

    return { rows, totals, period };
  }

  function buildHistoricalLedgerReportHTML(historyItem, options = {}) {
    const h = historyItem || {};
    const { rows, totals, period } = normalizeHistorySnapshot(h);
    const baseNote = `สำเนาประวัติงวดที่ปิดแล้ว • ปิดงวดโดย ${h.closedBy || '-'} เมื่อ ${h.closedAt || '-'}`;
    const revertNote = h.isReverted ? ` [หมายเหตุ: งวดนี้ถูกย้อนกลับแล้วโดย ${h.revertedBy || '-'} เมื่อ ${h.revertedAt || '-'}]` : '';

    return buildMonthlyLedgerReportHTML(rows, totals, period, [], [], {
      ...options,
      treasurerName: options.treasurerName || h.closedBy || '............................................................',
      subtitleNote: baseNote + revertNote
    });
  }

  function exportHistoricalSnapshotCSV(historyItem) {
    const h = historyItem || {};
    const { rows, totals } = normalizeHistorySnapshot(h);
    const header = [
      'ที่', 'ชื่อ-สกุล', 'ประเภทการกู้',
      '1_เงินต้นยกมา', 'งวดที่', '2_ชำระเงินต้น', '3_ชำระดอกเบี้ย(1%)',
      '4_รวมชำระหนี้', '5_เงินต้นยกไป',
      '6_เงินสะสมยกมา', '7_ส่งเงินสะสมเดือนนี้', '8_เงินสะสมยกไป',
      '9_สถานะสุทธิ', '10_รวมชำระสุทธิ'
    ];
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const lines = [header.map(escapeCsv).join(',')];

    rows.forEach(r => {
      lines.push([
        r.no, r.displayName, r.loanType,
        r.pBF, r.inst, r.pPaid, r.interest,
        r.debtPay, r.pCF,
        r.isPrimary ? r.sBF : '',
        r.isPrimary ? r.sPaid : '',
        r.isPrimary ? r.sCF : '',
        r.statusNet, r.netPayable
      ].map(escapeCsv).join(','));
    });

    lines.push([
      '', 'รวมทั้งสิ้น', '',
      totals.pBF, '', totals.pPaid, totals.interest,
      totals.debtPay, totals.pCF,
      totals.sBF, totals.sPaid, totals.sCF,
      totals.statusNet, totals.netPayable
    ].map(escapeCsv).join(','));

    const safeName = String(h.periodLabel || 'งวดย้อนหลัง').replace(/\s+/g, '_');
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ประวัติบัญชีคุม16ช่อง_${safeName}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    if (global.PDC && typeof global.PDC.showToast === 'function') {
      global.PDC.showToast(`ส่งออกไฟล์ CSV ประวัติงวด "${h.periodLabel || ''}" เรียบร้อยแล้ว`, 'success');
    }
  }

  // ==========================================================================
  // 9. SCALING WRAPPER, PRINT/PDF ENGINE & DIGITAL SIGNATURE PAD
  // ==========================================================================
  function wrapScaledA4(sheetHtml, zoom = 0.72) {
    injectA4Styles();
    const z = Math.min(1.15, Math.max(0.35, Number(zoom) || 0.72));
    const widthPx = Math.round(794 * z);
    const heightPx = Math.round(1123 * z);
    return `
      <div class="a4-scale-container" style="width:${widthPx}px;min-height:${heightPx}px;margin:0 auto;">
        <div class="a4-scale-inner" style="transform:scale(${z});transform-origin:top left;width:210mm;">
          ${sheetHtml}
        </div>
      </div>
    `;
  }

  function ensurePrintRoot() {
    let root = document.getElementById('print-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'print-root';
      document.body.appendChild(root);
    }
    return root;
  }

  /**
   * สั่งพิมพ์หรือบันทึกเป็น PDF ชุดเอกสารคำขอกู้ทั้งชุด (A4 แนวตั้ง — แผ่นที่ 1 + สัญญากู้ + สัญญาค้ำถ้ามี)
   */
  function printDocumentSet(formData, reviewMeta = {}, options = {}) {
    injectA4Styles();
    setPrintOrientation('portrait');
    const { onlyDoc = 'all' } = options;
    const d = normalizeFormData(formData);
    const pages = [];

    if (onlyDoc === 'all' || onlyDoc === '1') {
      pages.push(buildDoc1HTML(d, reviewMeta));
    }
    if (onlyDoc === 'all' || onlyDoc === '2') {
      pages.push(buildDoc2HTML(d, reviewMeta));
    }
    if ((onlyDoc === 'all' && d.includeGuarantor) || onlyDoc === '3') {
      pages.push(buildDoc3HTML(d, reviewMeta));
    }

    const root = ensurePrintRoot();
    root.innerHTML = pages.join('');
    setTimeout(() => {
      global.print();
    }, 120);
  }

  /**
   * สั่งพิมพ์รายงานบัญชีคุมประจำเดือน 16 คอลัมน์ (A4 แนวนอน ขึ้นหน้าใหม่อัตโนมัติไม่ตัดแถว)
   */
  function printMonthlyLedgerReport(rows, totals, period, activeLoans = [], members = [], options = {}) {
    injectA4Styles();
    setPrintOrientation('landscape');
    const root = ensurePrintRoot();
    root.innerHTML = buildMonthlyLedgerReportHTML(rows, totals, period, activeLoans, members, options);
    setTimeout(() => {
      global.print();
    }, 120);
  }

  /**
   * สั่งพิมพ์รายงานบัญชีคุม 16 คอลัมน์ย้อนหลังจากประวัติงวดที่ปิดแล้ว (A4 แนวนอน)
   */
  function printHistoricalLedgerReport(historyItem, options = {}) {
    injectA4Styles();
    setPrintOrientation('landscape');
    const root = ensurePrintRoot();
    root.innerHTML = buildHistoricalLedgerReportHTML(historyItem, options);
    setTimeout(() => {
      global.print();
    }, 120);
  }

  /**
   * สร้างกระดานวาดลายเซ็นดิจิทัลบน HTML5 Canvas รองรับทั้งเมาส์และหน้าจอสัมผัส (HiDPI)
   */
  function createSignaturePad(canvas, options = {}) {
    if (!canvas || typeof canvas.getContext !== 'function') return null;

    const {
      strokeColor = '#0f172a',
      lineWidth = 2.2,
      onChange = null
    } = options;

    const ctx = canvas.getContext('2d');
    let drawing = false;
    let hasStrokes = false;
    let lastX = 0;
    let lastY = 0;

    function setupCanvasSize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.max(1, global.devicePixelRatio || 1);
      const cssW = Math.max(240, rect.width || canvas.clientWidth || 320);
      const cssH = Math.max(100, rect.height || canvas.clientHeight || 120);

      const prevData = hasStrokes ? canvas.toDataURL('image/png') : '';

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;

      if (prevData) {
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0, cssW, cssH);
        img.src = prevData;
      }
    }

    function getPoint(e) {
      const rect = canvas.getBoundingClientRect();
      const touch = e.touches && e.touches[0] ? e.touches[0] : (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0] : null);
      const clientX = touch ? touch.clientX : e.clientX;
      const clientY = touch ? touch.clientY : e.clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top
      };
    }

    function startDraw(e) {
      e.preventDefault();
      if (canvas.width === 0 || canvas.height === 0) setupCanvasSize();
      const pt = getPoint(e);
      drawing = true;
      lastX = pt.x;
      lastY = pt.y;
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(lastX + 0.1, lastY + 0.1);
      ctx.stroke();
      hasStrokes = true;
    }

    function moveDraw(e) {
      if (!drawing) return;
      e.preventDefault();
      const pt = getPoint(e);
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      lastX = pt.x;
      lastY = pt.y;
      hasStrokes = true;
    }

    function endDraw(e) {
      if (!drawing) return;
      if (e) e.preventDefault();
      drawing = false;
      if (typeof onChange === 'function') {
        onChange(toDataURL());
      }
    }

    function clear(notify = true) {
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width || canvas.width, rect.height || canvas.height);
      hasStrokes = false;
      if (notify && typeof onChange === 'function') {
        onChange('');
      }
    }

    function toDataURL() {
      return hasStrokes ? canvas.toDataURL('image/png') : '';
    }

    function loadDataURL(dataUrl) {
      clear(false);
      if (!dataUrl || !String(dataUrl).startsWith('data:image/')) return;
      setupCanvasSize();
      const rect = canvas.getBoundingClientRect();
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width || 320, rect.height || 120);
        hasStrokes = true;
      };
      img.src = dataUrl;
    }

    setupCanvasSize();

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', moveDraw);
    global.addEventListener('mouseup', endDraw);

    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', moveDraw, { passive: false });
    canvas.addEventListener('touchend', endDraw, { passive: false });
    canvas.addEventListener('touchcancel', endDraw, { passive: false });

    function destroy() {
      canvas.removeEventListener('mousedown', startDraw);
      canvas.removeEventListener('mousemove', moveDraw);
      global.removeEventListener('mouseup', endDraw);
      canvas.removeEventListener('touchstart', startDraw);
      canvas.removeEventListener('touchmove', moveDraw);
      canvas.removeEventListener('touchend', endDraw);
      canvas.removeEventListener('touchcancel', endDraw);
    }

    return {
      clear,
      isEmpty: () => !hasStrokes,
      toDataURL,
      loadDataURL,
      resize: setupCanvasSize,
      destroy
    };
  }

  // ==========================================================================
  // 10. EXPORT TO GLOBAL NAMESPACE (window.PDC_DOCS)
  // ==========================================================================
  global.PDC_DOCS = {
    DEFAULT_CHAIRMAN_NAME,
    DEFAULT_COLLEGE_NAME,
    bahtText,
    getEffectiveContractTotal,
    normalizeFormData,
    normalizeHistorySnapshot,
    buildDoc1HTML,
    buildDoc2HTML,
    buildDoc3HTML,
    buildMonthlyLedgerReportHTML,
    buildHistoricalLedgerReportHTML,
    wrapScaledA4,
    printDocumentSet,
    printMonthlyLedgerReport,
    printHistoricalLedgerReport,
    exportHistoricalSnapshotCSV,
    createSignaturePad
  };
})(window);
