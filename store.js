// =========================================================================
// PDC WelfarePay - Core Data Engine, Seed Data (ธ.ค.69) & A4 Form Generator
// =========================================================================
const DB_KEY = 'PDC_WELFARE_DB_V1';

const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

const INITIAL_SEED_DB = {
  config: {
    collegeName: 'วิทยาลัยเทคโนโลยีผดุงเสนาบริหารธุรกิจ',
    chairmanName: 'นายธิภัทร สุวานิช',
    treasurerName: 'นางสาวอัสมา สุดศรี',
    auditorName: 'นางสาวสุธิษา สุขเกษม',
    adminPin: '111111',
    chairmanPin: '999999',
    interestRate: 0.01, // 1% ต่อเดือน
    cashBalance: 185420.50
  },
  currentPeriod: {
    id: '2569-12',
    debtorMonth: 'พฤศจิกายน',
    debtorYear: 2569,
    creditorMonth: 'ธันวาคม',
    creditorYear: 2569,
    status: 'open', // open | submitted | approved_locked
    submittedAt: null,
    approvedAt: null,
    chairmanSign: null
  },
  members: [
    { id: 'M01', no: 1, prefix: 'นาง', fname: 'ดารารัตน์', lname: 'นิลกระ', position: 'ครู / รองประธาน', salary: 25000, age: 45, address: { no: '12', moo: '2', road: '-', tambon: 'เสนา', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 85000, monthlySaving: 1000, status: 'active' },
    { id: 'M02', no: 2, prefix: 'น.ส.', fname: 'มณีรัตน์', lname: 'จริตกล้า', position: 'ครู / เลขานุการ', salary: 22000, age: 38, address: { no: '45', moo: '1', road: '-', tambon: 'สามกอ', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 104200, monthlySaving: 1000, status: 'active' },
    { id: 'M03', no: 3, prefix: 'นาย', fname: 'อรุณ', lname: 'แช่มช้อย', position: 'ครูผู้สอน', salary: 20000, age: 42, address: { no: '88', moo: '3', road: '-', tambon: 'บ้านแพน', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 85000, monthlySaving: 1000, status: 'active' },
    { id: 'M04', no: 4, prefix: 'น.ส.', fname: 'ภัทรานิษฐ์', lname: 'พานทอง', position: 'ครูผู้สอน', salary: 21000, age: 36, address: { no: '22', moo: '4', road: '-', tambon: 'เสนา', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 89200, monthlySaving: 1000, status: 'active' },
    { id: 'M05', no: 5, prefix: 'น.ส.', fname: 'จงกล', lname: 'กาบทองปิ่นแก้ว', position: 'ครูผู้สอน', salary: 20500, age: 39, address: { no: '19', moo: '5', road: '-', tambon: 'บ้านหลวง', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 83800, monthlySaving: 1000, status: 'active' },
    { id: 'M06', no: 6, prefix: 'นาย', fname: 'นาวฤทธิ์', lname: 'ศรีลูกหว้า', position: 'ครูผู้สอน', salary: 18500, age: 34, address: { no: '99', moo: '2', road: '-', tambon: 'สามกอ', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 17400, monthlySaving: 200, status: 'active' },
    { id: 'M07', no: 7, prefix: 'น.ส.', fname: 'สุทธารัตน์', lname: 'มงคลลาภ', position: 'ครูผู้สอน', salary: 22500, age: 40, address: { no: '51', moo: '1', road: '-', tambon: 'เสนา', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 114700, monthlySaving: 1000, status: 'active' },
    { id: 'M08', no: 8, prefix: 'นาย', fname: 'ชุติเดช', lname: 'พระลักษณ์', position: 'ครูผู้สอน', salary: 20000, age: 35, address: { no: '77', moo: '3', road: '-', tambon: 'บ้านหลวง', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 22200, monthlySaving: 1000, status: 'active' },
    { id: 'M09', no: 9, prefix: 'น.ส.', fname: 'อัสมา', lname: 'สุดศรี', position: 'ครู / เหรัญญิก', salary: 21500, age: 37, address: { no: '33', moo: '2', road: '-', tambon: 'เสนา', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 92800, monthlySaving: 1000, status: 'active' },
    { id: 'M10', no: 10, prefix: 'น.ส.', fname: 'สุธิษา', lname: 'สุขเกษม', position: 'ครู / คณะกรรมการ', salary: 19500, age: 32, address: { no: '64', moo: '1', road: '-', tambon: 'บ้านแพน', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 31500, monthlySaving: 1000, status: 'active' },
    { id: 'M11', no: 11, prefix: 'นาง', fname: 'จันทร์เพ็ญ', lname: 'สุวานิช', position: 'ผู้บริหาร', salary: 35000, age: 55, address: { no: '1', moo: '1', road: '-', tambon: 'เสนา', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 236300, monthlySaving: 2000, status: 'active' },
    { id: 'M12', no: 12, prefix: 'นาย', fname: 'ธิภัทร', lname: 'สุวานิช', position: 'ผู้รับใบอนุญาต / ประธาน', salary: 40000, age: 52, address: { no: '1', moo: '1', road: '-', tambon: 'เสนา', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 99000, monthlySaving: 1000, status: 'active' },
    { id: 'M13', no: 13, prefix: 'นาง', fname: 'มยุรี', lname: 'เนื่องจากอินทร์', position: 'ครูผู้สอน', salary: 21000, age: 44, address: { no: '18', moo: '4', road: '-', tambon: 'เสนา', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 35500, monthlySaving: 500, status: 'active' },
    { id: 'M14', no: 14, prefix: 'นาย', fname: 'รุงรพี', lname: 'อ่อนพูล', position: 'ครูผู้สอน', salary: 18000, age: 30, address: { no: '29', moo: '2', road: '-', tambon: 'สามกอ', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 23700, monthlySaving: 500, status: 'active' },
    { id: 'M15', no: 15, prefix: 'นาง', fname: 'สนทิพย์', lname: 'สุทธีชัยสิทธิ์', position: 'ครูผู้สอน', salary: 23000, age: 48, address: { no: '10', moo: '3', road: '-', tambon: 'เสนา', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 5500, monthlySaving: 500, status: 'active' },
    { id: 'M16', no: 16, prefix: 'นาย', fname: 'กิตติ', lname: 'สุวานิช', position: 'บุคลากร', salary: 20000, age: 33, address: { no: '2', moo: '1', road: '-', tambon: 'เสนา', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 23000, monthlySaving: 1000, status: 'active' },
    { id: 'M17', no: 17, prefix: 'น.ส.', fname: 'ธนญา', lname: 'เซี่ยงโห', position: 'ครูผู้สอน', salary: 19000, age: 31, address: { no: '55', moo: '2', road: '-', tambon: 'บ้านแพน', amphoe: 'เสนา', province: 'พระนครศรีอยุธยา' }, pin: '123456', savingsBf: 46000, monthlySaving: 2000, status: 'active' }
  ],
  contracts: [
    { id: 'C01', memberId: 'M01', type: 'ปกติ', principalBf: 82400, paidInst: 1, totalInst: 42, mode: 'FIXED_PRINCIPAL', monthlyPrincipal: 2000, fixedTotal: 0, status: 'active' },
    { id: 'C02', memberId: 'M02', type: 'ปกติ', principalBf: 203784, paidInst: 27, totalInst: 97, mode: 'FIXED_TOTAL', monthlyPrincipal: 3962, fixedTotal: 6000, status: 'active' },
    { id: 'C03', memberId: 'M03', type: 'ปกติ', principalBf: 81800, paidInst: 2, totalInst: 83, mode: 'FIXED_PRINCIPAL', monthlyPrincipal: 1000, fixedTotal: 0, status: 'active' },
    { id: 'C04', memberId: 'M03', type: 'ฉุกเฉิน', principalBf: 7500, paidInst: 2, totalInst: 4, mode: 'FIXED_PRINCIPAL', monthlyPrincipal: 2500, fixedTotal: 0, status: 'active' },
    { id: 'C05', memberId: 'M04', type: 'ปกติ', principalBf: 71000, paidInst: 8, totalInst: 78, mode: 'FIXED_PRINCIPAL', monthlyPrincipal: 1000, fixedTotal: 0, status: 'active' },
    { id: 'C06', memberId: 'M05', type: 'ปกติ', principalBf: 68800, paidInst: 7, totalInst: 75, mode: 'FIXED_PRINCIPAL', monthlyPrincipal: 1000, fixedTotal: 0, status: 'active' },
    { id: 'C07', memberId: 'M05', type: 'ฉุกเฉิน', principalBf: 10000, paidInst: 1, totalInst: 4, mode: 'FIXED_PRINCIPAL', monthlyPrincipal: 2500, fixedTotal: 0, status: 'active' },
    { id: 'C08', memberId: 'M06', type: 'ปกติ', principalBf: 27800, paidInst: 9, totalInst: 22, mode: 'FIXED_PRINCIPAL', monthlyPrincipal: 2000, fixedTotal: 0, status: 'active' },
    { id: 'C09', memberId: 'M07', type: 'ปกติ', principalBf: 32000, paidInst: 24, totalInst: 81, mode: 'FIXED_PRINCIPAL', monthlyPrincipal: 2000, fixedTotal: 0, status: 'active' },
    { id: 'C10', memberId: 'M08', type: 'ปกติ', principalBf: 16700, paidInst: 3, totalInst: 19, mode: 'FIXED_PRINCIPAL', monthlyPrincipal: 1000, fixedTotal: 0, status: 'active' },
    { id: 'C11', memberId: 'M08', type: 'ฉุกเฉิน', principalBf: 5000, paidInst: 3, totalInst: 4, mode: 'FIXED_PRINCIPAL', monthlyPrincipal: 2500, fixedTotal: 0, status: 'active' },
    { id: 'C12', memberId: 'M09', type: 'ปกติ', principalBf: 84000, paidInst: 3, totalInst: 86, mode: 'FIXED_PRINCIPAL', monthlyPrincipal: 1000, fixedTotal: 0, status: 'active' }
  ],
  guarantors: [
    { id: 'G01', guarantorId: 'M12', borrowerId: 'M06', contractId: 'C08', loanType: 'ปกติ', amount: 34000, note: 'ค้ำเดิม 24,000 + ค้ำเพิ่ม 10,000', status: 'active' },
    { id: 'G02', guarantorId: 'M12', borrowerId: 'M02', contractId: 'C02', loanType: 'ปกติ', amount: 12000, note: 'ค้ำประกันเงินกู้ปกติ', status: 'active' },
    { id: 'G03', guarantorId: 'M13', borrowerId: 'M03', contractId: 'C04', loanType: 'ฉุกเฉิน', amount: 10000, note: 'ค้ำประกันเงินกู้ฉุกเฉิน', status: 'active' },
    { id: 'G04', guarantorId: 'M13', borrowerId: 'M06', contractId: 'C08', loanType: 'ปกติ', amount: 10000, note: 'ค้ำประกันเงินกู้ปกติ', status: 'active' },
    { id: 'G05', guarantorId: 'M04', borrowerId: 'M08', contractId: 'C11', loanType: 'ฉุกเฉิน', amount: 10000, note: 'ค้ำประกันเงินกู้ฉุกเฉิน', status: 'active' },
    { id: 'G06', guarantorId: 'M10', borrowerId: 'M05', contractId: 'C07', loanType: 'ฉุกเฉิน', amount: 10000, note: 'ค้ำประกันเงินกู้ฉุกเฉิน', status: 'active' }
  ],
  loanRequests: [],
  withdrawalRequests: [],
  periodHistory: []
};

// -------------------- Storage Utilities --------------------
function getDB() {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    saveDB(INITIAL_SEED_DB);
    return JSON.parse(JSON.stringify(INITIAL_SEED_DB));
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    saveDB(INITIAL_SEED_DB);
    return JSON.parse(JSON.stringify(INITIAL_SEED_DB));
  }
}

function saveDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function resetDB() {
  localStorage.setItem(DB_KEY, JSON.stringify(INITIAL_SEED_DB));
  return getDB();
}

// -------------------- Formatters & Helpers --------------------
function fmt(n, decimals = 0) {
  const num = Number(n) || 0;
  return num.toLocaleString('th-TH', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function fmtMoney(n) {
  const num = Number(n) || 0;
  const hasDec = Math.abs(num - Math.round(num)) > 0.001;
  return num.toLocaleString('th-TH', {
    minimumFractionDigits: hasDec ? 2 : 0,
    maximumFractionDigits: 2
  });
}

function fullName(m) {
  if (!m) return '-';
  return `${m.prefix}${m.fname} ${m.lname}`;
}

function getThaiDateParts(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  return {
    day: d.getDate(),
    month: THAI_MONTHS[d.getMonth()],
    yearBE: d.getFullYear() + 543
  };
}

function numberToThaiText(amount) {
  let num = Math.floor(Number(amount) || 0);
  if (num === 0) return 'ศูนย์บาทถ้วน';
  const digits = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
  const positions = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];
  const convertChunk = (str) => {
    let res = '';
    const len = str.length;
    for (let i = 0; i < len; i++) {
      const n = parseInt(str[i], 10);
      const pos = len - i - 1;
      if (n !== 0) {
        if (pos === 1 && n === 1) res += 'สิบ';
        else if (pos === 1 && n === 2) res += 'ยี่สิบ';
        else if (pos === 0 && n === 1 && len > 1) res += 'เอ็ด';
        else res += digits[n] + positions[pos];
      }
    }
    return res;
  };
  const s = String(num);
  if (s.length <= 6) return convertChunk(s) + 'บาทถ้วน';
  const millions = s.slice(0, s.length - 6);
  const rest = s.slice(s.length - 6);
  return convertChunk(millions) + 'ล้าน' + convertChunk(rest) + 'บาทถ้วน';
}

// -------------------- Accounting Calculation Engine --------------------
function calculateContractRow(contract, interestRate = 0.01) {
  const bf = Number(contract.principalBf) || 0;
  const interest = Math.round(bf * interestRate * 100) / 100;
  let prinPaid = 0;
  if (contract.mode === 'FIXED_TOTAL' && contract.fixedTotal > 0) {
    prinPaid = Math.min(bf, Math.max(0, Math.round(contract.fixedTotal - interest)));
  } else {
    prinPaid = Math.min(bf, Number(contract.monthlyPrincipal) || 0);
  }
  const totalDebtPaid = Math.round((prinPaid + interest) * 100) / 100;
  const cf = Math.round((bf - prinPaid) * 100) / 100;
  return {
    prinBf: bf,
    instLabel: `${contract.paidInst}/${contract.totalInst}`,
    prinPaid,
    interest,
    totalDebtPaid,
    prinCf: cf
  };
}

function buildMonthlyLedger(db) {
  const rows = [];
  const rate = db.config.interestRate || 0.01;
  const activeMembers = db.members.filter(m => m.status === 'active').sort((a, b) => a.no - b.no);

  activeMembers.forEach((m) => {
    const memberContracts = db.contracts.filter(c => c.memberId === m.id && c.status === 'active' && c.principalBf > 0);
    const savBf = Number(m.savingsBf) || 0;
    const savPaid = Number(m.monthlySaving) || 0;
    const savCf = savBf + savPaid;

    if (memberContracts.length === 0) {
      rows.push({
        isFirstForMember: true,
        no: m.no,
        member: m,
        contract: null,
        loanType: '—',
        prinBf: 0,
        instLabel: '',
        prinPaid: 0,
        interest: 0,
        totalDebtPaid: 0,
        prinCf: 0,
        savBf,
        savPaid,
        savCf,
        netPosition: savCf,
        netPayable: savPaid
      });
    } else {
      // ปกติขึ้นก่อน ฉุกเฉินตามหลัง เหมือน Excel
      memberContracts.sort((a, b) => (a.type === 'ปกติ' ? -1 : 1));
      memberContracts.forEach((c, idx) => {
        const calc = calculateContractRow(c, rate);
        const isFirst = idx === 0;
        const rowSavBf = isFirst ? savBf : 0;
        const rowSavPaid = isFirst ? savPaid : 0;
        const rowSavCf = isFirst ? savCf : 0;
        const netPos = Math.round((rowSavCf - calc.prinCf) * 100) / 100;
        const netPay = Math.round((calc.totalDebtPaid + rowSavPaid) * 100) / 100;
        rows.push({
          isFirstForMember: isFirst,
          no: isFirst ? m.no : '',
          member: m,
          contract: c,
          loanType: c.type,
          prinBf: calc.prinBf,
          instLabel: calc.instLabel,
          prinPaid: calc.prinPaid,
          interest: calc.interest,
          totalDebtPaid: calc.totalDebtPaid,
          prinCf: calc.prinCf,
          savBf: rowSavBf,
          savPaid: rowSavPaid,
          savCf: rowSavCf,
          netPosition: netPos,
          netPayable: netPay
        });
      });
    }
  });

  const totals = rows.reduce((acc, r) => {
    acc.prinBf += r.prinBf;
    acc.prinPaid += r.prinPaid;
    acc.interest += r.interest;
    acc.totalDebtPaid += r.totalDebtPaid;
    acc.prinCf += r.prinCf;
    acc.savBf += r.savBf;
    acc.savPaid += r.savPaid;
    acc.savCf += r.savCf;
    acc.netPosition += r.netPosition;
    acc.netPayable += r.netPayable;
    return acc;
  }, { prinBf: 0, prinPaid: 0, interest: 0, totalDebtPaid: 0, prinCf: 0, savBf: 0, savPaid: 0, savCf: 0, netPosition: 0, netPayable: 0 });

  return { rows, totals };
}

function getMemberSummary(db, memberId) {
  const m = db.members.find(x => x.id === memberId);
  if (!m) return null;
  const ledger = buildMonthlyLedger(db);
  const myRows = ledger.rows.filter(r => r.member.id === memberId);
  const totalDebtBf = myRows.reduce((s, r) => s + r.prinBf, 0);
  const totalDebtCf = myRows.reduce((s, r) => s + r.prinCf, 0);
  const totalPrinPaid = myRows.reduce((s, r) => s + r.prinPaid, 0);
  const totalInterest = myRows.reduce((s, r) => s + r.interest, 0);
  const totalNetPay = myRows.reduce((s, r) => s + r.netPayable, 0);
  const normalContract = db.contracts.find(c => c.memberId === memberId && c.type === 'ปกติ' && c.status === 'active');
  const emergContract = db.contracts.find(c => c.memberId === memberId && c.type === 'ฉุกเฉิน' && c.status === 'active');
  const savCf = (Number(m.savingsBf) || 0) + (Number(m.monthlySaving) || 0);
  const netPosition = Math.round((savCf - totalDebtCf) * 100) / 100;
  const guaranteedForOthers = db.guarantors.filter(g => g.guarantorId === memberId && g.status === 'active');
  const myGuarantors = db.guarantors.filter(g => g.borrowerId === memberId && g.status === 'active');

  return {
    member: m,
    myRows,
    totalDebtBf,
    totalDebtCf,
    totalPrinPaid,
    totalInterest,
    totalNetPay,
    savBf: m.savingsBf,
    savPaid: m.monthlySaving,
    savCf,
    netPosition,
    normalContract,
    emergContract,
    guaranteedForOthers,
    myGuarantors
  };
}

// Roll over current locked period to the next month
function rollOverToNextMonth(db) {
  const ledger = buildMonthlyLedger(db);
  // Save snapshot to history
  db.periodHistory.unshift({
    period: JSON.parse(JSON.stringify(db.currentPeriod)),
    totals: ledger.totals,
    rowCount: ledger.rows.length,
    closedAt: new Date().toISOString()
  });

  // Update cash balance with net payable collected
  db.config.cashBalance = Math.round((db.config.cashBalance + ledger.totals.netPayable) * 100) / 100;

  // Update members savings
  db.members.forEach(m => {
    if (m.status === 'active') {
      m.savingsBf = (Number(m.savingsBf) || 0) + (Number(m.monthlySaving) || 0);
    }
  });

  // Update active contracts & auto-release guarantors if paid off
  const rate = db.config.interestRate || 0.01;
  db.contracts.forEach(c => {
    if (c.status === 'active') {
      const calc = calculateContractRow(c, rate);
      c.principalBf = calc.prinCf;
      if (c.principalBf <= 0) {
        c.principalBf = 0;
        c.status = 'closed';
        db.guarantors.forEach(g => {
          if (g.contractId === c.id && g.status === 'active') {
            g.status = 'released';
          }
        });
      } else {
        c.paidInst = Math.min(c.totalInst, (Number(c.paidInst) || 0) + 1);
      }
    }
  });

  // Advance period month labels
  const curCredIdx = THAI_MONTHS.indexOf(db.currentPeriod.creditorMonth);
  const nextCredIdx = (curCredIdx + 1) % 12;
  const nextCredYear = nextCredIdx === 0 ? db.currentPeriod.creditorYear + 1 : db.currentPeriod.creditorYear;

  db.currentPeriod = {
    id: `${nextCredYear}-${String(nextCredIdx + 1).padStart(2, '0')}`,
    debtorMonth: db.currentPeriod.creditorMonth,
    debtorYear: db.currentPeriod.creditorYear,
    creditorMonth: THAI_MONTHS[nextCredIdx],
    creditorYear: nextCredYear,
    status: 'open',
    submittedAt: null,
    approvedAt: null,
    chairmanSign: null
  };

  saveDB(db);
  return db;
}

// Apply approved loan request into active contracts (handles top-up / general / emergency)
function activateApprovedLoan(db, req) {
  const m = db.members.find(x => x.id === req.memberId);
  if (!m) return;

  let contractId = 'C' + Date.now().toString().slice(-5);
  const monthlyPrin = Number(req.monthlyInstallment) || 1000;
  const totalMonths = Number(req.months) || Math.ceil(req.totalPrincipal / monthlyPrin);

  if (req.loanType === 'กู้เพิ่มเติม') {
    const existing = db.contracts.find(c => c.memberId === req.memberId && c.type === 'ปกติ' && c.status === 'active');
    if (existing) {
      existing.status = 'refinanced';
      // Release old guarantor records or keep linked to new contract
    }
    db.contracts.push({
      id: contractId,
      memberId: req.memberId,
      type: 'ปกติ',
      principalBf: Number(req.totalPrincipal),
      paidInst: 1,
      totalInst: totalMonths,
      mode: 'FIXED_PRINCIPAL',
      monthlyPrincipal: monthlyPrin,
      fixedTotal: 0,
      status: 'active',
      parentContractId: existing ? existing.id : null,
      approvedAt: new Date().toISOString()
    });
  } else if (req.loanType === 'ฉุกเฉิน') {
    db.contracts.push({
      id: contractId,
      memberId: req.memberId,
      type: 'ฉุกเฉิน',
      principalBf: Number(req.loanAmount),
      paidInst: 1,
      totalInst: 4,
      mode: 'FIXED_PRINCIPAL',
      monthlyPrincipal: Math.ceil(Number(req.loanAmount) / 4),
      fixedTotal: 0,
      status: 'active',
      approvedAt: new Date().toISOString()
    });
  } else {
    db.contracts.push({
      id: contractId,
      memberId: req.memberId,
      type: 'ปกติ',
      principalBf: Number(req.loanAmount),
      paidInst: 1,
      totalInst: totalMonths,
      mode: 'FIXED_PRINCIPAL',
      monthlyPrincipal: monthlyPrin,
      fixedTotal: 0,
      status: 'active',
      approvedAt: new Date().toISOString()
    });
  }

  // Deduct actual cash disbursed from fund liquidity
  db.config.cashBalance = Math.round((db.config.cashBalance - Number(req.loanAmount)) * 100) / 100;

  // Register guarantor if selected
  if (req.guarantorId) {
    db.guarantors.push({
      id: 'G' + Date.now().toString().slice(-5),
      guarantorId: req.guarantorId,
      borrowerId: req.memberId,
      contractId: contractId,
      loanType: req.loanType === 'ฉุกเฉิน' ? 'ฉุกเฉิน' : 'ปกติ',
      amount: Number(req.loanAmount),
      note: `ค้ำประกันตามคำขอ #${req.id}`,
      status: 'active'
    });
  }
}

// -------------------- Signature Pad Helper --------------------
function initSignaturePad(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  let drawing = false;
  let hasDrawn = false;

  const getPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height)
    };
  };

  const start = (e) => {
    e.preventDefault();
    drawing = true;
    const p = getPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const move = (e) => {
    if (!drawing) return;
    e.preventDefault();
    hasDrawn = true;
    const p = getPos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const end = () => { drawing = false; };

  canvas.addEventListener('mousedown', start);
  canvas.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
  canvas.addEventListener('touchstart', start, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });
  canvas.addEventListener('touchend', end);

  return {
    clear() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hasDrawn = false;
    },
    isEmpty() {
      return !hasDrawn;
    },
    toDataURL() {
      return hasDrawn ? canvas.toDataURL('image/png') : null;
    }
  };
}

// =========================================================================
// Exact 100% Official A4 Thai Form Generator (Matching All 4 Uploaded Forms)
// =========================================================================
function renderOfficialFormsHTML(req, db, options = { showAllPages: true, onlyPage: null }) {
  const college = db.config.collegeName;
  const chairman = db.config.chairmanName;
  const dp = getThaiDateParts(req.requestDate);
  const borrowerName = req.borrowerName || '';
  const gMember = req.guarantorId ? db.members.find(x => x.id === req.guarantorId) : null;
  const gName = req.guarantorName || (gMember ? fullName(gMember) : '');
  const gAge = req.guarantorAge || (gMember ? gMember.age : '');
  const gAddr = req.guarantorAddress || (gMember ? gMember.address : { no: '', moo: '', road: '', tambon: '', amphoe: '', province: '' });
  const bAddr = req.borrowerAddress || { no: '', moo: '', road: '', tambon: '', amphoe: '', province: '' };

  const contractPrincipal = req.loanType === 'กู้เพิ่มเติม' ? Number(req.totalPrincipal || 0) : Number(req.loanAmount || 0);
  const contractPrincipalText = numberToThaiText(contractPrincipal);

  const dot = (val, minW = '80px', align = 'center') =>
    `<span class="dot-field" style="min-width:${minW};text-align:${align};">${val !== undefined && val !== null && val !== '' ? val : '&nbsp;'}</span>`;

  const sigImg = (dataUrl) => dataUrl ? `<img src="${dataUrl}" class="sig-overlay" />` : '';

  const checkBox = (checked) =>
    `<span class="a4-checkbox">${checked ? '&#10003;' : '&nbsp;'}</span>`;

  const isApprovedCommittee = req.committeeDecision === 'approve';
  const isRejectedCommittee = req.committeeDecision === 'reject';

  // ---------------- PAGE 1A: ใบคำขอกู้เพิ่มเติม (Form 1) ----------------
  const page1Topup = `
  <div class="a4-page">
    <div style="text-align:right; margin-bottom:6px;">
      เขียนที่ ${dot(college, '210px')}
    </div>
    <div style="text-align:right; margin-bottom:16px;">
      วันที่ ${dot(dp.day, '42px')} เดือน ${dot(dp.month, '115px')} พ.ศ. ${dot(dp.yearBE, '60px')}
    </div>
    <div style="margin-bottom:6px;">
      <strong>เรื่อง</strong> &nbsp;ขอกู้เงินประเภท “กู้เพิ่มเติม”
    </div>
    <div style="margin-bottom:12px;">
      <strong>เรียน</strong> &nbsp;ประธานสวัสดิการครู “${college}”
    </div>
    <div style="text-indent:48px; line-height:2.05;">
      ข้าพเจ้า ${dot(borrowerName, '260px')} ตำแหน่ง ${dot(req.position, '160px')}
      วิทยาลัย ${dot(college, '250px')} อัตราเงินเดือน เดือนละ ${dot(fmt(req.salary), '110px')} บาท
      ข้าพเจ้ามีเงินสะสมรวมทั้งสิ้น เป็นเงิน ${dot(fmt(req.savingsAmount), '115px')} บาท มีความประสงค์จะขอกู้เงินสวัสดิการครู
      “${college}” เป็นเงิน ${dot(fmt(req.loanAmount), '115px')} บาท เพื่อ ${dot(req.purpose, '200px', 'left')}
      และมีหนี้เก่าค้างชำระอยู่เป็นเงิน ${dot(fmt(req.oldDebt), '115px')} บาท
    </div>
    <div style="text-indent:48px; line-height:2.05;">
      ในการกู้ครั้งนี้ ข้าพเจ้าขอผ่อนส่งระยะ ${dot(req.months, '85px')} เดือน ข้าพเจ้ายินยอมให้หักหนี้สิน
      เดือนละ ${dot(fmt(req.monthlyInstallment), '120px')} บาท พร้อมดอกเบี้ยทุกเดือน
    </div>
    <div style="text-indent:48px; line-height:2.05; margin-bottom:14px;">
      จึงเรียนมาเพื่อทราบ และได้โปรดพิจารณาการขอกู้เงินของข้าพเจ้าด้วย
    </div>

    <div style="width:52%; margin-left:auto; text-align:center; line-height:1.9; margin-bottom:12px;">
      <div>ขอแสดงความนับถือ</div>
      <div class="sig-wrap">(ลงชื่อ) ${sigImg(req.borrowerSign)}${dot('', '175px')} ผู้กู้</div>
      <div>(${dot(borrowerName, '175px')})</div>
    </div>

    <div style="font-weight:700; margin-bottom:4px;">เรียนเสนอ ประธาน</div>
    <div style="text-indent:48px; line-height:2.0;">
      ตรวจสอบบัญชีแล้ว ปรากฏว่า &nbsp;&nbsp; สมควร &nbsp; ${checkBox(isApprovedCommittee)} &nbsp; อนุมัติ &nbsp;&nbsp;&nbsp;&nbsp; ${checkBox(isRejectedCommittee)} &nbsp; ไม่อนุมัติ
    </div>
    <div style="line-height:2.0; margin-bottom:6px;">
      นาย/นาง/นางสาว ${dot(borrowerName, '270px')}
    </div>

    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:14px; margin-bottom:14px;">
      <div style="width:45%; line-height:2.0;">
        <div style="text-indent:42px; font-weight:600;">มีข้อผูกพัน ดังนี้</div>
        <div>1. มีเงินสะสม ${dot(fmt(req.savingsAmount), '115px')} บาท</div>
        <div>2. มีหนี้ค้างชำระ ${dot(fmt(req.oldDebt), '105px')} บาท</div>
        <div>3. กู้เพิ่ม ${dot(fmt(req.loanAmount), '142px')} บาท</div>
        <div>4. รวมกู้ทั้งสิ้น ${dot(fmt(req.totalPrincipal), '112px')} บาท</div>
      </div>
      <div style="width:55%; line-height:1.85;">
        <div class="sig-wrap">(ลงชื่อ) ${sigImg(req.committeeSign)}${dot('', '175px')} กรรมการ</div>
        <div style="padding-left:38px;">(${dot(req.committeeName1 || '', '175px')})</div>
        <div>(ลงชื่อ) ${dot('', '175px')} กรรมการ</div>
        <div style="padding-left:38px;">(${dot(req.committeeName2 || '', '175px')})</div>
        <div>(ลงชื่อ) ${dot('', '175px')} เลขานุการ</div>
        <div style="padding-left:38px;">(${dot(req.secretaryName || '', '175px')})</div>
        <div>(ลงชื่อ) ${dot('', '175px')} รองประธาน</div>
        <div style="padding-left:38px;">(${dot(req.viceChairmanName || '', '175px')})</div>
      </div>
    </div>

    <div style="line-height:2.0; margin-bottom:10px;">
      <span style="text-decoration:underline; font-weight:700;">การพิจารณา</span> &nbsp; ${dot(req.chairmanRemark || (req.status === 'approved' ? 'อนุมัติตามเสนอ' : req.status === 'rejected' ? 'ไม่อนุมัติ' : ''), '480px', 'left')}
    </div>
    <div style="width:65%; margin-left:auto; text-align:center; line-height:1.9;">
      <div class="sig-wrap">(ลงชื่อ) ${sigImg(req.chairmanSign)}${dot('', '210px')}</div>
      <div>(${chairman})</div>
      <div>ประธานสวัสดิการครู “${college}”</div>
    </div>
  </div>`;

  // ---------------- PAGE 1B: ใบคำขอกู้ทั่วไป / ฉุกเฉิน (Form 4) ----------------
  const page1General = `
  <div class="a4-page">
    <div style="text-align:right; margin-bottom:6px;">
      เขียนที่ ${dot(college, '210px')}
    </div>
    <div style="text-align:right; margin-bottom:16px;">
      วันที่ ${dot(dp.day, '42px')} เดือน ${dot(dp.month, '115px')} พ.ศ. ${dot(dp.yearBE, '60px')}
    </div>
    <div style="margin-bottom:8px;">
      <strong>เรื่อง</strong> &nbsp;ขอกู้เงินประเภท &nbsp;&nbsp; ${checkBox(req.loanType === 'ทั่วไป')} &nbsp; ทั่วไป &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ${checkBox(req.loanType === 'ฉุกเฉิน')} &nbsp; ฉุกเฉิน
    </div>
    <div style="margin-bottom:12px;">
      <strong>เรียน</strong> &nbsp;ประธานสวัสดิการครู “${college}”
    </div>
    <div style="text-indent:48px; line-height:2.05;">
      ข้าพเจ้า ${dot(borrowerName, '260px')} ตำแหน่ง ${dot(req.position, '160px')}
      วิทยาลัย ${dot(college, '250px')} อัตราเงินเดือน เดือนละ ${dot(fmt(req.salary), '110px')} บาท
      ข้าพเจ้ามีเงินสะสมรวมทั้งสิ้น เป็นเงิน ${dot(fmt(req.savingsAmount), '115px')} บาท มีความประสงค์จะขอกู้เงินสวัสดิการครู
      “${college}” เป็นเงิน ${dot(fmt(req.loanAmount), '115px')} บาท เพื่อ ${dot(req.purpose, '240px', 'left')}
    </div>
    <div style="text-indent:48px; line-height:2.05;">
      ในการกู้ครั้งนี้ ข้าพเจ้าขอผ่อนส่งระยะ ${dot(req.months, '85px')} เดือน ข้าพเจ้ายินยอมให้หักหนี้สิน
      เดือนละ ${dot(fmt(req.monthlyInstallment), '120px')} บาท พร้อมดอกเบี้ยทุกเดือน
    </div>
    <div style="text-indent:48px; line-height:2.05; margin-bottom:12px;">
      จึงเรียนมาเพื่อทราบ และได้โปรดพิจารณาการขอกู้เงินของข้าพเจ้าด้วย
    </div>

    <div style="width:52%; margin-left:auto; text-align:center; line-height:1.9; margin-bottom:10px;">
      <div>ขอแสดงความนับถือ</div>
      <div class="sig-wrap">(ลงชื่อ) ${sigImg(req.borrowerSign)}${dot('', '175px')} ผู้กู้</div>
      <div>(${dot(borrowerName, '175px')})</div>
    </div>

    <div style="font-weight:700; margin-bottom:4px;">เรียนเสนอ ประธาน</div>
    <div style="text-indent:48px; line-height:1.95;">
      ตรวจสอบบัญชีแล้ว ปรากฏว่า นาย/นาง/นางสาว ${dot(borrowerName, '270px')}
    </div>
    <div style="font-weight:600; line-height:1.9;">มีข้อผูกพัน ดังนี้</div>
    <div style="line-height:2.0;">
      มีเงินสะสม ${dot(fmt(req.savingsAmount), '95px')} บาท &nbsp; มีหนี้ค้างชำระ ${dot(fmt(req.oldDebt), '95px')} บาท &nbsp; ชำระเสร็จสิ้นเมื่อ ${dot(req.oldDebtEndDate || '-', '110px')}
    </div>
    <div style="text-align:center; line-height:2.0; margin-bottom:6px;">
      <span class="sig-wrap">(ลงชื่อ) ${sigImg(req.committeeSign)}${dot(req.auditorName || '', '200px')} ผู้ตรวจสอบบัญชีหนี้สิน</span>
    </div>

    <div style="width:65%; margin-left:auto; line-height:1.85; margin-bottom:10px;">
      <div style="margin-bottom:4px;">
        สมควร &nbsp;&nbsp; ${checkBox(isApprovedCommittee)} &nbsp; อนุมัติ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ${checkBox(isRejectedCommittee)} &nbsp; ไม่อนุมัติ
      </div>
      <div>(ลงชื่อ) ${dot('', '185px')} กรรมการ</div>
      <div style="padding-left:38px;">(${dot(req.committeeName1 || '', '185px')})</div>
      <div>(ลงชื่อ) ${dot('', '185px')} กรรมการ</div>
      <div style="padding-left:38px;">(${dot(req.committeeName2 || '', '185px')})</div>
      <div>(ลงชื่อ) ${dot('', '185px')} เลขานุการ</div>
      <div style="padding-left:38px;">(${dot(req.secretaryName || '', '185px')})</div>
      <div>(ลงชื่อ) ${dot('', '185px')} รองประธาน</div>
      <div style="padding-left:38px;">(${dot(req.viceChairmanName || '', '185px')})</div>
    </div>

    <div style="line-height:2.0; margin-bottom:8px;">
      <span style="text-decoration:underline; font-weight:700;">การพิจารณา</span> &nbsp; ${dot(req.chairmanRemark || (req.status === 'approved' ? 'อนุมัติตามเสนอ' : req.status === 'rejected' ? 'ไม่อนุมัติ' : ''), '480px', 'left')}
    </div>
    <div style="width:65%; margin-left:auto; text-align:center; line-height:1.85;">
      <div class="sig-wrap">(ลงชื่อ) ${sigImg(req.chairmanSign)}${dot('', '210px')}</div>
      <div>(${chairman})</div>
      <div>ประธานสวัสดิการครู “${college}”</div>
    </div>
  </div>`;

  // ---------------- PAGE 2: หนังสือสัญญากู้เงิน (Form 2) ----------------
  const page2Contract = `
  <div class="a4-page">
    <div style="text-align:center; font-weight:700; font-size:17px;">สวัสดิการครู “${college}”</div>
    <div style="text-align:center; font-weight:700; font-size:16px; margin-bottom:10px;">หนังสือสัญญากู้เงิน</div>
    <div style="text-align:right; margin-bottom:4px;">เขียนที่ ${dot(college, '200px')}</div>
    <div style="text-align:right; margin-bottom:12px;">
      วันที่ ${dot(dp.day, '40px')} เดือน ${dot(dp.month, '110px')} พ.ศ. ${dot(dp.yearBE, '55px')}
    </div>

    <div style="text-indent:42px; line-height:1.95;">
      ข้าพเจ้า ${dot(borrowerName, '190px')} อายุ ${dot(req.age, '45px')} ปี เป็นครู ${dot(req.position, '145px')}
      อยู่บ้านเลขที่ ${dot(bAddr.no, '60px')} หมู่ที่ ${dot(bAddr.moo, '45px')} ถนน ${dot(bAddr.road || '-', '75px')} ตำบล ${dot(bAddr.tambon, '90px')} อำเภอ ${dot(bAddr.amphoe, '90px')}
      จังหวัด ${dot(bAddr.province, '125px')} ได้ทำหนังสือสัญญากู้เงินให้ไว้แก่สวัสดิการครู “${college}”
    </div>

    <div style="text-indent:42px; line-height:1.95;">
      <strong>ข้อ 1.</strong> ข้าพเจ้า ${dot(borrowerName, '210px')} ได้กู้เงินของ สวัสดิการครู “${college}”
      ไปเป็นเงิน ${dot(fmt(contractPrincipal), '105px')} บาท (${dot(contractPrincipalText, '220px')})
      เงินจำนวนนี้ ข้าพเจ้าได้รับครบถ้วนแล้วแต่วันทำสัญญานี้
    </div>

    <div style="text-indent:42px; line-height:1.95;">
      <strong>ข้อ 2.</strong> เพื่อเป็นหลักฐานในการกู้เงิน ข้าพเจ้าขอเอาเงินเดือนซึ่งได้รับเดือนละ ${dot(fmt(req.salary), '105px')} บาท ไว้เป็นประกัน
      และข้าพเจ้ารับรองว่าเงินดังกล่าวนี้เป็นกรรมสิทธิ์ของข้าพเจ้าจริงและไม่มีหนี้สินอื่น
    </div>

    <div style="text-indent:42px; line-height:1.95;">
      <strong>ข้อ 3.</strong> ในจำนวนเงินที่ข้าพเจ้ากู้ไปนี้ ข้าพเจ้ายอมตกลงว่าจะนำมาใช้ในการผ่อนส่งแบ่งออกเป็น ${dot(req.months, '55px')} งวด
      งวดละเท่ากันของเงินที่กู้ไป พร้อมทั้งดอกเบี้ย ภายในวันที่ 3 ของทุกเดือนไปจนครบ ตั้งแต่วันทำสัญญานี้ เป็นต้นไป
    </div>

    <div style="text-indent:42px; line-height:1.95;">
      <strong>ข้อ 4.</strong> ข้าพเจ้ายอมให้ดอกเบี้ยร้อยละ 1 บาท แก่สวัสดิการทุกเดือนไปจนกว่าจะครบเงินที่กู้ไป
    </div>

    <div style="text-indent:42px; line-height:1.95;">
      <strong>ข้อ 5.</strong> ข้าพเจ้าล้มตาย หรือต้องออกจากหน้าที่ครู ข้าพเจ้ายอมให้สวัสดิการยึดเงินเดือนของข้าพเจ้ามาชำระหนี้ให้ครบทั้งเงินต้นและดอกเบี้ยจนครบ
    </div>

    <div style="text-indent:42px; line-height:1.95;">
      <strong>ข้อ 6.</strong> ถ้าเงินเดือนของข้าพเจ้าไม่พอชำระหนี้ ใน ข้อ 5 ข้าพเจ้ายอมให้หักเงินสะสมของข้าพเจ้าที่มีอยู่ในสวัสดิการ
      รวมทั้งเงินที่ข้าพเจ้ามีสิทธิ์รับบำเหน็จในการสะสมกับรัฐบาล จำนวน 3% จนครบถ้วนและหากไม่ครบข้าพเจ้ายินยอมให้เรียกเก็บเงินในทรัพย์สินอื่นของข้าพเจ้าที่มีอยู่จนครบถ้วนและเพียงพอชำระหนี้ที่ขาดพร้อมทั้ง ดอกเบี้ยจนครบถ้วน
      หากเงินจำนวนดังกล่าวไม่พอ ข้าพเจ้าจะนำเงินของข้าพเจ้ามาชำระให้ครบทั้งต้นและดอกเบี้ยจนครบ
    </div>

    <div style="text-indent:42px; line-height:1.95; margin-bottom:14px;">
      <strong>ข้อ 7.</strong> ถ้าข้าพเจ้าไม่ปฏิบัติตาม ข้อ 2 ถึง ข้อ 6 ข้าพเจ้ายอมให้สวัสดิการ ทำการฟ้องร้องยึดทรัพย์สินของข้าพเจ้า
      เพื่อมาชำระหนี้ทั้งเงินต้นและดอกเบี้ย พร้อมทั้งค่าธรรมเนียมต่าง ๆ ที่สวัสดิการต้องเสียไปในการฟ้องร้อง เนื่องจากบิดพลิ้วของข้าพเจ้าทุกประการจนครบถ้วน
    </div>

    <div style="width:58%; margin-left:auto; line-height:1.9; margin-bottom:12px;">
      <div class="sig-wrap">(ลงชื่อ) ${sigImg(req.borrowerSign)}${dot('', '195px')} ผู้กู้</div>
      <div style="padding-left:38px;">(${dot(borrowerName, '195px')})</div>
      <div class="sig-wrap">(ลงชื่อ) ${sigImg(req.chairmanSign)}${dot('', '195px')} ประธานกรรมการ</div>
      <div style="padding-left:68px;">(${chairman})</div>
    </div>

    <div style="text-indent:42px; line-height:1.9; margin-bottom:10px;">
      ข้าพเจ้า พยาน ขอรับรองว่า ข้าพเจ้าเข้าใจข้อความในหนังสือสัญญากู้เงินนี้ตลอดแล้ว และได้เห็น คู่สัญญา ตกลงยินยอมทำหนังสือสัญญา และลงลายมือชื่อ ต่อหน้าข้าพเจ้าจริง
    </div>

    <div style="width:58%; margin-left:auto; line-height:1.85;">
      <div>(ลงชื่อ) ${dot('', '195px')} พยาน</div>
      <div style="padding-left:38px;">(${dot('', '195px')})</div>
      <div>(ลงชื่อ) ${dot('', '195px')} พยาน</div>
      <div style="padding-left:38px;">(${dot('', '195px')})</div>
      <div>(ลงชื่อ) ${dot('', '195px')} ผู้เขียนและพยาน</div>
      <div style="padding-left:38px;">(${dot('', '195px')})</div>
    </div>
  </div>`;

  // ---------------- PAGE 3: หนังสือสัญญาค้ำประกัน (Form 3) ----------------
  const page3Guarantor = `
  <div class="a4-page">
    <div style="text-align:center; font-weight:700; font-size:17px;">สวัสดิการครู “${college}”</div>
    <div style="text-align:center; font-weight:700; font-size:16px; margin-bottom:10px;">หนังสือสัญญาค้ำประกัน</div>
    <div style="text-align:right; margin-bottom:4px;">เขียนที่ ${dot(college, '200px')}</div>
    <div style="text-align:right; margin-bottom:14px;">
      วันที่ ${dot(dp.day, '40px')} เดือน ${dot(dp.month, '110px')} พ.ศ. ${dot(dp.yearBE, '55px')}
    </div>

    <div style="text-indent:42px; line-height:2.0;">
      ข้าพเจ้า ${dot(gName, '195px')} อายุ ${dot(gAge, '45px')} ปี เกี่ยวข้องกับผู้ทำสัญญากู้เงินสวัสดิการครู “${college}”
      โดยเป็น ${dot(req.guarantorRelation || 'เพื่อนร่วมงาน / สมาชิกสวัสดิการ', '155px')} อยู่บ้านเลขที่ ${dot(gAddr.no, '55px')} หมู่ที่ ${dot(gAddr.moo, '45px')}
      ถนน ${dot(gAddr.road || '-', '70px')} ตำบล ${dot(gAddr.tambon, '95px')} อำเภอ ${dot(gAddr.amphoe, '95px')} จังหวัด ${dot(gAddr.province, '125px')}
      ได้ทำหนังสือสัญญาค้ำประกันเงินกู้ให้แก่สวัสดิการครู “${college}” ดังมีข้อสัญญาต่อไปนี้
    </div>

    <div style="text-indent:42px; line-height:2.0;">
      <strong>ข้อที่ 1.</strong> ข้าพเจ้า ${dot(gName, '230px')} ผู้ค้ำประกัน ได้ทราบข้อความในสัญญากู้เงิน
      ซึ่ง ${dot(borrowerName, '210px')} ผู้กู้ ได้ทำสัญญากู้เงินไว้กับสวัสดิการ เป็นเงิน ${dot(fmt(contractPrincipal), '105px')} บาท
      (${dot(contractPrincipalText, '230px')}) เมื่อวันที่ ${dot(dp.day, '38px')} เดือน ${dot(dp.month, '95px')} พ.ศ. ${dot(dp.yearBE, '50px')}
      นั้นโดยตลอดแล้ว จึงขอรับรองว่า ถ้าหาก ${dot(borrowerName, '200px')} ผู้กู้ ไม่นำเงินต้นและดอกเบี้ย
      มาชำระให้แก่สวัสดิการตามสัญญาเงินกู้นั้นโดยเหตุใด ๆ เป็นต้นว่า ผู้กู้ตาย หลบหลีกหนีหายไปเสียก็ดี ข้าพเจ้า
      ${dot(gName, '205px')} ผู้ค้ำประกัน ยอมใช้เงินต้น ดอกเบี้ย และค่าเสียหายอื่น ๆ ที่สวัสดิการจ่าย ไปในการนี้ ให้แก่สวัสดิการ
      ตามที่ ${dot(borrowerName, '205px')} ผู้กู้ ได้ทำสัญญาให้ไว้แก่สวัสดิการจนครบทันที
    </div>

    <div style="text-indent:42px; line-height:2.0;">
      <strong>ข้อที่ 2.</strong> ข้าพเจ้ายินยอมให้สวัสดิการหักรายได้ของข้าพเจ้าผู้ค้ำประกัน จนครบหนี้สินของ
      ${dot(borrowerName, '210px')} ผู้กู้ ที่มีอยู่กับสวัสดิการทันที โดยไม่เกี่ยวข้องกับหนี้สินอื่นใดของข้าพเจ้า
    </div>

    <div style="text-indent:42px; line-height:2.0;">
      <strong>ข้อที่ 3.</strong> หาก ข้าพเจ้า ไม่ปฏิบัติตาม ข้อ 1 และ ข้อ 2 ข้าพเจ้า ยอมให้สวัสดิการปฏิบัติกับข้าพเจ้า ได้เช่นเดียวกับ
      ${dot(borrowerName, '210px')} ผู้กู้ ซึ่งทำสัญญาไว้กับสวัสดิการ
    </div>

    <div style="text-indent:42px; line-height:2.0; margin-bottom:16px;">
      ข้าพเจ้า เข้าใจข้อความในสัญญานี้โดยละเอียดแล้ว โดยผู้เขียนสัญญา อ่านทานให้ข้าพเจ้าฟัง ข้าพเจ้าจึงได้ลงลายมือไว้ต่อหน้าพยานเป็นสำคัญ
    </div>

    <div style="width:58%; margin-left:auto; line-height:1.9; margin-bottom:14px;">
      <div class="sig-wrap">(ลงชื่อ) ${sigImg(req.guarantorSign)}${dot('', '195px')} ผู้ค้ำประกัน</div>
      <div style="padding-left:38px;">(${dot(gName, '195px')})</div>
      <div class="sig-wrap">(ลงชื่อ) ${sigImg(req.chairmanSign)}${dot('', '195px')} ประธานกรรมการ</div>
      <div style="padding-left:68px;">(${chairman})</div>
    </div>

    <div style="text-indent:42px; line-height:1.9; margin-bottom:10px;">
      ข้าพเจ้า พยาน ขอรับรองว่า ข้าพเจ้าเข้าใจข้อความในหนังสือสัญญากู้เงินนี้ตลอดแล้ว และได้เห็น คู่สัญญา ตกลงยินยอมทำหนังสือสัญญา และลงลายมือชื่อ ต่อหน้าข้าพเจ้าจริง
    </div>

    <div style="width:58%; margin-left:auto; line-height:1.85;">
      <div>(ลงชื่อ) ${dot('', '195px')} พยาน</div>
      <div style="padding-left:38px;">(${dot('', '195px')})</div>
      <div>(ลงชื่อ) ${dot('', '195px')} พยาน</div>
      <div style="padding-left:38px;">(${dot('', '195px')})</div>
      <div>(ลงชื่อ) ${dot('', '195px')} ผู้เขียนและพยาน</div>
      <div style="padding-left:38px;">(${dot('', '195px')})</div>
    </div>
  </div>`;

  const p1 = req.loanType === 'กู้เพิ่มเติม' ? page1Topup : page1General;
  if (options.onlyPage === 1) return p1;
  if (options.onlyPage === 2) return page2Contract;
  if (options.onlyPage === 3) return page3Guarantor;
  return p1 + page2Contract + page3Guarantor;
}
