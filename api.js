/* ============================================================================
   PDC WelfarePay — ไฟล์ที่ 2/4: SECURE SUPABASE API CLIENT & SHARED UTILITIES
   ระบบสวัสดิการออมทรัพย์และสินเชื่อครู วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ
   ตำแหน่งไฟล์: วางไว้ในโฟลเดอร์เดียวกับ index.html, member.html, admin.html, chairman.html

   ส่วนประกอบภายในไฟล์:
   1. Supabase Configuration & Client Initialization (Publishable Key Only)
   2. Secure Session Token Management (sessionStorage + Auto-Logout 30 นาที)
   3. Secure RPC Caller & Error Interceptor (รองรับครบทั้ง 30 RPCs ใน supabase_schema.sql)
      - อัปเกรด adminUpdateLedger รองรับโหมดเฉพาะเดือนนี้ / เปลี่ยนถาวร / คืนค่ายอดประจำ
      - เพิ่ม adminUndoRollover (ย้อนกลับการปิดงวดล่าสุด 1-Click Undo)
      - อัปเกรด chairmanDecideRequest รองรับเลือกงวดเริ่มหักชำระ (งวดนี้ / งวดเดือนหน้า)
      - เพิ่ม guarantorConsent (ผู้ค้ำประกันยืนยันและลงลายเซ็นออนไลน์ผ่านบัญชีตนเอง)
   4. Role-Based Route Guard (ป้องกันการเปิดหน้าข้ามบทบาท member / admin / chairman)
   5. Shared Domain Formatters, Personal Loan Limit (80%) & Monthly Loan Window Helpers,
      และ 16-Column Ledger Engine (รองรับ Override & Scheduled)
   6. Reusable Banking UI Helpers, First-Login Setup, Auto-Update PWA & Notification Center
   ============================================================================ */

(function (global) {
  'use strict';

  // ==========================================================================
  // 1. SUPABASE CONFIGURATION & CONSTANTS
  // ==========================================================================
  const SUPABASE_CONFIG = {
    url: 'https://lemfvgrkkrlrkkjapude.supabase.co',
    publishableKey: 'sb_publishable_YF5TeH9zIQTuESLDMHe6rA_iJkA2vrP'
  };

  const THAI_MONTHS = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];

  const THAI_MONTHS_SHORT = [
    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
  ];

  const ROLE_PAGES = {
    member: 'member.html',
    admin: 'admin.html',
    chairman: 'chairman.html'
  };

  const SESSION_TOKEN_KEY = 'PDC_SECURE_SESSION_TOKEN';
  const SESSION_ROLE_KEY = 'PDC_SECURE_SESSION_ROLE';
  const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

  let _sbClient = null;
  let _inactivityTimer = null;
  let _inactivityBound = false;
  let _confirmCallback = null;
  let _currentUsername = '';
  let _pwModalState = { forced: false, minLength: 6, currentUsername: '', onSuccess: null };
  let _deferredInstallPrompt = null;
  let _swRegistration = null;
  let _swUpdateTimer = null;
  let _reloadingForUpdate = false;
  let _notifPollTimer = null;
  let _notifItems = [];
  let _notifUnread = 0;
  let _lastSeenNotifId = 0;

  function getSupabaseClient() {
    if (_sbClient) return _sbClient;
    if (!global.supabase || typeof global.supabase.createClient !== 'function') {
      throw new Error('ไม่พบไลบรารี Supabase SDK กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต');
    }
    _sbClient = global.supabase.createClient(
      SUPABASE_CONFIG.url,
      SUPABASE_CONFIG.publishableKey,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    return _sbClient;
  }

  // ==========================================================================
  // 2. SECURE SESSION MANAGEMENT & AUTO-LOGOUT (30 MINUTES)
  // ==========================================================================
  function getToken() {
    try {
      return global.sessionStorage.getItem(SESSION_TOKEN_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function setToken(token, role) {
    try {
      if (token) {
        global.sessionStorage.setItem(SESSION_TOKEN_KEY, token);
        if (role) global.sessionStorage.setItem(SESSION_ROLE_KEY, role);
      } else {
        global.sessionStorage.removeItem(SESSION_TOKEN_KEY);
        global.sessionStorage.removeItem(SESSION_ROLE_KEY);
      }
    } catch (e) {
      // ข้ามหากเบราว์เซอร์บล็อก sessionStorage
    }
  }

  function clearSession() {
    setToken('', '');
    stopInactivityMonitor();
  }

  function getRolePage(role) {
    return ROLE_PAGES[role] || 'index.html';
  }

  function resetInactivityTimer() {
    if (_inactivityTimer) clearTimeout(_inactivityTimer);
    if (!getToken()) return;
    _inactivityTimer = setTimeout(() => {
      showToast('ไม่มีการใช้งานเกิน 30 นาที ระบบออกจากระบบอัตโนมัติเพื่อความปลอดภัย', 'warning');
      logout(true);
    }, INACTIVITY_TIMEOUT_MS);
  }

  function startInactivityMonitor() {
    resetInactivityTimer();
    if (_inactivityBound) return;
    _inactivityBound = true;
    ['click', 'keydown', 'mousemove', 'touchstart'].forEach(ev => {
      global.addEventListener(ev, resetInactivityTimer, { passive: true });
    });
  }

  function stopInactivityMonitor() {
    if (_inactivityTimer) {
      clearTimeout(_inactivityTimer);
      _inactivityTimer = null;
    }
  }

  // ==========================================================================
  // 3. SECURE RPC CALLER (เชื่อมตรงกับฟังก์ชันทั้ง 30 ตัวใน supabase_schema.sql)
  // ==========================================================================
  async function callRpc(fnName, params = {}, options = {}) {
    const { requireToken = true, silentAuthError = false } = options;
    const client = getSupabaseClient();
    const payload = { ...params };

    if (requireToken) {
      const token = getToken();
      if (!token) {
        if (!silentAuthError) {
          clearSession();
          redirectToLogin('expired');
        }
        throw new Error('กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
      }
      payload.p_token = token;
    }

    const { data, error } = await client.rpc(fnName, payload);

    if (error) {
      const msg = String(error.message || '');
      if (msg.includes('PASSWORD_CHANGE_REQUIRED')) {
        showToast('กรุณาเปลี่ยนรหัสผ่านเริ่มต้นก่อนดำเนินการต่อ', 'warning');
        openChangePasswordModal({ forced: true });
        throw new Error('กรุณาเปลี่ยนรหัสผ่านเริ่มต้นก่อนเข้าใช้งานระบบ');
      }
      if (
        error.code === '42501' ||
        msg.includes('SESSION_INVALID') ||
        msg.includes('SESSION_EXPIRED')
      ) {
        clearSession();
        if (!silentAuthError) {
          redirectToLogin('expired');
        }
        throw new Error('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
      }
      if (msg.includes('FORBIDDEN_ROLE')) {
        throw new Error('คุณไม่มีสิทธิ์ดำเนินการในส่วนนี้');
      }
      throw new Error(msg || 'เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล Supabase');
    }

    return data;
  }

  function redirectToLogin(reason) {
    // ป้องกัน Error เมื่อเปิดทดสอบไฟล์เดี่ยวผ่าน Preview (blob: / about:)
    const protocol = String(global.location.protocol || '');
    if (protocol === 'blob:' || protocol === 'about:') {
      showToast('เซสชันหมดอายุหรือยังไม่ได้เข้าสู่ระบบ กรุณาเปิดผ่านหน้า index.html ในโฟลเดอร์โปรเจกต์', 'warning');
      return;
    }
    const cur = (global.location.pathname || '').split('/').pop() || 'index.html';
    if (cur !== 'index.html' && cur !== '') {
      const q = reason ? '?reason=' + encodeURIComponent(reason) : '';
      global.location.href = 'index.html' + q;
    }
  }

  // --- 3.1 Auth & Health RPCs ---
  async function healthCheck() {
    try {
      const data = await callRpc('rpc_health_check', {}, { requireToken: false, silentAuthError: true });
      return { ok: Boolean(data && data.ok), data };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  async function getPublicConfig() {
    try {
      return await callRpc('rpc_get_public_config', {}, { requireToken: false, silentAuthError: true });
    } catch (err) {
      return { ok: false, allowSelfRegistration: true, requireInviteCode: true, minPasswordLength: 6 };
    }
  }

  async function verifyInviteCode(code) {
    return callRpc(
      'rpc_verify_invite_code',
      { p_code: String(code || '').trim() },
      { requireToken: false, silentAuthError: true }
    );
  }

  async function registerMember(payload) {
    return callRpc('rpc_register_member', { p_payload: payload }, { requireToken: false, silentAuthError: true });
  }

  async function login(username, password) {
    const res = await callRpc(
      'rpc_login',
      {
        p_username: String(username || '').trim().toLowerCase(),
        p_password: String(password || '')
      },
      { requireToken: false, silentAuthError: true }
    );
    if (res && res.ok && res.token && res.user) {
      setToken(res.token, res.user.role);
      _currentUsername = res.user.username || '';
      startInactivityMonitor();
    }
    return res;
  }

  async function logout(redirect = true) {
    const token = getToken();
    if (token) {
      try {
        await callRpc('rpc_logout', { p_token: token }, { requireToken: false, silentAuthError: true });
      } catch (err) {
        // ข้าม error หากเซสชันหมดอายุแล้ว
      }
    }
    clearSession();
    if (redirect) {
      global.location.href = 'index.html';
    }
  }

  async function validateSession() {
    if (!getToken()) return { ok: false };
    try {
      return await callRpc('rpc_validate_session', {}, { requireToken: true, silentAuthError: true });
    } catch (err) {
      clearSession();
      return { ok: false };
    }
  }

  async function changePassword(oldPassword, newPassword, newUsername = null) {
    const cleanUser = newUsername && String(newUsername).trim()
      ? String(newUsername).trim().toLowerCase()
      : null;
    return callRpc('rpc_change_password', {
      p_old_password: oldPassword,
      p_new_password: newPassword,
      p_new_username: cleanUser
    });
  }

  async function getBootstrap() {
    return callRpc('rpc_get_bootstrap', {});
  }

  // --- 3.2 Member RPCs ---
  async function updateMemberProfile(payload) {
    return callRpc('rpc_member_update_profile', { p_payload: payload });
  }

  async function submitLoanRequest(createdLabel, formData) {
    return callRpc('rpc_submit_loan_request', {
      p_created_label: createdLabel,
      p_form_data: formData
    });
  }

  async function cancelLoanRequest(reqId) {
    return callRpc('rpc_cancel_loan_request', { p_req_id: reqId });
  }

  /**
   * ผู้ค้ำประกันกดยืนยันยินยอมพร้อมลงลายเซ็นดิจิทัล หรือปฏิเสธการค้ำประกันผ่านบัญชีตนเอง
   * decision: 'consent' | 'decline'
   */
  async function guarantorConsent(reqId, decision, sigData = '', note = '') {
    return callRpc('rpc_guarantor_consent', {
      p_req_id: reqId,
      p_decision: decision === 'decline' ? 'decline' : 'consent',
      p_sig_data: sigData || '',
      p_note: note || ''
    });
  }

  // --- 3.3 Admin / Treasurer RPCs ---
  async function adminVerifyRequest(reqId, decision, note) {
    return callRpc('rpc_admin_verify_request', {
      p_req_id: reqId,
      p_decision: decision,
      p_note: note || ''
    });
  }

  async function adminUpsertMember(payload) {
    return callRpc('rpc_admin_upsert_member', { p_payload: payload });
  }

  async function adminResetMemberPassword(memberId, newPassword) {
    const cleanPwd = newPassword && String(newPassword).trim() ? String(newPassword).trim() : null;
    return callRpc('rpc_admin_reset_member_password', {
      p_member_id: memberId,
      p_new_password: cleanPwd
    });
  }

  async function adminAdjustSavings(memberId, txType, amount, note) {
    return callRpc('rpc_admin_adjust_savings', {
      p_member_id: memberId,
      p_tx_type: txType,
      p_amount: Number(amount) || 0,
      p_note: note || ''
    });
  }

  /**
   * ปรับยอดชำระเงินต้น (loan) หรือยอดส่งเงินสะสม (member) บนตาราง 16 คอลัมน์
   * scope:
   *  - 'this_month' (ค่าเริ่มต้น): ปรับเฉพาะงวดเดือนนี้ และรีเซ็ตกลับเป็นยอดประจำอัตโนมัติหลังปิดงวด
   *  - 'permanent': เปลี่ยนยอดส่งประจำถาวร
   *  - 'reset': คืนค่ากลับเป็นยอดส่งประจำเดิมทันที
   */
  async function adminUpdateLedger(targetType, targetId, amount, scope = 'this_month') {
    const validScope = ['this_month', 'permanent', 'reset'].includes(scope) ? scope : 'this_month';
    return callRpc('rpc_admin_update_ledger', {
      p_target_type: targetType,
      p_target_id: targetId,
      p_amount: Number(amount) || 0,
      p_scope: validScope
    });
  }

  async function adminSubmitPeriod() {
    return callRpc('rpc_admin_submit_period', {});
  }

  async function adminRolloverPeriod(snapshotRows) {
    return callRpc('rpc_admin_rollover_period', {
      p_snapshot: Array.isArray(snapshotRows) ? snapshotRows : []
    });
  }

  async function adminUndoRollover(historyId = null) {
    return callRpc('rpc_admin_undo_rollover', {
      p_history_id: historyId !== null && historyId !== undefined ? Number(historyId) : null
    });
  }

  async function adminUpsertLoan(payload) {
    return callRpc('rpc_admin_upsert_loan', { p_payload: payload });
  }

  async function adminDeleteLoan(loanId) {
    return callRpc('rpc_admin_delete_loan', { p_loan_id: loanId });
  }

  async function adminManageRequest(reqId, action, note) {
    return callRpc('rpc_admin_manage_request', {
      p_req_id: reqId,
      p_action: action,
      p_note: note || ''
    });
  }

  async function adminUpdateSystemSettings(payload) {
    return callRpc('rpc_admin_update_system_settings', { p_payload: payload });
  }

  async function adminReviewRegistration(memberId, decision, payload = {}) {
    return callRpc('rpc_admin_review_registration', {
      p_member_id: memberId,
      p_decision: decision,
      p_payload: payload || {}
    });
  }

  // --- 3.4 Chairman RPCs ---
  /**
   * ประธานพิจารณาอนุมัติ/ไม่อนุมัติคำขอกู้
   * startMode:
   *  - 'current' (ค่าเริ่มต้น): เริ่มหักชำระในงวดปัจจุบันทันที (active)
   *  - 'next': พักสัญญาไว้เริ่มหักในงวดเดือนถัดไป (scheduled) และเปิดใช้งานอัตโนมัติตอนปิดงวด
   */
  async function chairmanDecideRequest(reqId, decision, note, sigData, decidedAt, startMode = 'current') {
    const mode = startMode === 'next' ? 'next' : 'current';
    return callRpc('rpc_chairman_decide_request', {
      p_req_id: reqId,
      p_decision: decision,
      p_note: note || '',
      p_sig_data: sigData || '',
      p_decided_at: decidedAt || '',
      p_start_mode: mode
    });
  }

  async function chairmanLockPeriod(approvedAt) {
    return callRpc('rpc_chairman_lock_period', {
      p_approved_at: approvedAt || new Date().toLocaleString('th-TH')
    });
  }

  // --- 3.5 Notification RPCs ---
  async function getNotifications() {
    return callRpc('rpc_get_notifications', {}, { requireToken: true, silentAuthError: true });
  }

  async function markNotificationsRead(notifId = null) {
    return callRpc(
      'rpc_mark_notifications_read',
      { p_notif_id: notifId },
      { requireToken: true, silentAuthError: true }
    );
  }

  // ==========================================================================
  // 4. ROLE-BASED ROUTE GUARD (ตรวจสิทธิ์ก่อนโหลดข้อมูลเข้าหน้า member/admin/chairman)
  // ==========================================================================
  async function requireAuth(expectedRole) {
    const token = getToken();
    if (!token) {
      redirectToLogin('unauthorized');
      return null;
    }

    showGlobalLoader(true, 'กำลังตรวจสอบสิทธิ์และโหลดข้อมูลอย่างปลอดภัย...');
    try {
      const res = await getBootstrap();
      if (!res || !res.ok || !res.currentUser) {
        clearSession();
        redirectToLogin('expired');
        return null;
      }

      if (expectedRole && res.currentUser.role !== expectedRole) {
        const dest = getRolePage(res.currentUser.role);
        global.location.href = dest;
        return null;
      }

      startInactivityMonitor();
      initNotificationCenter();
      _currentUsername = res.currentUser.username || '';

      // บังคับตั้งค่าชื่อผู้ใช้งาน (แก้ไขได้ครั้งแรก) และเปลี่ยนรหัสผ่านเริ่มต้นทันที (ครบทุกหน้า member/admin/chairman)
      if (res.currentUser.mustChangePassword) {
        const minLen = Number(res.systemSettings?.minPasswordLength) || 6;
        setTimeout(() => {
          openChangePasswordModal({
            forced: true,
            minLength: minLen,
            currentUsername: res.currentUser.username || '',
            onSuccess: (updatedUsername) => {
              if (res.currentUser) {
                res.currentUser.mustChangePassword = false;
                if (updatedUsername) res.currentUser.username = updatedUsername;
              }
            }
          });
        }, 120);
      }

      return res;
    } catch (err) {
      clearSession();
      redirectToLogin('expired');
      return null;
    } finally {
      showGlobalLoader(false);
    }
  }

  // ==========================================================================
  // 5. SHARED DOMAIN UTILITIES, PERSONAL LOAN LIMIT (80%), LOAN WINDOW & LEDGER ENGINE
  // ==========================================================================
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmt(num, decimals = 0) {
    const n = Number(num);
    if (!Number.isFinite(n)) return '0';
    return n.toLocaleString('th-TH', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function memberFullName(member) {
    if (!member) return '-';
    return `${member.prefix || ''}${member.fullNameOnly || ''}`.trim();
  }

  /**
   * คำนวณปี พ.ศ. แยกฝั่งลูกหนี้และฝั่งเจ้าหนี้อัตโนมัติ
   * กรณีงวดคร่อมปี (เช่น ลูกหนี้ ธันวาคม [11] / เจ้าหนี้ มกราคม [0] ปี 2570)
   * ปี พ.ศ. ฝั่งลูกหนี้จะลดลง 1 ปี เป็น 2569 โดยอัตโนมัติ
   */
  function getPeriodYears(period) {
    const creditorYear = Number(period?.year) || (new Date().getFullYear() + 543);
    const dIdx = Number(period?.debtorMonthIndex ?? 0);
    const cIdx = Number(period?.creditorMonthIndex ?? 0);
    const debtorYear = dIdx > cIdx ? creditorYear - 1 : creditorYear;
    return { debtorYear, creditorYear };
  }

  function getPeriodLabel(period) {
    if (!period) return '-';
    const dIdx = Number(period.debtorMonthIndex);
    const cIdx = Number(period.creditorMonthIndex);
    const dM = THAI_MONTHS[dIdx] || '-';
    const cM = THAI_MONTHS[cIdx] || '-';
    const { debtorYear, creditorYear } = getPeriodYears(period);
    return `ลูกหนี้: ${dM} ${debtorYear} | เจ้าหนี้: ${cM} ${creditorYear}`;
  }

  function getNowThaiLabel(period) {
    const now = new Date();
    const mIdx = period ? Number(period.creditorMonthIndex) : now.getMonth();
    const yr = period ? Number(period.year) : now.getFullYear() + 543;
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${now.getDate()} ${THAI_MONTHS_SHORT[mIdx] || ''} ${yr} ${hh}:${mm}`;
  }

  function getLoanTypeLabel(type) {
    const map = {
      additional: 'กู้เพิ่มเติม',
      general: 'กู้ทั่วไป',
      normal: 'กู้ปกติ',
      emergency: 'กู้ฉุกเฉิน'
    };
    return map[type] || type || '-';
  }

  function getLoanStatusBadgeHTML(status) {
    const map = {
      active: ['กำลังผ่อน', 'badge-pill badge-emerald'],
      scheduled: ['รอเริ่มหักงวดหน้า', 'badge-pill badge-amber'],
      closed: ['ปิดยอดแล้ว', 'badge-pill badge-slate'],
      refinanced: ['ทบยอดแล้ว', 'badge-pill badge-indigo']
    };
    const [label, cls] = map[status] || [status || '-', 'badge-pill badge-slate'];
    return `<span class="${cls}">${esc(label)}</span>`;
  }

  function getStatusBadgeHTML(status) {
    const map = {
      pending_admin: ['รอแอดมินตรวจบัญชี', 'badge-pill badge-amber'],
      pending_chairman: ['รอประธานอนุมัติ', 'badge-pill badge-blue'],
      approved: ['อนุมัติแล้ว', 'badge-pill badge-emerald'],
      rejected: ['ไม่อนุมัติ', 'badge-pill badge-rose'],
      cancelled: ['ยกเลิกคำขอแล้ว', 'badge-pill badge-slate']
    };
    const [label, cls] = map[status] || [status || '-', 'badge-pill badge-slate'];
    return `<span class="${cls}">${esc(label)}</span>`;
  }

  function getGuarantorConsentBadgeHTML(status) {
    const map = {
      pending_guarantor: ['รอผู้ค้ำยืนยันออนไลน์', 'badge-pill badge-amber'],
      consented: ['ผู้ค้ำลงนามยินยอมแล้ว', 'badge-pill badge-emerald'],
      declined: ['ผู้ค้ำปฏิเสธการค้ำ', 'badge-pill badge-rose'],
      not_required: ['ไม่ต้องยืนยันออนไลน์', 'badge-pill badge-slate']
    };
    const [label, cls] = map[status] || ['—', 'badge-pill badge-slate'];
    return `<span class="${cls}">${esc(label)}</span>`;
  }

  function getPeriodStatusBadgeHTML(status) {
    const map = {
      open: ['กำลังเปิดบันทึกงวด', 'badge-pill badge-blue'],
      submitted_to_chairman: ['ส่งเสนอประธานแล้ว', 'badge-pill badge-amber'],
      locked: ['ประธานรับรองแล้ว (พร้อมปิดงวด)', 'badge-pill badge-emerald']
    };
    const [label, cls] = map[status] || [status || '-', 'badge-pill badge-slate'];
    return `<span class="${cls}">${esc(label)}</span>`;
  }

  function getTxTypeMeta(txType) {
    const map = {
      monthly_deposit: { label: 'ส่งเงินสะสมประจำเดือน', cls: 'badge-blue', sign: '+' },
      deposit: { label: 'ฝากเงินสะสมเพิ่ม', cls: 'badge-emerald', sign: '+' },
      withdrawal: { label: 'ถอนเงินสะสม', cls: 'badge-rose', sign: '-' },
      resign_refund: { label: 'คืนเงินสะสม (ลาออก)', cls: 'badge-rose', sign: '-' },
      dividend: { label: 'เงินปันผล / เฉลี่ยคืน', cls: 'badge-pink', sign: '+' },
      adjustment: { label: 'ปรับปรุงยอดบัญชี', cls: 'badge-slate', sign: '' }
    };
    return map[txType] || { label: txType || '-', cls: 'badge-slate', sign: '' };
  }

  function hasNumericOverride(val) {
    return val !== null && val !== undefined && val !== '' && Number.isFinite(Number(val));
  }

  /**
   * คำนวณวงเงินส่วนตัวที่สมาชิกสามารถกู้ได้ (ตรงกับสูตรฝั่งเซิร์ฟเวอร์ใน rpc_submit_loan_request 100%)
   * สูตร: FLOOR( MAX(0, เงินสะสมปัจจุบัน - หนี้เงินกู้คงเหลือรอบก่อนหน้าทั้งหมด) × (สัดส่วน% / 100) )
   * ค่าเริ่มต้นสัดส่วน = 80% (ปรับเปลี่ยนได้โดยแอดมินในแท็บตั้งค่าระบบ)
   */
  function computePersonalLoanLimit(user, loans = [], systemSettings = {}) {
    const savings = Math.max(0, Number(user?.savings) || 0);
    const uid = user?.id || '';
    const myObligationLoans = (loans || []).filter(
      l => l.memberId === uid && (l.status === 'active' || l.status === 'scheduled') && Number(l.remaining) > 0
    );

    const activeDebt = myObligationLoans
      .filter(l => l.status === 'active')
      .reduce((s, l) => s + (Number(l.remaining) || 0), 0);

    const scheduledDebt = myObligationLoans
      .filter(l => l.status === 'scheduled')
      .reduce((s, l) => s + (Number(l.remaining) || 0), 0);

    const existingDebt = Math.round((activeDebt + scheduledDebt) * 100) / 100;
    const remainingSavings = Math.max(0, Math.round((savings - existingDebt) * 100) / 100);

    const rawPct = systemSettings?.loanLimitPercent;
    const limitPercent = Math.min(100, Math.max(0, rawPct !== undefined && rawPct !== null && rawPct !== '' ? Number(rawPct) : 80));
    const borrowableLimit = Math.floor(remainingSavings * (limitPercent / 100));
    const enforceLoanLimit = Boolean(systemSettings?.enforceLoanLimit);

    return {
      savings,
      activeDebt: Math.round(activeDebt * 100) / 100,
      scheduledDebt: Math.round(scheduledDebt * 100) / 100,
      existingDebt,
      remainingSavings,
      limitPercent,
      borrowableLimit,
      enforceLoanLimit
    };
  }

  /**
   * ตรวจสอบสถานะระยะเวลาเปิดรับคำขอกู้ประจำเดือน (อ้างอิงเวลาประเทศไทย Asia/Bangkok)
   * เพื่อให้แอดมินกำหนดช่วงวันยื่นกู้ในแต่ละเดือน และมีเวลาเตรียมบัญชีเสนอประธาน
   */
  function getLoanWindowStatus(systemSettings = {}, nowDate = new Date()) {
    const enabled = systemSettings?.loanWindowEnabled !== false;
    const startDay = Math.min(31, Math.max(1, Number(systemSettings?.loanWindowStartDay ?? 1) || 1));
    const endDay = Math.min(31, Math.max(1, Number(systemSettings?.loanWindowEndDay ?? 20) || 20));
    const blockOutside = systemSettings?.loanWindowBlockOutside !== false;
    const defaultNote = `เปิดรับคำขอกู้ทุกวันที่ ${startDay} - ${endDay} ของเดือน เพื่อให้เหรัญญิกตรวจสอบบัญชีและเสนอประธานพิจารณา`;
    const note = String(systemSettings?.loanWindowNote || '').trim() || defaultNote;

    const d = nowDate instanceof Date ? nowDate : new Date();
    let todayDay = d.getDate();
    let currentMonthIdx = d.getMonth();
    let currentYearAD = d.getFullYear();

    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Bangkok',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric'
      }).formatToParts(d);
      const pDay = Number(parts.find(p => p.type === 'day')?.value);
      const pMonth = Number(parts.find(p => p.type === 'month')?.value);
      const pYear = Number(parts.find(p => p.type === 'year')?.value);
      if (Number.isFinite(pDay) && pDay >= 1) todayDay = pDay;
      if (Number.isFinite(pMonth) && pMonth >= 1) currentMonthIdx = pMonth - 1;
      if (Number.isFinite(pYear) && pYear >= 2000) currentYearAD = pYear;
    } catch (e) {
      // Fallback ใช้วันที่ของอุปกรณ์หากเบราว์เซอร์ไม่รองรับ timeZone
    }

    const currentYearBE = currentYearAD + 543;
    const daysInCurrentMonth = new Date(currentYearAD, currentMonthIdx + 1, 0).getDate();

    let isOpen = true;
    if (enabled) {
      if (startDay <= endDay) {
        isOpen = todayDay >= startDay && todayDay <= endDay;
      } else {
        // กรณีตั้งช่วงวันคร่อมสิ้นเดือน เช่น วันที่ 25 - วันที่ 5 ของเดือนถัดไป
        isOpen = todayDay >= startDay || todayDay <= endDay;
      }
    }

    let daysRemaining = 0;
    if (enabled && isOpen) {
      if (startDay <= endDay) {
        daysRemaining = Math.max(0, Math.min(endDay, daysInCurrentMonth) - todayDay);
      } else if (todayDay <= endDay) {
        daysRemaining = Math.max(0, endDay - todayDay);
      } else {
        daysRemaining = Math.max(0, (daysInCurrentMonth - todayDay) + endDay);
      }
    }

    const canSubmit = !enabled || isOpen || !blockOutside;
    const rangeLabel = enabled
      ? `วันที่ ${startDay} - ${endDay} ของทุกเดือน`
      : 'เปิดรับคำขอกู้ตลอดทั้งเดือน (ไม่จำกัดวัน)';
    const todayLabel = `วันที่ ${todayDay} ${THAI_MONTHS[currentMonthIdx] || ''} ${currentYearBE}`;

    let statusText = '';
    if (!enabled) {
      statusText = 'เปิดรับคำขอกู้ตลอดทั้งเดือน';
    } else if (isOpen) {
      statusText = daysRemaining === 0
        ? 'เปิดรับคำขอกู้ (วันสุดท้ายของรอบเดือนนี้!)'
        : `เปิดรับคำขอกู้อยู่ (เหลือเวลาอีก ${daysRemaining} วัน)`;
    } else if (blockOutside) {
      statusText = 'ปิดรับคำขอกู้ชั่วคราว (อยู่นอกช่วงวันที่กำหนด)';
    } else {
      statusText = 'อยู่นอกช่วงวันแนะนำ (ยังยื่นคำขอได้ตามปกติ)';
    }

    return {
      enabled,
      startDay,
      endDay,
      blockOutside,
      note,
      todayDay,
      currentMonthIdx,
      currentYearBE,
      todayLabel,
      rangeLabel,
      isOpen,
      canSubmit,
      daysRemaining,
      statusText
    };
  }

  /**
   * คำนวณตารางบัญชีคุม 16 คอลัมน์ ตรงตามโครงสร้างไฟล์ Excel สวัสดิการครู 100%
   * รองรับระบบป้องกันปิดงวด 3 ชั้น:
   * - หากมีการปรับยอดเฉพาะเดือนนี้ (overrideMonthlyPrincipal / overrideMonthlySaving) จะนำมาคำนวณเฉพาะงวดปัจจุบัน
   * - สัญญาสถานะ 'scheduled' (รอเริ่มหักงวดเดือนหน้า) จะยังไม่ถูกดึงมารวมในตารางงวดนี้
   */
  function computeLedger(members, loans) {
    const activeMembers = (members || []).filter(m => m.status === 'active');
    const activeLoans = (loans || []).filter(l => l.status === 'active' && Number(l.remaining) > 0);
    const rows = [];
    let runningNo = 1;

    activeMembers.forEach(m => {
      const mLoans = activeLoans
        .filter(l => l.memberId === m.id)
        .sort((a, b) => (a.type === 'normal' ? -1 : 1));

      const baseSPaid = Number(m.monthlySaving) || 0;
      const hasSavingOverride = hasNumericOverride(m.overrideMonthlySaving);
      const effSPaid = hasSavingOverride ? Math.max(0, Number(m.overrideMonthlySaving)) : baseSPaid;

      if (mLoans.length === 0) {
        const sBF = Number(m.savings) || 0;
        const sPaid = effSPaid;
        const sCF = Math.round((sBF + sPaid) * 100) / 100;
        rows.push({
          no: runningNo++,
          isPrimary: true,
          member: m,
          loan: null,
          loanType: '—',
          pBF: 0,
          inst: '—',
          basePPaid: 0,
          hasPrincipalOverride: false,
          pPaid: 0,
          interest: 0,
          debtPay: 0,
          pCF: 0,
          sBF,
          baseSPaid,
          hasSavingOverride,
          sPaid,
          sCF,
          statusNet: sCF,
          netPayable: sPaid
        });
      } else {
        mLoans.forEach((l, idx) => {
          const isPrimary = idx === 0;
          const pBF = Number(l.remaining) || 0;
          const basePPaid = Number(l.monthlyPrincipal) || 0;
          const hasPrincipalOverride = hasNumericOverride(l.overrideMonthlyPrincipal);
          const effPPaid = hasPrincipalOverride ? Math.max(0, Number(l.overrideMonthlyPrincipal)) : basePPaid;
          const pPaid = Math.min(effPPaid, pBF);
          const interest = Math.round(pBF * 0.01 * 100) / 100;
          const debtPay = Math.round((pPaid + interest) * 100) / 100;
          const pCF = Math.max(0, Math.round((pBF - pPaid) * 100) / 100);
          const sBF = isPrimary ? (Number(m.savings) || 0) : 0;
          const sPaid = isPrimary ? effSPaid : 0;
          const sCF = Math.round((sBF + sPaid) * 100) / 100;
          const statusNet = Math.round((sCF - pCF) * 100) / 100;
          const netPayable = Math.round((debtPay + sPaid) * 100) / 100;

          rows.push({
            no: isPrimary ? runningNo++ : '',
            isPrimary,
            member: m,
            loan: l,
            loanType: l.type === 'emergency' ? 'ฉุกเฉิน' : 'ปกติ',
            pBF,
            inst: `${l.paidInstallments}/${l.totalInstallments}`,
            basePPaid,
            hasPrincipalOverride,
            pPaid,
            interest,
            debtPay,
            pCF,
            sBF,
            baseSPaid: isPrimary ? baseSPaid : 0,
            hasSavingOverride: isPrimary ? hasSavingOverride : false,
            sPaid,
            sCF,
            statusNet,
            netPayable
          });
        });
      }
    });

    const totals = rows.reduce(
      (acc, r) => {
        acc.pBF += r.pBF;
        acc.pPaid += r.pPaid;
        acc.interest += r.interest;
        acc.debtPay += r.debtPay;
        acc.pCF += r.pCF;
        acc.sBF += r.sBF;
        acc.sPaid += r.sPaid;
        acc.sCF += r.sCF;
        acc.statusNet += r.statusNet;
        acc.netPayable += r.netPayable;
        return acc;
      },
      {
        pBF: 0, pPaid: 0, interest: 0, debtPay: 0, pCF: 0,
        sBF: 0, sPaid: 0, sCF: 0, statusNet: 0, netPayable: 0
      }
    );

    Object.keys(totals).forEach(k => {
      totals[k] = Math.round(totals[k] * 100) / 100;
    });

    return { rows, totals };
  }

  function exportLedgerCSV(rows, totals, period, options = {}) {
    const { prefixName = 'บัญชีคุมสวัสดิการ', silent = false } = options || {};
    const header = [
      'ที่', 'คำนำหน้า', 'ชื่อ-สกุล', 'ประเภทการกู้',
      '1_เงินต้นยกมา', 'งวดที่', '2_ชำระเงินต้น', '3_ชำระดอกเบี้ย(1%)',
      '4_รวมชำระหนี้', '5_เงินต้นยกไป',
      '6_เงินสะสมยกมา', '7_ส่งเงินสะสมเดือนนี้', '8_เงินสะสมยกไป',
      '9_สถานะสุทธิ', '10_รวมชำระสุทธิ'
    ];

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const lines = [header.map(escapeCsv).join(',')];
    rows.forEach(r => {
      lines.push([
        r.no,
        r.member.prefix,
        r.member.fullNameOnly,
        r.loanType,
        r.pBF,
        r.inst,
        r.pPaid,
        r.interest,
        r.debtPay,
        r.pCF,
        r.isPrimary ? r.sBF : '',
        r.isPrimary ? r.sPaid : '',
        r.isPrimary ? r.sCF : '',
        r.statusNet,
        r.netPayable
      ].map(escapeCsv).join(','));
    });

    lines.push([
      '', '', 'รวมทั้งสิ้น', '',
      totals.pBF, '', totals.pPaid, totals.interest,
      totals.debtPay, totals.pCF,
      totals.sBF, totals.sPaid, totals.sCF,
      totals.statusNet, totals.netPayable
    ].map(escapeCsv).join(','));

    const monthName = period ? (THAI_MONTHS[Number(period.creditorMonthIndex)] || 'งวดปัจจุบัน') : 'งวดปัจจุบัน';
    const yearLabel = period ? period.year : '';
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prefixName}_${monthName}_${yearLabel}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    if (!silent) {
      showToast('ส่งออกไฟล์ Excel/CSV ตาราง 16 คอลัมน์เรียบร้อยแล้ว', 'success');
    }
  }

  function exportAuditLogsCSV(auditLogs) {
    const header = ['วัน-เวลา', 'ผู้ดำเนินการ', 'บทบาท', 'กิจกรรม (Action)', 'รายการอ้างอิง', 'รายละเอียด'];
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const lines = [header.map(escapeCsv).join(',')];
    (auditLogs || []).forEach(a => {
      lines.push([
        a.createdAt, a.actorName, a.actorRole, a.action, a.targetId || '-', a.detail || '-'
      ].map(escapeCsv).join(','));
    });
    const stamp = new Date().toISOString().slice(0, 10);
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PDC_AuditLogs_${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('ส่งออกไฟล์ประวัติการใช้งาน (Audit Logs CSV) เรียบร้อยแล้ว', 'success');
  }

  // ==========================================================================
  // 6. REUSABLE BANKING UI HELPERS (Toast, Loader, Confirm Modal, Password Modal)
  // ==========================================================================
  function ensureToastContainer() {
    let el = document.getElementById('toast-container');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast-container';
      el.className = 'no-print fixed top-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none';
      document.body.appendChild(el);
    }
    return el;
  }

  function showToast(message, type = 'info', duration = 3800) {
    const container = ensureToastContainer();
    const icons = {
      success: 'check-circle-2',
      error: 'alert-octagon',
      warning: 'alert-triangle',
      info: 'info'
    };
    const item = document.createElement('div');
    item.className = `toast-item ${type}`;
    item.innerHTML = `
      <i data-lucide="${icons[type] || 'info'}" class="w-5 h-5 shrink-0 mt-0.5"></i>
      <span class="flex-1 leading-snug">${esc(message)}</span>
    `;
    container.appendChild(item);
    if (global.lucide) global.lucide.createIcons();

    setTimeout(() => {
      item.style.opacity = '0';
      item.style.transform = 'translateX(12px)';
      item.style.transition = 'all 0.25s ease';
      setTimeout(() => item.remove(), 260);
    }, duration);
  }

  function showGlobalLoader(show, message = 'กำลังดำเนินการ...') {
    let el = document.getElementById('pdc-global-loader');
    if (show) {
      if (!el) {
        el = document.createElement('div');
        el.id = 'pdc-global-loader';
        el.className = 'global-loader-overlay no-print';
        el.innerHTML = `
          <div class="bg-white px-7 py-6 rounded-3xl shadow-2xl border border-slate-200 flex flex-col items-center gap-3.5">
            <div class="loading-spinner" style="width:36px;height:36px;border-width:3.5px;"></div>
            <div id="pdc-global-loader-msg" class="text-sm font-bold text-slate-800"></div>
          </div>
        `;
        document.body.appendChild(el);
      }
      const msgEl = document.getElementById('pdc-global-loader-msg');
      if (msgEl) msgEl.textContent = message;
      el.style.display = 'flex';
    } else if (el) {
      el.style.display = 'none';
    }
  }

  function ensureConfirmDialog() {
    let el = document.getElementById('pdc-confirm-modal');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pdc-confirm-modal';
      el.className = 'modal-overlay hidden no-print';
      el.innerHTML = `
        <div class="modal-panel max-w-md p-6 space-y-5">
          <div class="flex items-start gap-3.5">
            <div id="pdc-cd-icon-box" class="w-12 h-12 rounded-2xl bg-pink-100 text-pink-700 flex items-center justify-center shrink-0">
              <i data-lucide="alert-circle" class="w-6 h-6"></i>
            </div>
            <div>
              <h3 id="pdc-cd-title" class="font-bold text-lg text-slate-900 leading-snug">ยืนยันการทำรายการ</h3>
              <p id="pdc-cd-desc" class="text-sm text-slate-700 mt-1.5 leading-relaxed">-</p>
            </div>
          </div>
          <div class="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button type="button" id="pdc-cd-cancel" class="btn-outline">ยกเลิก</button>
            <button type="button" id="pdc-cd-confirm" class="btn-primary">ยืนยันดำเนินการ</button>
          </div>
        </div>
      `;
      document.body.appendChild(el);
      document.getElementById('pdc-cd-cancel').addEventListener('click', closeConfirmDialog);
      document.getElementById('pdc-cd-confirm').addEventListener('click', async () => {
        const fn = _confirmCallback;
        closeConfirmDialog();
        if (typeof fn === 'function') await fn();
      });
    }
    return el;
  }

  function openConfirmDialog(opts) {
    const el = ensureConfirmDialog();
    const {
      title = 'ยืนยันการทำรายการ',
      desc = '',
      confirmText = 'ยืนยันดำเนินการ',
      danger = false,
      onConfirm = null
    } = opts || {};

    document.getElementById('pdc-cd-title').textContent = title;
    document.getElementById('pdc-cd-desc').textContent = desc;
    const btn = document.getElementById('pdc-cd-confirm');
    btn.textContent = confirmText;
    btn.className = danger ? 'btn-pink' : 'btn-primary';
    _confirmCallback = onConfirm;

    el.classList.remove('hidden');
    if (global.lucide) global.lucide.createIcons();
  }

  function closeConfirmDialog() {
    const el = document.getElementById('pdc-confirm-modal');
    if (el) el.classList.add('hidden');
    _confirmCallback = null;
  }

  function ensureChangePasswordModal() {
    let el = document.getElementById('pdc-password-modal');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pdc-password-modal';
      el.className = 'modal-overlay hidden no-print';
      el.innerHTML = `
        <div class="modal-panel max-w-md">
          <div class="px-6 py-4 hero-gradient text-white flex items-center justify-between">
            <h3 id="pdc-pw-title" class="font-bold text-base flex items-center gap-2">
              <i data-lucide="key-round" class="w-5 h-5"></i>
              <span id="pdc-pw-title-text">เปลี่ยนรหัสผ่านบัญชี</span>
            </h3>
            <button type="button" id="pdc-pw-close" class="p-1.5 rounded-xl hover:bg-white/20">
              <i data-lucide="x" class="w-5 h-5"></i>
            </button>
          </div>
          <form id="pdc-pw-form" class="p-6 space-y-4">
            <div id="pdc-pw-forced-alert" class="hidden p-3.5 rounded-xl bg-amber-50 border-2 border-amber-300 text-xs font-semibold text-amber-950 leading-relaxed">
              <strong>ตั้งค่าบัญชีผู้ใช้งานครั้งแรก:</strong><br/>
              คุณสามารถเปลี่ยน <strong>ชื่อผู้ใช้งาน (Username)</strong> เป็นชื่อที่จำง่าย (หรือใช้ชื่อเดิมก็ได้) และต้องตั้ง <strong>รหัสผ่านใหม่</strong> เพื่อความปลอดภัยก่อนเข้าใช้งานระบบ
            </div>
            <div id="pdc-pw-normal-info" class="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-medium text-sky-900">
              เมื่อเปลี่ยนรหัสผ่านสำเร็จ ระบบจะยกเลิกการเข้าสู่ระบบในอุปกรณ์อื่นทั้งหมดโดยอัตโนมัติ
            </div>
            <div id="pdc-pw-username-wrap" class="hidden p-3.5 rounded-xl bg-bankBlue-50/80 border border-bankBlue-200 space-y-1.5">
              <label for="pdc-pw-username" class="form-label mb-0 text-bankBlue-800">ชื่อผู้ใช้งาน (Username) — แก้ไขให้จำง่ายได้ *</label>
              <input id="pdc-pw-username" type="text" autocomplete="username" pattern="[a-zA-Z0-9._-]{3,32}" class="form-input font-mono font-bold text-bankBlue-700" placeholder="เช่น somchai หรือชื่อเล่นภาษาอังกฤษ" />
              <div class="text-[11px] text-slate-600">ใช้ภาษาอังกฤษพิมพ์เล็ก ตัวเลข จุด (.) หรือขีดล่าง (_) ความยาว 3-32 ตัวอักษร (ไม่เว้นวรรค)</div>
            </div>
            <div>
              <label class="form-label">รหัสผ่านเดิม (หรือรหัสผ่านเริ่มต้น) *</label>
              <input id="pdc-pw-old" type="password" required autocomplete="current-password" class="form-input" placeholder="กรอกรหัสผ่านเดิม" />
            </div>
            <div>
              <label id="pdc-pw-new-label" class="form-label">รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร) *</label>
              <input id="pdc-pw-new" type="password" required minlength="6" autocomplete="new-password" class="form-input" placeholder="ตั้งรหัสผ่านใหม่ที่ไม่ซ้ำรหัสเดิม" />
            </div>
            <div>
              <label class="form-label">ยืนยันรหัสผ่านใหม่ *</label>
              <input id="pdc-pw-confirm" type="password" required minlength="6" autocomplete="new-password" class="form-input" placeholder="กรอกรหัสผ่านใหม่อีกครั้ง" />
            </div>
            <div class="flex items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
              <button type="button" id="pdc-pw-logout" class="hidden btn-danger text-xs">
                <i data-lucide="log-out" class="w-4 h-4"></i>
                <span>ออกจากระบบ</span>
              </button>
              <div class="flex items-center gap-2 ml-auto">
                <button type="button" id="pdc-pw-cancel" class="btn-outline">ยกเลิก</button>
                <button type="submit" id="pdc-pw-submit" class="btn-primary">บันทึกและเข้าใช้งาน</button>
              </div>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(el);
      document.getElementById('pdc-pw-close').addEventListener('click', () => {
        if (!_pwModalState.forced) closeChangePasswordModal();
      });
      document.getElementById('pdc-pw-cancel').addEventListener('click', () => {
        if (!_pwModalState.forced) closeChangePasswordModal();
      });
      document.getElementById('pdc-pw-logout').addEventListener('click', () => logout(true));
      document.getElementById('pdc-pw-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const oldP = document.getElementById('pdc-pw-old').value;
        const newP = document.getElementById('pdc-pw-new').value;
        const cfmP = document.getElementById('pdc-pw-confirm').value;
        const newU = _pwModalState.forced
          ? document.getElementById('pdc-pw-username').value.trim().toLowerCase()
          : null;
        const minLen = _pwModalState.minLength || 6;

        if (_pwModalState.forced) {
          if (!newU || !/^[a-z0-9._-]{3,32}$/.test(newU)) {
            showToast('ชื่อผู้ใช้งานต้องเป็นภาษาอังกฤษพิมพ์เล็กหรือตัวเลข 3-32 ตัวอักษร (ห้ามเว้นวรรค)', 'error');
            return;
          }
        }
        if (newP !== cfmP) {
          showToast('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน', 'error');
          return;
        }
        if (newP.length < minLen) {
          showToast(`รหัสผ่านใหม่ต้องมีอย่างน้อย ${minLen} ตัวอักษร`, 'error');
          return;
        }
        if (newP === oldP) {
          showToast('รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม', 'error');
          return;
        }

        const btn = document.getElementById('pdc-pw-submit');
        btn.disabled = true;
        btn.textContent = 'กำลังบันทึก...';
        try {
          const res = await changePassword(oldP, newP, newU);
          if (!res || !res.ok) {
            showToast(res?.error || 'บันทึกข้อมูลไม่สำเร็จ', 'error');
            return;
          }
          const finalUsername = res.username || _pwModalState.currentUsername || _currentUsername;
          if (finalUsername) _currentUsername = finalUsername;

          const cb = _pwModalState.onSuccess;
          _pwModalState.forced = false;
          closeChangePasswordModal();
          const banner = document.getElementById('must-change-pwd-banner');
          if (banner) banner.classList.add('hidden');
          showToast(
            res.usernameChanged
              ? `บันทึกสำเร็จ! ชื่อผู้ใช้งานใหม่ของคุณคือ "@${finalUsername}" และเปลี่ยนรหัสผ่านแล้ว`
              : 'เปลี่ยนรหัสผ่านใหม่เรียบร้อยแล้ว พร้อมเข้าใช้งานระบบ!',
            'success',
            5000
          );
          if (typeof cb === 'function') await cb(finalUsername);
        } catch (err) {
          showToast(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล', 'error');
        } finally {
          btn.disabled = false;
          btn.textContent = _pwModalState.forced ? 'บันทึกและเข้าใช้งาน' : 'บันทึกรหัสผ่านใหม่';
        }
      });
    }
    return el;
  }

  function openChangePasswordModal(options = {}) {
    const el = ensureChangePasswordModal();
    const forced = Boolean(options && options.forced);
    const minLength = Math.max(4, Number(options?.minLength) || 6);
    const curUser = String(options?.currentUsername || _currentUsername || '').trim();
    _pwModalState = { forced, minLength, currentUsername: curUser, onSuccess: options?.onSuccess || null };

    document.getElementById('pdc-pw-title-text').textContent = forced
      ? 'ตั้งค่าชื่อผู้ใช้ & รหัสผ่านครั้งแรก'
      : 'เปลี่ยนรหัสผ่านบัญชี';
    document.getElementById('pdc-pw-submit').textContent = forced
      ? 'บันทึกและเข้าใช้งาน'
      : 'บันทึกรหัสผ่านใหม่';

    const userWrap = document.getElementById('pdc-pw-username-wrap');
    const userInput = document.getElementById('pdc-pw-username');
    userWrap.classList.toggle('hidden', !forced);
    userInput.required = forced;
    userInput.value = curUser;

    document.getElementById('pdc-pw-old').value = '';
    document.getElementById('pdc-pw-new').value = '';
    document.getElementById('pdc-pw-confirm').value = '';
    document.getElementById('pdc-pw-new').minLength = minLength;
    document.getElementById('pdc-pw-confirm').minLength = minLength;
    document.getElementById('pdc-pw-new-label').textContent = `รหัสผ่านใหม่ (อย่างน้อย ${minLength} ตัวอักษร) *`;

    document.getElementById('pdc-pw-close').classList.toggle('hidden', forced);
    document.getElementById('pdc-pw-cancel').classList.toggle('hidden', forced);
    document.getElementById('pdc-pw-logout').classList.toggle('hidden', !forced);
    document.getElementById('pdc-pw-forced-alert').classList.toggle('hidden', !forced);
    document.getElementById('pdc-pw-normal-info').classList.toggle('hidden', forced);

    el.classList.remove('hidden');
    if (global.lucide) global.lucide.createIcons();
  }

  function closeChangePasswordModal() {
    if (_pwModalState.forced) return;
    const el = document.getElementById('pdc-password-modal');
    if (el) el.classList.add('hidden');
  }

  // ==========================================================================
  // 6.5 PWA INSTALLER, AUTO-UPDATE SERVICE WORKER & NOTIFICATION CENTER
  // ==========================================================================
  function isStandaloneMode() {
    return (
      (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) ||
      Boolean(global.navigator && global.navigator.standalone)
    );
  }

  function isIOSDevice() {
    return /iphone|ipad|ipod/i.test(global.navigator.userAgent || '');
  }

  async function registerServiceWorker() {
    try {
      const proto = String(global.location.protocol || '');
      if (proto !== 'https:' && proto !== 'http:') return;
      if (!('serviceWorker' in global.navigator)) return;

      const swContainer = global.navigator.serviceWorker;
      let hadController = Boolean(swContainer.controller);

      // เมื่อมี Service Worker เวอร์ชันใหม่เข้าควบคุมแทนเวอร์ชันเก่า ให้รีโหลดหน้าอัตโนมัติ 1 ครั้ง
      swContainer.addEventListener('controllerchange', () => {
        if (!hadController) {
          hadController = true;
          return;
        }
        if (_reloadingForUpdate) return;
        _reloadingForUpdate = true;
        showToast('พบระบบเวอร์ชันใหม่ กำลังอัปเดตอัตโนมัติ...', 'info', 2500);
        setTimeout(() => {
          global.location.reload();
        }, 700);
      });

      // ลงทะเบียนโดยปิด HTTP Cache ของไฟล์ sw.js เอง เพื่อให้ตรวจเจอเวอร์ชันใหม่ทันที
      _swRegistration = await swContainer.register('./sw.js', { updateViaCache: 'none' });

      const activateWaiting = (reg) => {
        if (reg && reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      };
      activateWaiting(_swRegistration);

      _swRegistration.addEventListener('updatefound', () => {
        const installing = _swRegistration.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && swContainer.controller) {
            installing.postMessage({ type: 'SKIP_WAITING' });
          }
        });
      });

      const checkForSwUpdate = () => {
        if (_swRegistration && typeof _swRegistration.update === 'function') {
          _swRegistration.update().catch(() => {});
        }
      };
      checkForSwUpdate();

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkForSwUpdate();
        }
      });

      if (!_swUpdateTimer) {
        _swUpdateTimer = setInterval(checkForSwUpdate, 15 * 60 * 1000);
      }
    } catch (err) {
      // ข้ามเงียบๆ หากเปิดผ่านไฟล์เครื่องตรงๆ (file://)
    }
  }

  function injectInstallButton() {
    if (isStandaloneMode()) return;
    if (document.getElementById('pdc-pwa-install-btn')) return;

    const refreshBtn = document.getElementById('btn-refresh-data');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'pdc-pwa-install-btn';
    btn.title = 'ติดตั้งแอปลงหน้าจอโฮม (PWA)';

    if (refreshBtn && refreshBtn.parentElement) {
      btn.className = 'p-2.5 sm:px-3.5 sm:py-2 rounded-xl border border-bankBlue-300 bg-bankBlue-50 hover:bg-bankBlue-100 text-bankBlue-700 text-xs font-bold flex items-center gap-1.5 transition';
      btn.innerHTML = '<i data-lucide="smartphone" class="w-4 h-4"></i><span class="hidden xl:inline">ติดตั้งแอป</span>';
      refreshBtn.parentElement.insertBefore(btn, refreshBtn);
    } else {
      btn.className = 'no-print fixed bottom-4 right-4 z-40 btn-primary py-2.5 px-4 text-xs shadow-xl';
      btn.innerHTML = '<i data-lucide="download" class="w-4 h-4"></i><span>ติดตั้งเป็นแอป (PWA)</span>';
      document.body.appendChild(btn);
    }

    btn.addEventListener('click', triggerPwaInstall);
    if (global.lucide) global.lucide.createIcons();
  }

  async function triggerPwaInstall() {
    if (_deferredInstallPrompt) {
      _deferredInstallPrompt.prompt();
      const choice = await _deferredInstallPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') {
        showToast('กำลังติดตั้งแอป PDC WelfarePay ลงบนอุปกรณ์ของคุณ!', 'success');
        const btn = document.getElementById('pdc-pwa-install-btn');
        if (btn) btn.remove();
      }
      _deferredInstallPrompt = null;
      return;
    }

    const desc = isIOSDevice()
      ? 'สำหรับ iPhone / iPad (Safari): แตะปุ่ม "แชร์" (สี่เหลี่ยมมีลูกศรชี้ขึ้นด้านล่าง) แล้วเลือก "เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)" เพื่อใช้งานแบบแอปเต็มหน้าจอ'
      : 'คุณสามารถติดตั้งแอปได้จากไอคอนรูปหน้าจอ/เครื่องหมาย (+) ที่มุมขวาของแถบที่อยู่เว็บ หรือกดเมนูเบราว์เซอร์แล้วเลือก "ติดตั้งแอป / เพิ่มลงหน้าจอหลัก"';
    openConfirmDialog({
      title: 'วิธีติดตั้งแอป PDC WelfarePay (PWA)',
      desc,
      confirmText: 'รับทราบ',
      onConfirm: () => {}
    });
  }

  function playNotificationChime() {
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [880, 1174.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.001, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.24);
      });
    } catch (e) {
      // ข้ามหากเบราว์เซอร์บล็อกเสียงก่อนมีการคลิก
    }
  }

  async function requestDeviceNotificationPermission() {
    if (!('Notification' in global)) {
      showToast('เบราว์เซอร์นี้ยังไม่รองรับการแจ้งเตือนบนหน้าจออุปกรณ์ (แต่แจ้งเตือนกระดิ่งในแอปยังทำงานปกติ)', 'warning');
      return 'unsupported';
    }
    try {
      const perm = await global.Notification.requestPermission();
      updateNotifPermUI();
      if (perm === 'granted') {
        showToast('เปิดการแจ้งเตือนบนอุปกรณ์เรียบร้อยแล้ว!', 'success');
        await showDeviceNotification(
          'เปิดใช้งานแจ้งเตือน PDC WelfarePay แล้ว',
          'ระบบจะแจ้งเตือนทันทีเมื่อมีคำขอกู้ การอนุมัติ หรือการปิดงวดบัญชีใหม่'
        );
      } else if (perm === 'denied') {
        showToast('คุณได้ปิดสิทธิ์แจ้งเตือนไว้ สามารถเปิดใหม่ได้ในการตั้งค่าเบราว์เซอร์', 'warning');
      }
      return perm;
    } catch (err) {
      return 'default';
    }
  }

  async function showDeviceNotification(title, body, targetUrl = '') {
    if (!('Notification' in global) || global.Notification.permission !== 'granted') return;
    const opts = {
      body: String(body || ''),
      icon: './icon-192.png',
      badge: './icon-192.png',
      vibrate: [150, 80, 150],
      data: { url: targetUrl || global.location.href }
    };
    try {
      if (_swRegistration && typeof _swRegistration.showNotification === 'function') {
        await _swRegistration.showNotification(title, opts);
      } else {
        new global.Notification(title, opts);
      }
    } catch (e) {
      // ข้ามหากระบบปฏิบัติการจำกัดการแสดงผล
    }
  }

  function ensureNotificationDrawer() {
    let drawer = document.getElementById('pdc-notif-modal');
    if (drawer) return drawer;

    drawer = document.createElement('div');
    drawer.id = 'pdc-notif-modal';
    drawer.className = 'modal-overlay hidden no-print';
    drawer.innerHTML = `
      <div class="modal-panel max-w-md">
        <div class="px-5 py-4 hero-gradient text-white flex items-center justify-between gap-2">
          <h3 class="font-bold text-base flex items-center gap-2">
            <i data-lucide="bell" class="w-5 h-5"></i>
            <span>ศูนย์การแจ้งเตือน</span>
          </h3>
          <div class="flex items-center gap-1.5">
            <button type="button" id="pdc-notif-mark-all" class="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-xs font-semibold transition">อ่านทั้งหมด</button>
            <button type="button" id="pdc-notif-close" class="p-1.5 rounded-xl hover:bg-white/20"><i data-lucide="x" class="w-5 h-5"></i></button>
          </div>
        </div>

        <div id="pdc-notif-perm-bar" class="px-5 py-3 bg-sky-50 border-b border-sky-200 flex items-center justify-between gap-2 text-xs">
          <div class="text-sky-950 font-medium leading-snug">
            <div class="font-bold">แจ้งเตือนเด้งบนหน้าจออุปกรณ์</div>
            <div id="pdc-notif-perm-text" class="text-[11px] text-sky-800">เปิดรับแจ้งเตือนเมื่อมีคำขอกู้หรือผลอนุมัติทันที</div>
          </div>
          <button type="button" id="pdc-notif-enable-btn" class="btn-blue py-1.5 px-3 text-xs shrink-0">เปิดแจ้งเตือน</button>
        </div>

        <div id="pdc-notif-list" class="p-4 overflow-y-auto max-h-[60vh] space-y-2.5 custom-scrollbar bg-slate-50"></div>
      </div>
    `;
    document.body.appendChild(drawer);

    document.getElementById('pdc-notif-close').addEventListener('click', () => drawer.classList.add('hidden'));
    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) drawer.classList.add('hidden');
    });
    document.getElementById('pdc-notif-enable-btn').addEventListener('click', requestDeviceNotificationPermission);
    document.getElementById('pdc-notif-mark-all').addEventListener('click', async () => {
      await markNotificationsRead(null);
      await fetchAndSyncNotifications(true);
      showToast('ทำเครื่องหมายอ่านแจ้งเตือนทั้งหมดแล้ว', 'info');
    });

    updateNotifPermUI();
    return drawer;
  }

  function updateNotifPermUI() {
    const bar = document.getElementById('pdc-notif-perm-bar');
    const txt = document.getElementById('pdc-notif-perm-text');
    const btn = document.getElementById('pdc-notif-enable-btn');
    if (!bar || !txt || !btn) return;

    if (!('Notification' in global)) {
      txt.textContent = 'อุปกรณ์นี้รับแจ้งเตือนผ่านกระดิ่งภายในแอป';
      btn.classList.add('hidden');
      return;
    }

    const perm = global.Notification.permission;
    if (perm === 'granted') {
      bar.className = 'px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between gap-2 text-xs';
      txt.textContent = 'เปิดการแจ้งเตือนบนอุปกรณ์เรียบร้อยแล้ว';
      btn.classList.add('hidden');
    } else if (perm === 'denied') {
      bar.className = 'px-5 py-2.5 bg-rose-50 border-b border-rose-200 flex items-center justify-between gap-2 text-xs';
      txt.textContent = 'แจ้งเตือนถูกปิดไว้ในเบราว์เซอร์ (กรุณาอนุญาตที่ไอคอนแม่กุญแจด้านบน)';
      btn.classList.add('hidden');
    } else {
      btn.classList.remove('hidden');
    }
  }

  function renderNotificationList() {
    const badge = document.getElementById('pdc-notif-badge');
    if (badge) {
      badge.textContent = _notifUnread > 99 ? '99+' : String(_notifUnread);
      badge.classList.toggle('hidden', _notifUnread <= 0);
    }

    if (global.navigator && typeof global.navigator.setAppBadge === 'function') {
      if (_notifUnread > 0) global.navigator.setAppBadge(_notifUnread).catch(() => {});
      else if (typeof global.navigator.clearAppBadge === 'function') global.navigator.clearAppBadge().catch(() => {});
    }

    const listEl = document.getElementById('pdc-notif-list');
    if (!listEl) return;

    if (!_notifItems.length) {
      listEl.innerHTML = `
        <div class="p-8 text-center text-xs text-slate-600">
          ยังไม่มีรายการแจ้งเตือนในขณะนี้
        </div>
      `;
      return;
    }

    const catStyle = {
      success: 'border-l-emerald-500 bg-white',
      warning: 'border-l-amber-500 bg-white',
      danger: 'border-l-rose-500 bg-white',
      info: 'border-l-sky-500 bg-white'
    };

    listEl.innerHTML = _notifItems.map(n => `
      <button type="button" data-notif-id="${n.id}" data-notif-tab="${esc(n.linkTab || '')}" class="w-full text-left p-3.5 rounded-2xl border border-slate-200 border-l-4 ${catStyle[n.category] || catStyle.info} ${n.isRead ? 'opacity-75' : 'shadow-xs ring-1 ring-sky-200'} hover:bg-sky-50/50 transition space-y-1">
        <div class="flex items-start justify-between gap-2">
          <div class="font-bold text-xs text-slate-900">${esc(n.title)}</div>
          ${!n.isRead ? '<span class="w-2.5 h-2.5 rounded-full bg-bankPink-600 shrink-0 mt-1"></span>' : ''}
        </div>
        <div class="text-xs text-slate-700 leading-relaxed">${esc(n.message)}</div>
        <div class="text-[10px] font-mono text-slate-500">${esc(n.createdAt)}</div>
      </button>
    `).join('');

    listEl.querySelectorAll('[data-notif-id]').forEach(itemBtn => {
      itemBtn.addEventListener('click', async () => {
        const nid = Number(itemBtn.dataset.notifId);
        const tab = itemBtn.dataset.notifTab;
        await markNotificationsRead(nid);
        document.getElementById('pdc-notif-modal').classList.add('hidden');
        if (tab) {
          const tabBtn = document.querySelector(`[data-tab="${tab}"]`);
          if (tabBtn) tabBtn.click();
        }
        await fetchAndSyncNotifications(true);
      });
    });
  }

  async function fetchAndSyncNotifications(silent = false) {
    if (!getToken()) return;
    try {
      const res = await getNotifications();
      if (!res || !res.ok) return;

      const items = Array.isArray(res.items) ? res.items : [];
      const newestId = items.length ? Number(items[0].id || 0) : 0;

      if (!silent && _lastSeenNotifId > 0 && newestId > _lastSeenNotifId) {
        const freshList = items.filter(n => Number(n.id) > _lastSeenNotifId && !n.isRead);
        if (freshList.length) {
          const top = freshList[0];
          playNotificationChime();
          showToast(`${top.title}: ${top.message}`, top.category === 'danger' ? 'error' : (top.category || 'info'), 5200);
          showDeviceNotification(top.title, top.message);
        }
      }

      if (newestId > _lastSeenNotifId) _lastSeenNotifId = newestId;
      _notifItems = items;
      _notifUnread = Number(res.unreadCount || 0);
      renderNotificationList();
    } catch (e) {
      // ข้ามเงียบๆ หากเครือข่ายสะดุดชั่วคราว
    }
  }

  function initNotificationCenter() {
    const refreshBtn = document.getElementById('btn-refresh-data');
    if (refreshBtn && refreshBtn.parentElement && !document.getElementById('pdc-notif-bell-btn')) {
      const bell = document.createElement('button');
      bell.type = 'button';
      bell.id = 'pdc-notif-bell-btn';
      bell.title = 'การแจ้งเตือน';
      bell.className = 'relative p-2.5 sm:px-3 sm:py-2 rounded-xl border border-slate-300 bg-white hover:bg-bankPink-50 hover:border-bankPink-400 text-slate-700 hover:text-bankPink-700 text-xs font-bold flex items-center gap-1.5 transition';
      bell.innerHTML = `
        <i data-lucide="bell" class="w-4 h-4"></i>
        <span id="pdc-notif-badge" class="hidden absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">0</span>
      `;
      refreshBtn.parentElement.insertBefore(bell, refreshBtn);
      bell.addEventListener('click', async () => {
        const drawer = ensureNotificationDrawer();
        drawer.classList.remove('hidden');
        updateNotifPermUI();
        await fetchAndSyncNotifications(true);
        if (global.lucide) global.lucide.createIcons();
      });
      if (global.lucide) global.lucide.createIcons();
    }

    fetchAndSyncNotifications(true);
    if (!_notifPollTimer) {
      _notifPollTimer = setInterval(() => fetchAndSyncNotifications(false), 25000);
    }
  }

  global.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    _deferredInstallPrompt = e;
    injectInstallButton();
  });

  global.addEventListener('DOMContentLoaded', () => {
    registerServiceWorker();
    if (isIOSDevice() && !isStandaloneMode()) {
      injectInstallButton();
    }
  });

  // ==========================================================================
  // 7. EXPORT TO GLOBAL NAMESPACE (window.PDC)
  // ==========================================================================
  global.PDC = {
    // Config & Constants
    SUPABASE_CONFIG,
    THAI_MONTHS,
    THAI_MONTHS_SHORT,
    ROLE_PAGES,

    // Session & Guard
    getToken,
    setToken,
    clearSession,
    getRolePage,
    requireAuth,

    // RPC API Methods (ครบทั้ง 30 ฟังก์ชัน รวม Guarantor E-Consent)
    api: {
      healthCheck,
      getPublicConfig,
      verifyInviteCode,
      registerMember,
      login,
      logout,
      validateSession,
      changePassword,
      getBootstrap,
      updateMemberProfile,
      submitLoanRequest,
      cancelLoanRequest,
      guarantorConsent,
      adminVerifyRequest,
      adminUpsertMember,
      adminReviewRegistration,
      adminResetMemberPassword,
      adminAdjustSavings,
      adminUpdateLedger,
      adminSubmitPeriod,
      adminRolloverPeriod,
      adminUndoRollover,
      adminUpsertLoan,
      adminDeleteLoan,
      adminManageRequest,
      adminUpdateSystemSettings,
      chairmanDecideRequest,
      chairmanLockPeriod,
      getNotifications,
      markNotificationsRead
    },

    // Utilities, Personal Loan Limit (80%), Monthly Loan Window & Ledger
    esc,
    fmt,
    memberFullName,
    getPeriodYears,
    getPeriodLabel,
    getNowThaiLabel,
    getLoanTypeLabel,
    getLoanStatusBadgeHTML,
    getStatusBadgeHTML,
    getGuarantorConsentBadgeHTML,
    getPeriodStatusBadgeHTML,
    getTxTypeMeta,
    computePersonalLoanLimit,
    getLoanWindowStatus,
    computeLedger,
    exportLedgerCSV,
    exportAuditLogsCSV,

    // UI Helpers
    showToast,
    showGlobalLoader,
    openConfirmDialog,
    closeConfirmDialog,
    openChangePasswordModal,
    closeChangePasswordModal,
    triggerPwaInstall,
    requestDeviceNotificationPermission,
    refreshNotifications: () => fetchAndSyncNotifications(false)
  };
})(window);
