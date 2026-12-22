/* ============================================================================
   PDC WelfarePay — ไฟล์ที่ 4/8: OFFICIAL THAI A4 DOCUMENT ENGINE & SIGNATURE PAD
   ระบบสวัสดิการออมทรัพย์และสินเชื่อครู วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ
   ตำแหน่งไฟล์: วางไว้ในโฟลเดอร์หลักคู่กับ style.css, api.js, index.html

   ส่วนประกอบภายในไฟล์:
   1. Safe Formatters & Thai Baht Text Converter (แปลงตัวเลขเป็นตัวอักษรภาษาไทย)
   2. Loan Calculation Helpers (คำนวณยอดรวมสัญญาสำหรับกู้เพิ่มเติม / ทั่วไป / ฉุกเฉิน)
   3. Template 1A: ใบคำขอกู้ประเภท "กู้เพิ่มเติม" (ตรงต้นฉบับแผ่นที่ 1 100%)
   4. Template 1B: ใบคำขอกู้ประเภท "ทั่วไป / ฉุกเฉิน" (ตรงต้นฉบับแผ่นที่ 4 100%)
   5. Template 2:  หนังสือสัญญากู้เงิน 7 ข้อ (ตรงต้นฉบับแผ่นที่ 2 100%)
   6. Template 3:  หนังสือสัญญาค้ำประกัน 3 ข้อ (ตรงต้นฉบับแผ่นที่ 3 100%)
   7. Monthly Report Template: แบบฟอร์มรายงานบัญชีคุม 16 คอลัมน์พร้อมลงนาม 3 ระดับ
   8. Zoom Wrapper, Print/PDF Engine & Reusable HTML5 Digital Signature Pad
   ============================================================================ */

(function (global) {
  'use strict';

  // ชื่อประธานสวัสดิการครูตามแบบฟอร์มต้นฉบับ
  const DEFAULT_CHAIRMAN_NAME = 'นายธิภัทร  สุวานิช';
  const DEFAULT_COLLEGE_NAME = 'วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ';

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
      // แบ่งกลุ่มละ 6 หลัก (กรณีเกินล้าน)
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

  /**
   * สร้างช่องเส้นประจุดไข่ปลา (Dotted Field) พร้อมกำหนดความกว้างขั้นต่ำ
   */
  function df(value, minWidthPx = 80, align = 'center', bold = false) {
    const raw = value === null || value === undefined ? '' : String(value).trim();
    const content = raw !== '' ? esc(raw) : '&nbsp;';
    const cls = [
      'doc-field',
      align === 'left' ? 'doc-field-left' : '',
      bold ? 'doc-field-bold' : ''
    ].filter(Boolean).join(' ');
    return `<span class="${cls}" style="min-width:${minWidthPx}px;">${content}</span>`;
  }

  /**
   * สร้างช่องสี่เหลี่ยม Checkbox พร้อมเครื่องหมายถูกตามเงื่อนไข
   */
  function docCheckbox(isChecked) {
    return `<span class="doc-checkbox ${isChecked ? 'checked' : ''}"></span>`;
  }

  /**
   * สร้างเส้นลายเซ็นพร้อมวางรูปลายเซ็นดิจิทัลทับเส้นประอย่างสวยงาม
   */
  function sigLine(sigDataUrl, showDigitalSig = true, widthPx = 175) {
    const hasImg = Boolean(showDigitalSig && sigDataUrl && String(sigDataUrl).startsWith('data:image/'));
    return `
      <span class="doc-sig-line-wrap" style="min-width:${widthPx}px;width:${widthPx}px;">
        ${hasImg ? `<img src="${sigDataUrl}" alt="ลายเซ็นดิจิทัล" class="doc-sig-img" />` : ''}
        <span class="doc-sig-dots"></span>
      </span>
    `;
  }

  /**
   * คำนวณยอดเงินต้นรวมในหนังสือสัญญากู้เงิน:
   * - หากเป็น "กู้เพิ่มเติม" และเลือกทบหนี้เก่าในสัญญาใหม่: เงินต้นสัญญา = ยอดกู้เพิ่ม + หนี้เก่าคงค้าง
   * - กรณีทั่วไป / ฉุกเฉิน: เงินต้นสัญญา = ยอดที่ขอกู้
   */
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
      loanType: f.loanType || 'additional', // 'additional' | 'general' | 'emergency'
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

  /**
   * แบ่งข้อความ "วัตถุประสงค์" หรือ "การพิจารณา" เป็น 2 บรรทัดให้ลงเส้นประพอดี
   */
  function splitTwoLines(text, firstLineLimit = 42) {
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

    // ------------------------------------------------------------------------
    // TEMPLATE 1A: ใบคำขอกู้ประเภท "กู้เพิ่มเติม" (ตรงต้นฉบับรูป 20261211_124039.jpg 100%)
    // ------------------------------------------------------------------------
    if (d.loanType === 'additional') {
      const [purp1, purp2] = splitTwoLines(d.purpose, 28);

      return `
      <div class="a4-sheet" data-doc-type="request-additional">
        <!-- ส่วนหัวขวาบน: เขียนที่ / วันที่ -->
        <div class="a4-header-right">
          <div>เขียนที่ ${df(d.location, 240, 'left')}</div>
          <div>วันที่ ${df(d.day, 42)} เดือน ${df(d.month, 115)} พ.ศ. ${df(d.year, 58)}</div>
        </div>

        <!-- เรื่อง / เรียน -->
        <div class="a4-row">เรื่อง &nbsp;ขอกู้เงินประเภท “กู้เพิ่มเติม”</div>
        <div class="a4-row" style="margin-bottom:8px;">เรียน &nbsp;ประธานสวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</div>

        <!-- เนื้อความคำขอกู้เพิ่มเติม -->
        <div class="a4-row a4-indent">
          ข้าพเจ้า ${df(d.fullName, 245, 'left')} ตำแหน่ง ${df(d.position, 175, 'left')}
        </div>
        <div class="a4-row">
          วิทยาลัย ${df(d.college, 255, 'left')} อัตราเงินเดือน เดือนละ ${df(d.salary ? fmt(d.salary) : '', 115)} บาท
        </div>
        <div class="a4-row">
          ข้าพเจ้ามีเงินสะสมรวมทั้งสิ้น เป็นเงิน ${df(d.savings ? fmt(d.savings) : '', 145)} บาท มีความประสงค์จะขอกู้เงินสวัสดิการครู
        </div>
        <div class="a4-row">
          “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ” เป็นเงิน ${df(d.loanAmount ? fmt(d.loanAmount) : '', 115, 'center', true)} บาท เพื่อ ${df(purp1, 175, 'left')}
        </div>
        <div class="a4-row">
          ${df(purp2, 265, 'left')} และมีหนี้เก่าค้างชำระอยู่เป็นเงิน ${df(d.existingDebt ? fmt(d.existingDebt) : '0', 115)} บาท
        </div>
        <div class="a4-row a4-indent">
          ในการกู้ครั้งนี้ ข้าพเจ้าขอผ่อนส่งระยะ ${df(d.installments, 110)} เดือน ข้าพเจ้ายินยอมให้หักหนี้สิน
        </div>
        <div class="a4-row">
          เดือนละ ${df(d.monthlyPrincipal ? fmt(d.monthlyPrincipal) : '', 150)} บาท พร้อมดอกเบี้ยทุกเดือน
        </div>
        <div class="a4-row a4-indent" style="margin-top:4px;">
          จึงเรียนมาเพื่อทราบ และได้โปรดพิจารณาการขอกู้เงินของข้าพเจ้าด้วย
        </div>

        <!-- ลงนามผู้กู้ -->
        <div style="width:55%;margin-left:auto;text-align:center;margin-top:16px;margin-bottom:14px;line-height:1.7;">
          <div>ขอแสดงความนับถือ</div>
          <div style="margin-top:10px;">
            (ลงชื่อ) ${sigLine(d.borrowerSigData, d.showDigitalSig, 175)} ผู้กู้
          </div>
          <div>(${df(d.fullName, 175)})</div>
        </div>

        <!-- ส่วนเรียนเสนอ ประธาน (ตรวจสอบบัญชี + ข้อผูกพัน 4 ข้อ + คณะกรรมการ 4 ตำแหน่ง) -->
        <div class="a4-row" style="font-weight:700;margin-top:6px;">เรียนเสนอ &nbsp;ประธาน</div>
        <div class="a4-row a4-indent" style="margin-top:2px;">
          ตรวจสอบบัญชีแล้ว ปรากฏว่า &nbsp;&nbsp;&nbsp;สมควร &nbsp;
          ${docCheckbox(commApprove)} อนุมัติ &nbsp;&nbsp;&nbsp;&nbsp;
          ${docCheckbox(commReject)} ไม่อนุมัติ
        </div>
        <div class="a4-row" style="margin-top:4px;">
          นาย/นาง/นางสาว ${df(d.fullNameOnly, 275, 'left')}
        </div>
        <div class="a4-row a4-indent-sm" style="margin-top:2px;">มีข้อผูกพัน ดังนี้</div>

        <div class="doc-review-split">
          <!-- ซ้าย: ข้อผูกพัน 1-4 -->
          <div class="doc-obligation-list">
            <div>1. &nbsp;มีเงินสะสม ${df(fmt(d.savings), 120)} บาท</div>
            <div>2. &nbsp;มีหนี้ค้างชำระ ${df(fmt(d.existingDebt), 108)} บาท</div>
            <div>3. &nbsp;กู้เพิ่ม ${df(fmt(d.loanAmount), 142)} บาท</div>
            <div>4. &nbsp;รวมกู้ทั้งสิ้น ${df(fmt(d.totalCombined), 118, 'center', true)} บาท</div>
          </div>

          <!-- ขวา: ลงชื่อคณะกรรมการ 4 ตำแหน่ง -->
          <div class="doc-committee-sigs">
            <div class="sig-row">
              <div>(ลงชื่อ) ${df('', 185)} กรรมการ</div>
              <div style="padding-left:38px;">(${df('', 175)})</div>
            </div>
            <div class="sig-row">
              <div>(ลงชื่อ) ${df('', 185)} กรรมการ</div>
              <div style="padding-left:38px;">(${df('', 175)})</div>
            </div>
            <div class="sig-row">
              <div>(ลงชื่อ) ${df('', 185)} เลขานุการ</div>
              <div style="padding-left:38px;">(${df('', 175)})</div>
            </div>
            <div class="sig-row">
              <div>(ลงชื่อ) ${df('', 185)} รองประธาน</div>
              <div style="padding-left:38px;">(${df('', 175)})</div>
            </div>
          </div>
        </div>

        <!-- ส่วนการพิจารณาและลงนามประธาน -->
        <div class="doc-chairman-section">
          <div style="display:flex;align-items:flex-end;gap:10px;">
            <span style="text-decoration:underline;white-space:nowrap;">การพิจารณา</span>
            <span class="doc-dotted-line">${esc(noteLine1)}</span>
          </div>
          <div style="padding-left:78px;margin-top:4px;">
            <span class="doc-dotted-line">${esc(noteLine2)}</span>
          </div>

          <div style="text-align:center;margin-top:20px;line-height:1.7;">
            <div>(ลงชื่อ) ${sigLine(chairmanSig, true, 195)}</div>
            <div>(${esc(chairmanDisplayName)})</div>
            <div>ประธานสวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</div>
          </div>
        </div>
      </div>
      `;
    }

    // ------------------------------------------------------------------------
    // TEMPLATE 1B: ใบคำขอกู้ประเภท "ทั่วไป / ฉุกเฉิน" (ตรงต้นฉบับรูป 20261211_124228.jpg 100%)
    // ------------------------------------------------------------------------
    const isGeneral = d.loanType === 'general' || d.loanType === 'normal';
    const isEmergency = d.loanType === 'emergency';
    const [purp1, purp2] = splitTwoLines(d.purpose, 28);

    return `
    <div class="a4-sheet" data-doc-type="request-general-emergency">
      <!-- ส่วนหัวขวาบน: เขียนที่ / วันที่ -->
      <div class="a4-header-right">
        <div>เขียนที่ ${df(d.location, 240, 'left')}</div>
        <div>วันที่ ${df(d.day, 42)} เดือน ${df(d.month, 115)} พ.ศ. ${df(d.year, 58)}</div>
      </div>

      <!-- เรื่อง (มี Checkbox ทั่วไป / ฉุกเฉิน) -->
      <div class="a4-row">
        เรื่อง &nbsp;ขอกู้เงินประเภท &nbsp;
        ${docCheckbox(isGeneral)} ทั่วไป &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
        ${docCheckbox(isEmergency)} ฉุกเฉิน
      </div>
      <div class="a4-row" style="margin-bottom:8px;">เรียน &nbsp;ประธานสวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</div>

      <!-- เนื้อความคำขอกู้ทั่วไป/ฉุกเฉิน -->
      <div class="a4-row a4-indent">
        ข้าพเจ้า ${df(d.fullName, 245, 'left')} ตำแหน่ง ${df(d.position, 175, 'left')}
      </div>
      <div class="a4-row">
        วิทยาลัย ${df(d.college, 255, 'left')} อัตราเงินเดือน เดือนละ ${df(d.salary ? fmt(d.salary) : '', 115)} บาท
      </div>
      <div class="a4-row">
        ข้าพเจ้ามีเงินสะสมรวมทั้งสิ้น เป็นเงิน ${df(d.savings ? fmt(d.savings) : '', 145)} บาท มีความประสงค์จะขอกู้เงินสวัสดิการครู
      </div>
      <div class="a4-row">
        “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ” เป็นเงิน ${df(d.loanAmount ? fmt(d.loanAmount) : '', 120, 'center', true)} บาท เพื่อ ${df(purp1, 175, 'left')}
      </div>
      <div class="a4-row">
        ${df(purp2, 575, 'left')}
      </div>
      <div class="a4-row a4-indent">
        ในการกู้ครั้งนี้ ข้าพเจ้าขอผ่อนส่งระยะ ${df(d.installments, 115)} เดือน ข้าพเจ้ายินยอมให้หักหนี้สิน
      </div>
      <div class="a4-row">
        เดือนละ ${df(d.monthlyPrincipal ? fmt(d.monthlyPrincipal) : '', 155)} บาท พร้อมดอกเบี้ยทุกเดือน
      </div>
      <div class="a4-row a4-indent" style="margin-top:4px;">
        จึงเรียนมาเพื่อทราบ และได้โปรดพิจารณาการขอกู้เงินของข้าพเจ้าด้วย
      </div>

      <!-- ลงนามผู้กู้ -->
      <div style="width:55%;margin-left:auto;text-align:center;margin-top:14px;margin-bottom:10px;line-height:1.68;">
        <div>ขอแสดงความนับถือ</div>
        <div style="margin-top:8px;">
          (ลงชื่อ) ${sigLine(d.borrowerSigData, d.showDigitalSig, 175)} ผู้กู้
        </div>
        <div>(${df(d.fullName, 175)})</div>
      </div>

      <!-- ส่วนเรียนเสนอ ประธาน (รูปแบบใบกู้ทั่วไป/ฉุกเฉิน ตรงตามต้นฉบับ) -->
      <div class="a4-row" style="font-weight:700;margin-top:4px;">เรียนเสนอ &nbsp;ประธาน</div>
      <div class="a4-row a4-indent">
        ตรวจสอบบัญชีแล้ว ปรากฏว่า นาย/นาง/นางสาว ${df(d.fullNameOnly, 250, 'left')}
      </div>
      <div class="a4-row">มีข้อผูกพัน ดังนี้</div>
      <div class="a4-row">
        มีเงินสะสม ${df(fmt(d.savings), 100)} บาท &nbsp;มีหนี้ค้างชำระ ${df(fmt(d.existingDebt), 100)} บาท &nbsp;ชำระเสร็จสิ้นเมื่อ ${df(d.payoffDate, 115)}
      </div>

      <!-- ลงชื่อผู้ตรวจสอบบัญชีหนี้สิน -->
      <div style="width:68%;margin-left:auto;margin-top:6px;line-height:1.7;">
        <div>(ลงชื่อ) ${df(adminVerifier, 195)} ผู้ตรวจสอบบัญชีหนี้สิน</div>
      </div>

      <!-- ช่องสมควร อนุมัติ / ไม่อนุมัติ + ลงชื่อคณะกรรมการ 4 ตำแหน่ง -->
      <div style="width:68%;margin-left:auto;margin-top:8px;line-height:1.68;">
        <div style="margin-bottom:6px;">
          สมควร &nbsp;${docCheckbox(commApprove)} อนุมัติ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
          ${docCheckbox(commReject)} ไม่อนุมัติ
        </div>
        <div class="doc-committee-sigs">
          <div class="sig-row">
            <div>(ลงชื่อ) ${df('', 195)} กรรมการ</div>
            <div style="padding-left:38px;">(${df('', 185)})</div>
          </div>
          <div class="sig-row">
            <div>(ลงชื่อ) ${df('', 195)} กรรมการ</div>
            <div style="padding-left:38px;">(${df('', 185)})</div>
          </div>
          <div class="sig-row">
            <div>(ลงชื่อ) ${df('', 195)} เลขานุการ</div>
            <div style="padding-left:38px;">(${df('', 185)})</div>
          </div>
          <div class="sig-row">
            <div>(ลงชื่อ) ${df('', 195)} รองประธาน</div>
            <div style="padding-left:38px;">(${df('', 185)})</div>
          </div>
        </div>
      </div>

      <!-- ส่วนการพิจารณาและลงนามประธาน -->
      <div class="doc-chairman-section" style="margin-top:12px;">
        <div style="display:flex;align-items:flex-end;gap:10px;">
          <span style="text-decoration:underline;white-space:nowrap;">การพิจารณา</span>
          <span class="doc-dotted-line">${esc(noteLine1)}</span>
        </div>
        <div style="padding-left:78px;margin-top:4px;">
          <span class="doc-dotted-line">${esc(noteLine2)}</span>
        </div>

        <div style="text-align:center;margin-top:14px;line-height:1.68;">
          <div>(ลงชื่อ) ${sigLine(chairmanSig, true, 195)}</div>
          <div>(${esc(chairmanDisplayName)})</div>
          <div>ประธานสวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</div>
        </div>
      </div>
    </div>
    `;
  }

  // ==========================================================================
  // 5. DOCUMENT 2: หนังสือสัญญากู้เงิน 7 ข้อ (ตรงต้นฉบับรูป 20261211_124135.jpg 100%)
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
      <!-- หัวเอกสารกึ่งกลาง -->
      <div class="a4-title-center">
        <div>สวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</div>
        <div>หนังสือสัญญากู้เงิน</div>
      </div>

      <!-- เขียนที่ / วันที่ มุมขวาบน -->
      <div class="a4-header-right" style="margin-bottom:10px;">
        <div>เขียนที่ ${df(d.location, 235, 'left')}</div>
        <div>วันที่ ${df(d.day, 42)} เดือน ${df(d.month, 115)} พ.ศ. ${df(d.year, 58)}</div>
      </div>

      <!-- ข้อมูลผู้กู้และที่อยู่ -->
      <div class="a4-row a4-indent">
        ข้าพเจ้า ${df(d.fullName, 200, 'left')} อายุ ${df(d.age, 48)} ปี &nbsp;เป็นครู ${df(d.position, 185, 'left')}
      </div>
      <div class="a4-row">
        อยู่บ้านเลขที่ ${df(d.houseNo, 68)} หมู่ที่ ${df(d.moo, 45)} ถนน ${df(d.road, 95)} ตำบล ${df(d.subdistrict, 95)} อำเภอ ${df(d.district, 95)}
      </div>
      <div class="a4-row" style="margin-bottom:6px;">
        จังหวัด ${df(d.province, 125)} ได้ทำหนังสือสัญญากู้เงินให้ไว้แก่สวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”
      </div>

      <!-- ข้อตกลงสัญญากู้เงิน ข้อ 1 - ข้อ 7 (ข้อความตรงต้นฉบับทุกคำ) -->
      <div class="doc-clause">
        ข้อ 1. ข้าพเจ้า ${df(d.fullName, 215, 'left')} ได้กู้เงินของ สวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ” ไปเป็นเงิน ${df(contractAmt ? fmt(contractAmt) : '', 105, 'center', true)} บาท (${df(contractAmtWords, 260)}) เงินจำนวนนี้ ข้าพเจ้าได้รับครบถ้วนแล้วแต่วันทำสัญญานี้
      </div>

      <div class="doc-clause">
        ข้อ 2. เพื่อเป็นหลักฐานในการกู้เงิน ข้าพเจ้าขอเอาเงินเดือนซึ่งได้รับเดือนละ ${df(d.salary ? fmt(d.salary) : '', 115)} บาท ไว้เป็นประกัน และข้าพเจ้ารับรองว่าเงินดังกล่าวนี้เป็นกรรมสิทธิ์ของข้าพเจ้าจริงและไม่มีหนี้สินอื่น
      </div>

      <div class="doc-clause">
        ข้อ 3. ในจำนวนเงินที่ข้าพเจ้ากู้ไปนี้ ข้าพเจ้ายอมตกลงว่าจะนำมาใช้ในการผ่อนส่งแบ่งออกเป็น ${df(d.installments, 65)} งวด งวดละเท่ากันของเงินที่กู้ไป พร้อมทั้งดอกเบี้ย ภายในวันที่ 3 ของทุกเดือนไปจนครบ ตั้งแต่วันทำสัญญานี้ เป็นต้นไป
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

      <!-- ลงนามผู้กู้และประธานกรรมการ -->
      <div class="doc-sig-block-right" style="margin-top:16px;">
        <div>(ลงชื่อ) ${sigLine(d.borrowerSigData, d.showDigitalSig, 190)} ผู้กู้</div>
        <div style="padding-left:38px;">(${df(d.fullName, 180)})</div>
        <div style="margin-top:8px;">(ลงชื่อ) ${sigLine(chairmanSig, true, 190)} ประธานกรรมการ</div>
        <div style="padding-left:68px;">(${esc(chairmanDisplayName)})</div>
      </div>

      <!-- ข้อความรับรองของพยาน -->
      <div class="a4-row a4-indent" style="margin-top:14px;">
        ข้าพเจ้า พยาน ขอรับรองว่า ข้าพเจ้าเข้าใจข้อความในหนังสือสัญญากู้เงินนี้ตลอดแล้ว และได้เห็น คู่สัญญาตกลงยินยอมทำหนังสือสัญญา และลงลายมือชื่อ ต่อหน้าข้าพเจ้าจริง
      </div>

      <!-- ลงนามพยาน 3 ท่าน -->
      <div class="doc-sig-block-right" style="margin-top:12px;line-height:1.65;">
        <div>(ลงชื่อ) ${df('', 195)} พยาน</div>
        <div style="padding-left:38px;">(${df(d.witness1, 185)})</div>
        <div style="margin-top:4px;">(ลงชื่อ) ${df('', 195)} พยาน</div>
        <div style="padding-left:38px;">(${df(d.witness2, 185)})</div>
        <div style="margin-top:4px;">(ลงชื่อ) ${df('', 195)} ผู้เขียนและพยาน</div>
        <div style="padding-left:38px;">(${df(d.writerWitness, 185)})</div>
      </div>
    </div>
    `;
  }

  // ==========================================================================
  // 6. DOCUMENT 3: หนังสือสัญญาค้ำประกัน 3 ข้อ (ตรงต้นฉบับรูป 20261211_124205.jpg 100%)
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
      <!-- หัวเอกสารกึ่งกลาง -->
      <div class="a4-title-center">
        <div>สวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ”</div>
        <div>หนังสือสัญญาค้ำประกัน</div>
      </div>

      <!-- เขียนที่ / วันที่ มุมขวาบน -->
      <div class="a4-header-right" style="margin-bottom:10px;">
        <div>เขียนที่ ${df(d.location, 235, 'left')}</div>
        <div>วันที่ ${df(d.day, 42)} เดือน ${df(d.month, 115)} พ.ศ. ${df(d.year, 58)}</div>
      </div>

      <!-- ข้อมูลผู้ค้ำประกัน -->
      <div class="a4-row a4-indent">
        ข้าพเจ้า ${df(d.guarantorName, 195, 'left')} อายุ ${df(d.guarantorAge, 48)} ปี &nbsp;เกี่ยวข้องกับผู้ทำสัญญากู้เงินสวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ” โดยเป็น ${df(d.guarantorRelation, 145, 'left')} อยู่บ้านเลขที่ ${df(d.gHouseNo, 62)} หมู่ที่ ${df(d.gMoo, 42)}
      </div>
      <div class="a4-row">
        ถนน ${df(d.gRoad, 95)} ตำบล ${df(d.gSubdistrict, 105)} อำเภอ ${df(d.gDistrict, 105)} จังหวัด ${df(d.gProvince, 125)}
      </div>
      <div class="a4-row" style="margin-bottom:6px;">
        ได้ทำหนังสือสัญญาค้ำประกันเงินกู้ให้แก่สวัสดิการครู “วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ” ดังมีข้อสัญญาต่อไปนี้
      </div>

      <!-- ข้อสัญญาค้ำประกัน ข้อที่ 1 - ข้อที่ 3 (ตรงต้นฉบับทุกคำ) -->
      <div class="doc-clause">
        ข้อที่ 1. ข้าพเจ้า ${df(d.guarantorName, 215, 'left')} ผู้ค้ำประกัน ได้ทราบข้อความในสัญญากู้เงิน ซึ่ง ${df(d.fullName, 195, 'left')} ผู้กู้ ได้ทำสัญญากู้เงินไว้กับสวัสดิการ เป็นเงิน ${df(contractAmt ? fmt(contractAmt) : '', 110, 'center', true)} บาท (${df(contractAmtWords, 265)}) เมื่อวันที่ ${df(d.day, 42)} เดือน ${df(d.month, 105)} พ.ศ. ${df(d.year, 55)} นั้นโดยตลอดแล้ว จึงขอรับรองว่า ถ้าหาก ${df(d.fullName, 200, 'left')} ผู้กู้ ไม่นำเงินต้นและดอกเบี้ยมาชำระให้แก่สวัสดิการตามสัญญาเงินกู้นั้นโดยเหตุใด ๆ เป็นต้นว่า ผู้กู้ตาย หลบหลีกหนีหายไปเสียก็ดี ข้าพเจ้า ${df(d.guarantorName, 215, 'left')} ผู้ค้ำประกัน ยอมใช้เงินต้น ดอกเบี้ย และค่าเสียหายอื่น ๆ ที่สวัสดิการจ่าย ไปในการนี้ ให้แก่สวัสดิการ ตามที่ ${df(d.fullName, 205, 'left')} ผู้กู้ ได้ทำสัญญาให้ไว้แก่สวัสดิการจนครบทันที
      </div>

      <div class="doc-clause">
        ข้อที่ 2. ข้าพเจ้ายินยอมให้สวัสดิการหักรายได้ของข้าพเจ้าผู้ค้ำประกัน จนครบหนี้สินของ ${df(d.fullName, 215, 'left')} ผู้กู้ ที่มีอยู่กับสวัสดิการทันที โดยไม่เกี่ยวข้องกับหนี้สินอื่นใดของข้าพเจ้า
      </div>

      <div class="doc-clause">
        ข้อที่ 3. หาก ข้าพเจ้า ไม่ปฏิบัติตาม ข้อ 1 และ ข้อ 2 ข้าพเจ้า ยอมให้สวัสดิการปฏิบัติกับข้าพเจ้า ได้เช่นเดียวกับ ${df(d.fullName, 215, 'left')} ผู้กู้ ซึ่งทำสัญญาไว้กับสวัสดิการ
      </div>

      <div class="a4-row a4-indent" style="margin-top:8px;">
        ข้าพเจ้า เข้าใจข้อความในสัญญานี้โดยละเอียดแล้ว โดยผู้เขียนสัญญา อ่านทานให้ข้าพเจ้าฟัง ข้าพเจ้าจึงได้ลงลายมือไว้ต่อหน้าพยานเป็นสำคัญ
      </div>

      <!-- ลงนามผู้ค้ำประกันและประธานกรรมการ -->
      <div class="doc-sig-block-right" style="margin-top:16px;">
        <div>(ลงชื่อ) ${sigLine(d.guarantorSigData, d.showDigitalSig, 190)} ผู้ค้ำประกัน</div>
        <div style="padding-left:38px;">(${df(d.guarantorName, 180)})</div>
        <div style="margin-top:8px;">(ลงชื่อ) ${sigLine(chairmanSig, true, 190)} ประธานกรรมการ</div>
        <div style="padding-left:68px;">(${esc(chairmanDisplayName)})</div>
      </div>

      <!-- ข้อความรับรองของพยาน (คงตามแบบฟอร์มต้นฉบับ) -->
      <div class="a4-row a4-indent" style="margin-top:14px;">
        ข้าพเจ้า พยาน ขอรับรองว่า ข้าพเจ้าเข้าใจข้อความในหนังสือสัญญากู้เงินนี้ตลอดแล้ว และได้เห็น คู่สัญญาตกลงยินยอมทำหนังสือสัญญา และลงลายมือชื่อ ต่อหน้าข้าพเจ้าจริง
      </div>

      <!-- ลงนามพยาน 3 ท่าน -->
      <div class="doc-sig-block-right" style="margin-top:12px;line-height:1.65;">
        <div>(ลงชื่อ) ${df('', 195)} พยาน</div>
        <div style="padding-left:38px;">(${df(d.witness1, 185)})</div>
        <div style="margin-top:4px;">(ลงชื่อ) ${df('', 195)} พยาน</div>
        <div style="padding-left:38px;">(${df(d.witness2, 185)})</div>
        <div style="margin-top:4px;">(ลงชื่อ) ${df('', 195)} ผู้เขียนและพยาน</div>
        <div style="padding-left:38px;">(${df(d.writerWitness, 185)})</div>
      </div>
    </div>
    `;
  }

  // ==========================================================================
  // 7. MONTHLY 16-COLUMN LEDGER REPORT TEMPLATE (พิมพ์แบบรายงาน Excel เดิม)
  // ==========================================================================
  function buildMonthlyLedgerReportHTML(rows, totals, period, activeLoans = [], members = []) {
    const months = (global.PDC && global.PDC.THAI_MONTHS) || [
      'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
      'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
    ];
    const debtorMonth = period ? months[period.debtorMonthIndex] : '-';
    const creditorMonth = period ? months[period.creditorMonthIndex] : '-';
    const year = period ? period.year : 2569;

    const guarantorLoans = (activeLoans || []).filter(l => l.status === 'active' && l.guarantorName);
    const getBorrowerName = (memberId) => {
      const m = (members || []).find(x => x.id === memberId);
      return m ? `${m.prefix}${m.fullNameOnly}` : '-';
    };

    return `
    <div class="a4-sheet" style="padding:10mm 10mm 12mm 10mm;font-size:11px;line-height:1.38;">
      <div style="text-align:center;font-weight:700;font-size:13.5px;">สวัสดิการครู “วท. ผดุงเสนาบริหารธุรกิจ”</div>
      <div style="text-align:center;font-weight:700;font-size:12.5px;">รายการชำระหนี้เงินกู้และเงินฝากสะสมทรัพย์ วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ</div>
      <div style="text-align:center;font-size:11.5px;">ประจำเดือน ${esc(debtorMonth)} พ.ศ. ${esc(year)} (กรณีลูกหนี้)</div>
      <div style="text-align:center;font-size:11.5px;margin-bottom:8px;">ประจำเดือน ${esc(creditorMonth)} พ.ศ. ${esc(year)} (กรณีเจ้าหนี้)</div>

      <table style="width:100%;border-collapse:collapse;font-size:9.5px;text-align:right;" border="1">
        <thead>
          <tr style="background:#f1f5f9;text-align:center;font-weight:700;">
            <th rowspan="3" style="border:1px solid #334155;padding:3px;width:24px;">ที่</th>
            <th rowspan="3" style="border:1px solid #334155;padding:3px;min-width:110px;">ชื่อ - สกุล</th>
            <th colspan="7" style="border:1px solid #334155;padding:3px;">ลูกหนี้</th>
            <th colspan="3" style="border:1px solid #334155;padding:3px;">เจ้าหนี้</th>
            <th rowspan="2" style="border:1px solid #334155;padding:3px;">สถานะ</th>
            <th rowspan="2" style="border:1px solid #334155;padding:3px;">รวมชำระสุทธิ</th>
          </tr>
          <tr style="background:#f8fafc;text-align:center;font-weight:700;">
            <th style="border:1px solid #334155;padding:2px;">ประเภท</th>
            <th style="border:1px solid #334155;padding:2px;">ต้นยกมา</th>
            <th style="border:1px solid #334155;padding:2px;">งวด</th>
            <th style="border:1px solid #334155;padding:2px;">ชำระต้น</th>
            <th style="border:1px solid #334155;padding:2px;">ดอกเบี้ย</th>
            <th style="border:1px solid #334155;padding:2px;">รวมชำระ</th>
            <th style="border:1px solid #334155;padding:2px;">ต้นยกไป</th>
            <th style="border:1px solid #334155;padding:2px;">สะสมยกมา</th>
            <th style="border:1px solid #334155;padding:2px;">ส่งเดือนนี้</th>
            <th style="border:1px solid #334155;padding:2px;">สะสมยกไป</th>
          </tr>
          <tr style="background:#f8fafc;text-align:center;font-size:8.5px;color:#475569;">
            <th style="border:1px solid #334155;padding:2px;">กู้</th>
            <th style="border:1px solid #334155;padding:2px;">1</th>
            <th style="border:1px solid #334155;padding:2px;">-</th>
            <th style="border:1px solid #334155;padding:2px;">2</th>
            <th style="border:1px solid #334155;padding:2px;">3</th>
            <th style="border:1px solid #334155;padding:2px;">4=(2+3)</th>
            <th style="border:1px solid #334155;padding:2px;">5=(1-2)</th>
            <th style="border:1px solid #334155;padding:2px;">6</th>
            <th style="border:1px solid #334155;padding:2px;">7</th>
            <th style="border:1px solid #334155;padding:2px;">8=(6+7)</th>
            <th style="border:1px solid #334155;padding:2px;">9=(8-5)</th>
            <th style="border:1px solid #334155;padding:2px;">10=(4+7)</th>
          </tr>
        </thead>
        <tbody>
          ${(rows || []).map(r => `
            <tr>
              <td style="border:1px solid #64748b;padding:3px;text-align:center;">${esc(r.no)}</td>
              <td style="border:1px solid #64748b;padding:3px;text-align:left;">${esc(r.member.prefix + r.member.fullNameOnly)}</td>
              <td style="border:1px solid #64748b;padding:3px;text-align:center;">${esc(r.loanType)}</td>
              <td style="border:1px solid #64748b;padding:3px;">${r.pBF ? fmt(r.pBF) : '-'}</td>
              <td style="border:1px solid #64748b;padding:3px;text-align:center;">${esc(r.inst)}</td>
              <td style="border:1px solid #64748b;padding:3px;">${r.pPaid ? fmt(r.pPaid) : '-'}</td>
              <td style="border:1px solid #64748b;padding:3px;">${r.interest ? fmt(r.interest, 2) : '-'}</td>
              <td style="border:1px solid #64748b;padding:3px;">${r.debtPay ? fmt(r.debtPay, 2) : '-'}</td>
              <td style="border:1px solid #64748b;padding:3px;">${r.pCF ? fmt(r.pCF) : '-'}</td>
              <td style="border:1px solid #64748b;padding:3px;">${r.isPrimary ? fmt(r.sBF) : ''}</td>
              <td style="border:1px solid #64748b;padding:3px;">${r.isPrimary ? fmt(r.sPaid) : ''}</td>
              <td style="border:1px solid #64748b;padding:3px;">${r.isPrimary ? fmt(r.sCF) : ''}</td>
              <td style="border:1px solid #64748b;padding:3px;">${fmt(r.statusNet)}</td>
              <td style="border:1px solid #64748b;padding:3px;font-weight:700;">${fmt(r.netPayable, 2)}</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr style="background:#f1f5f9;font-weight:700;">
            <td colspan="3" style="border:1px solid #334155;padding:4px;text-align:center;">รวมทั้งสิ้น</td>
            <td style="border:1px solid #334155;padding:4px;">${fmt(totals.pBF)}</td>
            <td style="border:1px solid #334155;padding:4px;"></td>
            <td style="border:1px solid #334155;padding:4px;">${fmt(totals.pPaid)}</td>
            <td style="border:1px solid #334155;padding:4px;">${fmt(totals.interest, 2)}</td>
            <td style="border:1px solid #334155;padding:4px;">${fmt(totals.debtPay, 2)}</td>
            <td style="border:1px solid #334155;padding:4px;">${fmt(totals.pCF)}</td>
            <td style="border:1px solid #334155;padding:4px;">${fmt(totals.sBF)}</td>
            <td style="border:1px solid #334155;padding:4px;">${fmt(totals.sPaid)}</td>
            <td style="border:1px solid #334155;padding:4px;">${fmt(totals.sCF)}</td>
            <td style="border:1px solid #334155;padding:4px;">${fmt(totals.statusNet)}</td>
            <td style="border:1px solid #334155;padding:4px;">${fmt(totals.netPayable, 2)}</td>
          </tr>
        </tfoot>
      </table>

      ${guarantorLoans.length ? `
      <div style="margin-top:12px;">
        <div style="font-weight:700;margin-bottom:4px;">รายการค้ำประกัน จนถึง เดือน ${esc(creditorMonth)} ${esc(year)}</div>
        <table style="width:100%;border-collapse:collapse;font-size:9.5px;" border="1">
          <thead>
            <tr style="background:#f8fafc;">
              <th style="border:1px solid #64748b;padding:3px;width:30px;">ที่</th>
              <th style="border:1px solid #64748b;padding:3px;text-align:left;">ชื่อ-นามสกุล ผู้ค้ำประกัน</th>
              <th style="border:1px solid #64748b;padding:3px;text-align:left;">รายละเอียดการค้ำประกัน</th>
            </tr>
          </thead>
          <tbody>
            ${guarantorLoans.map((l, idx) => `
              <tr>
                <td style="border:1px solid #64748b;padding:3px;text-align:center;">${idx + 1}</td>
                <td style="border:1px solid #64748b;padding:3px;">${esc(l.guarantorName)}</td>
                <td style="border:1px solid #64748b;padding:3px;">ค้ำประกัน ${esc(getBorrowerName(l.memberId))} จำนวน ${fmt(l.guaranteedAmount || l.remaining)} บาท (${l.type === 'emergency' ? 'ฉุกเฉิน' : 'ปกติ'})</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ` : ''}

      <!-- ส่วนรับรองเอกสาร 3 ระดับ ตรงตามชีต Excel เดิม -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:26px;text-align:center;font-size:11px;">
        <div>
          <div>ลงชื่อ..............................................................ผู้ทำบัญชี</div>
          <div style="margin-top:4px;">(${esc(period?.preparedBy || 'นางสาวอัสมา  สุดศรี')})</div>
          <div>เหรัญญิก</div>
        </div>
        <div>
          <div>ลงชื่อ..............................................................ผู้ตรวจบัญชี</div>
          <div style="margin-top:4px;">(............................................................)</div>
          <div>คณะกรรมการ</div>
        </div>
      </div>
      <div style="text-align:center;margin-top:22px;font-size:11px;">
        <div>ลงชื่อ..............................................................</div>
        <div style="margin-top:4px;">(${esc(period?.approvedBy || DEFAULT_CHAIRMAN_NAME)})</div>
        <div>ประธานสวัสดิการครู</div>
      </div>
    </div>
    `;
  }

  // ==========================================================================
  // 8. SCALING WRAPPER, PRINT/PDF ENGINE & DIGITAL SIGNATURE PAD
  // ==========================================================================

  /**
   * หุ้มกระดาษ A4 สำหรับการแสดงตัวอย่างแบบย่อ-ขยายบนหน้าจอ (ไม่กระทบตอนสั่งพิมพ์)
   */
  function wrapScaledA4(sheetHtml, zoom = 0.72) {
    const z = Math.min(1.15, Math.max(0.35, Number(zoom) || 0.72));
    const widthPx = Math.round(794 * z);
    const heightPx = Math.round(1123 * z);
    return `
      <div class="a4-scale-container" style="width:${widthPx}px;min-height:${heightPx}px;margin:0 auto;">
        <div class="a4-scale-inner" style="transform:scale(${z});width:210mm;">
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
   * สั่งพิมพ์หรือบันทึกเป็น PDF ชุดเอกสารคำขอกู้ทั้งชุด (แผ่นที่ 1 + สัญญากู้ + สัญญาค้ำถ้ามี)
   */
  function printDocumentSet(formData, reviewMeta = {}, options = {}) {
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
   * สั่งพิมพ์รายงานบัญชีคุมประจำเดือน 16 คอลัมน์
   */
  function printMonthlyLedgerReport(rows, totals, period, activeLoans = [], members = []) {
    const root = ensurePrintRoot();
    root.innerHTML = buildMonthlyLedgerReportHTML(rows, totals, period, activeLoans, members);
    setTimeout(() => {
      global.print();
    }, 120);
  }

  /**
   * สร้างกระดานวาดลายเซ็นดิจิทัลบน HTML5 Canvas รองรับทั้งเมาส์และหน้าจอสัมผัส (HiDPI)
   * คืนค่า Controller: { clear(), isEmpty(), toDataURL(), loadDataURL(url), destroy() }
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

      // เก็บภาพเดิมไว้หากมีการ Resize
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
  // 9. EXPORT TO GLOBAL NAMESPACE (window.PDC_DOCS)
  // ==========================================================================
  global.PDC_DOCS = {
    DEFAULT_CHAIRMAN_NAME,
    DEFAULT_COLLEGE_NAME,
    bahtText,
    getEffectiveContractTotal,
    normalizeFormData,
    buildDoc1HTML,
    buildDoc2HTML,
    buildDoc3HTML,
    buildMonthlyLedgerReportHTML,
    wrapScaledA4,
    printDocumentSet,
    printMonthlyLedgerReport,
    createSignaturePad
  };
})(window);
