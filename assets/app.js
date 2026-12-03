/* ============================================================
   رزق — Rizq CRM
   تطبيق إدارة عملاء وفواتير لصاحب المشروع الصغير
   بدون أي مكتبات خارجية. تخزين محلي على الجهاز.
   ============================================================ */
(function () {
  'use strict';

  /* ==========================================================
     1) أدوات مساعدة
     ========================================================== */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function uid(p) {
    return (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function todayISO() { return isoOf(new Date()); }
  function isoOf(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function parseISO(s) {
    if (!s) return null;
    var p = String(s).split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  function fmtDate(s) {
    var d = parseISO(s);
    if (!d || isNaN(d)) return '—';
    return d.getDate() + ' ' + AR_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function fmtDateShort(s) {
    var d = parseISO(s);
    if (!d || isNaN(d)) return '—';
    return d.getDate() + ' ' + AR_MONTHS[d.getMonth()];
  }
  function dayName(s) {
    var d = parseISO(s);
    return d ? AR_DAYS[d.getDay()] : '';
  }
  function daysBetween(aISO, bISO) {
    var a = parseISO(aISO), b = parseISO(bISO);
    if (!a || !b) return 0;
    return Math.round((b - a) / 86400000);
  }
  function relDay(s) {
    var diff = daysBetween(todayISO(), s);
    if (diff === 0) return 'النهاردة';
    if (diff === 1) return 'بكرة';
    if (diff === -1) return 'امبارح';
    if (diff < 0) return 'متأخر ' + Math.abs(diff) + ' يوم';
    if (diff <= 7) return 'بعد ' + diff + ' أيام';
    return fmtDateShort(s);
  }
  function num(n) {
    var v = Number(n) || 0;
    return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  function money(n, cur) {
    return num(n) + ' ' + (cur || S.settings.currency || 'ج.م');
  }
  function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function pct(part, whole) { return whole > 0 ? Math.round((part / whole) * 100) : 0; }
  function monthKey(iso) { return String(iso).slice(0, 7); }
  function monthLabel(key) {
    var p = key.split('-');
    return AR_MONTHS[+p[1] - 1] + ' ' + String(p[0]).slice(2);
  }

  var ICON = {
    dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.6"/><rect x="14" y="3" width="7" height="5" rx="1.6"/><rect x="14" y="12" width="7" height="9" rx="1.6"/><rect x="3" y="16" width="7" height="5" rx="1.6"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.4"/><path d="M2.8 20c0-3.3 2.8-5.6 6.2-5.6s6.2 2.3 6.2 5.6"/><path d="M16.5 5.2a3.2 3.2 0 0 1 0 6.2"/><path d="M18.4 14.6c1.7.6 2.8 2 2.8 3.9"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2.4"/><path d="M8 3v4M16 3v4M3 10h18"/><circle cx="8.5" cy="14.5" r="1"/><circle cx="12" cy="14.5" r="1"/><circle cx="15.5" cy="14.5" r="1"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.5 9.5 0 0 1-3.3-.6L3 21l1.7-5a8.2 8.2 0 0 1-.7-3.4 8.4 8.4 0 0 1 8.4-8.4 8.4 8.4 0 0 1 8.6 7.3z"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.9.53 3.68 1.46 5.2L2 22l5.1-1.6a9.8 9.8 0 0 0 4.94 1.33c5.43 0 9.84-4.4 9.84-9.84S17.47 2 12.04 2zm0 17.9c-1.6 0-3.1-.44-4.37-1.2l-.31-.19-3.03.95.96-2.95-.2-.32a7.95 7.95 0 0 1-1.24-4.3c0-4.42 3.6-8.02 8.02-8.02 4.42 0 8.02 3.6 8.02 8.02 0 4.42-3.6 8.01-8.02 8.01zm4.4-6c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.42-1.34-1.66-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.46-.4-.4-.54-.4h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2 0 1.18.86 2.32.98 2.48.12.16 1.7 2.6 4.12 3.64.58.25 1.03.4 1.38.51.58.18 1.11.16 1.53.1.47-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4L19 7"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.8 6.8 0 0 0 9.8 9.8z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V8"/><path d="m7 12 5-5 5 5"/><path d="M4 4h16"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5 12 3l9 5.5v7L12 21l-9-5.5z"/><path d="M3 8.5 12 14l9-5.5M12 14v7"/></svg>'
  };

  /* ==========================================================
     2) التخزين والحالة
     ========================================================== */
  var KEY = 'rizq.crm.v1';
  var persistent = true;
  var memoryRaw = null;

  function readRaw() {
    try {
      var raw = window.localStorage.getItem(KEY);
      return raw;
    } catch (e) {
      persistent = false;
      return memoryRaw;
    }
  }
  function writeRaw(raw) {
    memoryRaw = raw;
    try {
      window.localStorage.setItem(KEY, raw);
      persistent = true;
    } catch (e) {
      persistent = false;
    }
  }

  var DEFAULT_SETTINGS = {
    business: 'استوديو رزق',
    owner: 'محمد فرج',
    phone: '01000000000',
    email: 'hello@rizq.app',
    address: 'القاهرة، مصر',
    currency: 'ج.م',
    taxRate: 14,
    theme: 'dark',
    invoicePrefix: 'RZ',
    nextInvoice: 1,
    started: false
  };

  var S = null;
  var UI = {
    clientQ: '', clientFilter: 'all',
    invQ: '', invFilter: 'all',
    taskFilter: 'open',
    clientTab: 'overview',
    globalQ: ''
  };

  function blankState() {
    return {
      settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
      clients: [], tasks: [], invoices: [], templates: [], activity: []
    };
  }

  function load() {
    var raw = readRaw();
    if (!raw) { S = blankState(); return false; }
    try {
      var parsed = JSON.parse(raw);
      S = Object.assign(blankState(), parsed);
      S.settings = Object.assign(JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), parsed.settings || {});
      ['clients', 'tasks', 'invoices', 'templates', 'activity'].forEach(function (k) {
        if (!Array.isArray(S[k])) S[k] = [];
      });
      return true;
    } catch (e) {
      S = blankState();
      return false;
    }
  }

  function save() {
    writeRaw(JSON.stringify(S));
  }

  function log(text, kind) {
    S.activity.unshift({ id: uid('a'), at: new Date().toISOString(), text: text, kind: kind || 'info' });
    if (S.activity.length > 120) S.activity.length = 120;
  }

  function nextInvoiceNumber() {
    var n = S.settings.nextInvoice || 1;
    var year = new Date().getFullYear();
    var numStr = S.settings.invoicePrefix + '-' + year + '-' + String(n).padStart(3, '0');
    S.settings.nextInvoice = n + 1;
    return numStr;
  }

  /* ==========================================================
     3) حسابات
     ========================================================== */
  function clientById(id) {
    for (var i = 0; i < S.clients.length; i++) if (S.clients[i].id === id) return S.clients[i];
    return null;
  }
  function invoiceById(id) {
    for (var i = 0; i < S.invoices.length; i++) if (S.invoices[i].id === id) return S.invoices[i];
    return null;
  }
  function itemsTotal(inv) {
    return (inv.items || []).reduce(function (s, it) {
      return s + (Number(it.qty) || 0) * (Number(it.price) || 0);
    }, 0);
  }
  function invoiceTotals(inv) {
    var sub = round2(itemsTotal(inv));
    var disc = round2(Math.min(Number(inv.discount) || 0, sub));
    var taxable = round2(sub - disc);
    var rate = inv.taxRate == null ? (S.settings.taxRate || 0) : Number(inv.taxRate);
    var tax = round2(taxable * rate / 100);
    return { sub: sub, disc: disc, tax: tax, rate: rate, total: round2(taxable + tax) };
  }
  function effStatus(inv) {
    if (inv.status === 'paid' || inv.status === 'draft' || inv.status === 'cancelled') return inv.status;
    if (inv.type === 'quote') return 'sent';
    if (inv.dueDate && daysBetween(todayISO(), inv.dueDate) < 0) return 'overdue';
    return 'sent';
  }
  var STATUS_LABEL = {
    draft: 'مسودة', sent: 'مُرسلة', paid: 'مدفوعة', overdue: 'متأخرة', cancelled: 'ملغاة', accepted: 'مقبول'
  };
  var STATUS_CLASS = {
    draft: '', sent: 'blue', paid: 'green', overdue: 'red', cancelled: '', accepted: 'green'
  };
  function statusChip(inv) {
    var st = effStatus(inv);
    var label = STATUS_LABEL[st] || st;
    if (inv.type === 'quote') label = st === 'paid' ? 'مقبول' : (st === 'draft' ? 'مسودة عرض' : 'عرض مُرسل');
    return '<span class="chip ' + (STATUS_CLASS[st] || '') + '">' + label + '</span>';
  }

  function clientStats(id) {
    var invs = S.invoices.filter(function (i) { return i.clientId === id; });
    var paid = invs.filter(function (i) { return i.status === 'paid'; });
    var due = invs.filter(function (i) { return i.status !== 'paid' && i.status !== 'cancelled' && i.status !== 'draft' && i.type === 'invoice'; });
    var totalPaid = paid.reduce(function (s, i) { return s + invoiceTotals(i).total; }, 0);
    var totalDue = due.reduce(function (s, i) { return s + invoiceTotals(i).total; }, 0);
    return { count: invs.length, paidCount: paid.length, totalPaid: round2(totalPaid), totalDue: round2(totalDue) };
  }

  function revenueByMonth(months) {
    var out = [];
    var now = new Date();
    for (var i = months - 1; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      var key = isoOf(d).slice(0, 7);
      var total = S.invoices.reduce(function (s, inv) {
        if (inv.status !== 'paid' || inv.type !== 'invoice') return s;
        var ref = inv.paidAt || inv.date;
        if (monthKey(ref) !== key) return s;
        return s + invoiceTotals(inv).total;
      }, 0);
      out.push({ key: key, label: AR_MONTHS[d.getMonth()], total: round2(total) });
    }
    return out;
  }

  function invoicesFor(id) {
    return S.invoices.filter(function (i) { return i.clientId === id; })
      .sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }
  function tasksFor(id) {
    return S.tasks.filter(function (t) { return t.clientId === id; })
      .sort(function (a, b) { return (a.date + (a.time || '')) < (b.date + (b.time || '')) ? -1 : 1; });
  }

  /* ==========================================================
     4) بيانات تجريبية
     ========================================================== */
  function seedDemo() {
    var now = new Date();
    function back(days) { return isoOf(addDays(now, -days)); }
    function ahead(days) { return isoOf(addDays(now, days)); }

    var clients = [
      { name: 'مطعم الباشا', phone: '01001234567', company: 'مطعم الباشا', stage: 'vip', notes: 'يفضل التواصل بعد العصر. بيحب التصميم الداكن.' },
      { name: 'د. سارة عبد الله', phone: '01122334455', company: 'عيادة سارة', stage: 'active', notes: 'مواعيد الحجز صباحية.' },
      { name: 'شركة النيل للتوريدات', phone: '01098765432', company: 'النيل', stage: 'active', notes: 'فواتير باسم الشركة، محتاجين عرض سعر قبل كل طلب.' },
      { name: 'كافيه سكاي', phone: '01233445566', company: 'سكاي', stage: 'lead', notes: 'سأل عن باقة السوشيال ميديا.' },
      { name: 'محل أناقة', phone: '01555667788', company: 'أناقة', stage: 'active', notes: '' },
      { name: 'مكتب المحامي طارق', phone: '01066554433', company: 'مكتب طارق', stage: 'paused', notes: 'وقف الشغل مؤقتًا لحد يناير.' },
      { name: 'جمعية الأمل', phone: '01277889900', company: 'الأمل', stage: 'active', notes: 'حملة تبرعات موسمية.' },
      { name: 'متجر زهرة', phone: '01188990011', company: 'زهرة', stage: 'lead', notes: 'عايز متجر إلكتروني.' }
    ].map(function (c, i) {
      return Object.assign({ id: 'c-' + (i + 1), createdAt: back(90 - i * 7), email: '', tags: [] }, c);
    });

    var invoices = [
      { c: 0, type: 'invoice', date: back(6), due: back(-9), status: 'paid', items: [['تصميم هوية بصرية كاملة', 1, 9500], ['تطبيق الهوية على المنيو', 1, 1800]] },
      { c: 2, type: 'invoice', date: back(12), due: back(-3), status: 'paid', items: [['إدارة حملة إعلانية — شهر', 1, 6000], ['تصوير منتجات', 12, 250]] },
      { c: 1, type: 'invoice', date: back(20), due: back(-5), status: 'sent', items: [['تصميم عيادة — لوحات ولافتات', 1, 4200]] },
      { c: 4, type: 'quote', date: back(9), due: ahead(6), status: 'sent', items: [['باقة سوشيال ميديا — 3 شهور', 3, 2500]] },
      { c: 3, type: 'quote', date: back(3), due: ahead(11), status: 'sent', items: [['باقة سوشيال ميديا — شهر', 1, 3200], ['إدارة إعلانات', 1, 1500]] },
      { c: 6, type: 'invoice', date: back(34), due: back(20), status: 'paid', items: [['حملة تبرعات — تصميم ومحتوى', 1, 7200]] },
      { c: 0, type: 'invoice', date: back(41), due: back(28), status: 'paid', items: [['متابعة شهرية للسوشيال', 1, 4000]] },
      { c: 2, type: 'invoice', date: back(62), due: back(48), status: 'paid', items: [['تطوير متجر إلكتروني', 1, 18000]] },
      { c: 7, type: 'quote', date: back(2), due: ahead(13), status: 'sent', items: [['متجر إلكتروني — باقة أساسية', 1, 12000]] },
      { c: 1, type: 'invoice', date: back(95), due: back(80), status: 'paid', items: [['إدارة صفحة العيادة — شهرين', 2, 2200]] },
      { c: 4, type: 'invoice', date: back(18), due: ahead(2), status: 'sent', items: [['تصوير كولكشن الشتاء', 20, 180]] }
    ];

    var seq = 1;
    var year = now.getFullYear();
    invoices = invoices.map(function (v) {
      return {
        id: uid('inv'),
        number: 'RZ-' + year + '-' + String(seq++).padStart(3, '0'),
        clientId: clients[v.c].id,
        type: v.type,
        date: v.date,
        dueDate: v.due,
        items: v.items.map(function (it) { return { desc: it[0], qty: it[1], price: it[2] }; }),
        discount: 0,
        taxRate: 0,
        status: v.status,
        paidAt: v.status === 'paid' ? v.due : null,
        note: 'شكرًا لتعاملكم معنا. الدفع على الحساب البنكي أو فودافون كاش.'
      };
    });

    var tasks = [
      { c: 1, title: 'متابعة عرض السوشيال مع د. سارة', date: todayISO(), time: '17:00', kind: 'call' },
      { c: 0, title: 'اجتماع عرض الهوية الجديدة', date: ahead(1), time: '13:30', kind: 'meeting' },
      { c: 2, title: 'تحصيل فاتورة النيل المتأخرة', date: back(2), time: '', kind: 'followup' },
      { c: 7, title: 'إرسال عرض المتجر النهائي', date: ahead(2), time: '11:00', kind: 'followup' },
      { c: 3, title: 'رد على استفسار كافيه سكاي', date: todayISO(), time: '20:00', kind: 'call' },
      { c: 6, title: 'تسليم محتوى حملة الأمل', date: ahead(4), time: '', kind: 'followup' }
    ].map(function (t, i) {
      return Object.assign({ id: 't-' + i, done: false, note: '' }, t, { clientId: clients[t.c].id });
    });

    var templates = [
      { name: 'تذكير بموعد', body: 'أهلًا {{الاسم}} 👋\nفاكرينك بموعدنا {{اليوم}} الساعة {{الوقت}}.\nلو محتاج تغيّره قولي.' },
      { name: 'متابعة عرض سعر', body: 'مساء الخير {{الاسم}} 🌙\nبعتنالك عرض السعر من {{عدد_أيام}} أيام. تحب نعدّل حاجة فيه ولا نمشي في التنفيذ؟' },
      { name: 'تذكير بفاتورة', body: 'أهلًا {{الاسم}}،\nفاتورة رقم {{رقم_الفاتورة}} بمبلغ {{المبلغ}} لسه مستحقة.\nتحب نبعتلك تفاصيل الدفع؟' },
      { name: 'شكر بعد الدفع', body: 'شكرًا {{الاسم}} 🙏\nاستلمنا مبلغ {{المبلغ}} وتم تحديث حسابك.\nتشرفنا بالتعامل معاك.' }
    ].map(function (t, i) { return Object.assign({ id: 'tp-' + i }, t); });

    S.clients = clients;
    S.invoices = invoices;
    S.tasks = tasks;
    S.templates = templates;
    S.settings.nextInvoice = seq;
    S.settings.started = true;
    S.activity = [
      { id: uid('a'), at: new Date().toISOString(), text: 'تم تجهيز بيانات تجريبية للتطبيق', kind: 'info' }
    ];
    save();
  }

  /* ==========================================================
     5) الهيكل العام والتوجيه
     ========================================================== */
  var NAV = [
    { key: 'dash', href: '#/', label: 'لوحة التحكم', icon: 'dash' },
    { key: 'clients', href: '#/clients', label: 'العملاء', icon: 'users' },
    { key: 'tasks', href: '#/tasks', label: 'المتابعات', icon: 'cal' },
    { key: 'invoices', href: '#/invoices', label: 'الفواتير', icon: 'file' },
    { key: 'reports', href: '#/reports', label: 'التقارير', icon: 'chart' }
  ];

  function parseRoute() {
    var h = (location.hash || '#/').replace(/^#/, '');
    var parts = h.split('/').filter(Boolean);
    return { parts: parts, path: parts.join('/') };
  }

  function brandMark() {
    return '<div class="brand-mark"><span>ر</span></div>';
  }

  function mountShell() {
    var navHTML = NAV.map(function (n) {
      return '<a class="nav-item" data-nav="' + n.key + '" href="' + n.href + '">' + ICON[n.icon] + '<span>' + n.label + '</span>' +
        (n.key === 'tasks' ? '<span class="badge-count" data-badge="tasks" hidden>0</span>' : '') +
        (n.key === 'invoices' ? '<span class="badge-count" data-badge="invoices" hidden>0</span>' : '') +
        '</a>';
    }).join('');

    var tabHTML = NAV.map(function (n) {
      return '<a class="tab" data-nav="' + n.key + '" href="' + n.href + '">' + ICON[n.icon] + '<span>' + n.label.split(' ')[0] + '</span></a>';
    }).join('');

    document.getElementById('app').innerHTML =
      '<div class="shell">' +
        '<aside class="sidebar">' +
          '<div class="brand">' + brandMark() + '<div class="brand-text"><b>رزق</b><small>إدارة عملاء وفواتير</small></div></div>' +
          '<div class="nav-label">القائمة</div>' +
          '<nav class="nav">' + navHTML + '</nav>' +
          '<div class="nav-label">أدوات</div>' +
          '<nav class="nav">' +
            '<a class="nav-item" data-nav="templates" href="#/templates">' + ICON.chat + '<span>قوالب واتساب</span></a>' +
            '<a class="nav-item" data-nav="settings" href="#/settings">' + ICON.gear + '<span>الإعدادات</span></a>' +
          '</nav>' +
          '<div class="sidebar-foot">' +
            '<button class="btn block primary" data-act="new-invoice">' + ICON.plus + ' فاتورة جديدة</button>' +
            '<div class="storage-note"><span class="dot" data-storage-dot></span><span data-storage-text>البيانات محفوظة على جهازك</span></div>' +
          '</div>' +
        '</aside>' +
        '<div class="main">' +
          '<header class="topbar">' +
            '<div><div class="page-title" id="pageTitle">لوحة التحكم</div><div class="page-sub" id="pageSub"></div></div>' +
            '<div class="topbar-actions">' +
              '<div class="search">' + ICON.search + '<input id="globalSearch" type="search" placeholder="ابحث عن عميل أو فاتورة…" autocomplete="off"></div>' +
              '<button class="icon-btn" data-act="toggle-theme" title="تبديل الوضع" aria-label="تبديل الوضع">' + ICON.moon + '</button>' +
              '<button class="icon-btn" data-act="new-client" title="عميل جديد" aria-label="عميل جديد">' + ICON.plus + '</button>' +
            '</div>' +
          '</header>' +
          '<main class="view" id="view"></main>' +
        '</div>' +
        '<nav class="tabbar">' + tabHTML + '</nav>' +
        '<button class="fab" data-act="new-invoice" aria-label="فاتورة جديدة">' + ICON.plus + '</button>' +
      '</div>';

    var gs = document.getElementById('globalSearch');
    gs.addEventListener('input', function () {
      UI.globalQ = gs.value.trim();
      if (UI.globalQ) {
        if (!/^#\/clients/.test(location.hash)) location.hash = '#/clients';
        UI.clientQ = UI.globalQ;
        renderView();
      } else {
        UI.clientQ = '';
        renderView();
      }
    });
  }

  function setActiveNav(key) {
    $$('.nav-item').forEach(function (a) { a.classList.toggle('active', a.dataset.nav === key); });
    $$('.tab').forEach(function (a) { a.classList.toggle('active', a.dataset.nav === key); });
  }

  function updateBadges() {
    var openTasks = S.tasks.filter(function (t) { return !t.done; }).length;
    var dueInv = S.invoices.filter(function (i) { return effStatus(i) === 'overdue'; }).length;
    var bt = document.querySelector('[data-badge="tasks"]');
    var bi = document.querySelector('[data-badge="invoices"]');
    if (bt) { bt.hidden = !openTasks; bt.textContent = openTasks; }
    if (bi) { bi.hidden = !dueInv; bi.textContent = dueInv; }
    var dot = document.querySelector('[data-storage-dot]');
    var txt = document.querySelector('[data-storage-text]');
    if (dot && txt) {
      dot.classList.toggle('warn', !persistent);
      txt.textContent = persistent ? 'البيانات محفوظة على جهازك' : 'وضع معاينة: الحفظ غير متاح';
    }
  }

  function renderView() {
    var r = parseRoute();
    var p = r.parts;
    var key = 'dash';
    var title = 'لوحة التحكم';
    var sub = dayName(todayISO()) + '، ' + fmtDate(todayISO());
    var html = '';

    if (p[0] === 'clients') {
      key = 'clients'; title = 'العملاء'; sub = S.clients.length + ' عميل مسجّل';
      if (p[1]) {
        var c = clientById(p[1]);
        if (!c) { html = notFound('العميل'); }
        else { html = clientDetailView(c); title = c.name; sub = c.company || 'ملف العميل'; }
      } else { html = clientsView(); }
    } else if (p[0] === 'tasks') {
      key = 'tasks'; title = 'المتابعات والمواعيد'; sub = openTaskCount() + ' متابعة مفتوحة';
      html = tasksView();
    } else if (p[0] === 'invoices') {
      key = 'invoices';
      if (p[1] === 'new') { html = invoiceEditorView(null); title = 'فاتورة جديدة'; sub = 'املأ البيانات واحفظ'; }
      else if (p[1] && p[2] === 'edit') {
        var iv = invoiceById(p[1]);
        if (!iv) html = notFound('الفاتورة');
        else { html = invoiceEditorView(iv); title = 'تعديل ' + iv.number; sub = 'تعديل البيانات'; }
      } else if (p[1]) {
        var iv2 = invoiceById(p[1]);
        if (!iv2) html = notFound('الفاتورة');
        else { html = invoicePreviewView(iv2); title = iv2.type === 'quote' ? 'عرض سعر' : 'فاتورة'; sub = iv2.number; }
      } else {
        title = 'الفواتير وعروض الأسعار'; sub = S.invoices.length + ' مستند';
        html = invoicesView();
      }
    } else if (p[0] === 'reports') {
      key = 'reports'; title = 'التقارير'; sub = 'نظرة على الأداء'; html = reportsView();
    } else if (p[0] === 'templates') {
      key = 'templates'; title = 'قوالب واتساب'; sub = 'رسائل جاهزة بضغطة'; html = templatesView();
    } else if (p[0] === 'settings') {
      key = 'settings'; title = 'الإعدادات'; sub = 'بياناتك وتفضيلاتك'; html = settingsView();
    } else {
      html = dashView();
    }

    document.getElementById('view').innerHTML = html;
    document.getElementById('pageTitle').textContent = title;
    document.getElementById('pageSub').textContent = sub;
    setActiveNav(key);
    updateBadges();
    afterRender(r);
  }

  function afterRender(r) {
    var cs = $('#clientSearch');
    if (cs) cs.value = UI.clientQ;
    var is = $('#invSearch');
    if (is) is.value = UI.invQ;
    if (r.parts[0] === 'invoices' && (r.parts[2] === 'edit' || r.parts[1] === 'new')) recalcInvoice();
  }

  function notFound(what) {
    return '<div class="empty">' + ICON.box + '<b>' + what + ' غير موجود</b><p>يمكن يكون اتحذف أو الرابط قديم.</p>' +
      '<a class="btn" href="#/">الرجوع للوحة التحكم</a></div>';
  }

  function openTaskCount() {
    return S.tasks.filter(function (t) { return !t.done; }).length;
  }

  function avatarHTML(name, size) {
    var colors = ['#D8B463', '#6E9BFF', '#39D98A', '#FFB84D', '#B08BFF', '#FF8FA3', '#5AD2E6'];
    var sum = 0;
    for (var i = 0; i < name.length; i++) sum += name.charCodeAt(i);
    var col = colors[sum % colors.length];
    var initial = (name || '؟').trim().charAt(0);
    var st = size ? 'width:' + size + 'px;height:' + size + 'px;flex:0 0 ' + size + 'px;font-size:' + Math.round(size * 0.4) + 'px;border-radius:' + Math.round(size * 0.32) + 'px;' : '';
    return '<div class="avatar" style="background:linear-gradient(150deg,' + col + ',#ffffff88);' + st + '">' + esc(initial) + '</div>';
  }

  /* ==========================================================
     6) لوحة التحكم
     ========================================================== */
  function dashView() {
    var monthNow = monthKey(todayISO());
    var paidThisMonth = S.invoices.reduce(function (s, i) {
      if (i.status !== 'paid' || i.type !== 'invoice') return s;
      if (monthKey(i.paidAt || i.date) !== monthNow) return s;
      return s + invoiceTotals(i).total;
    }, 0);
    var prevKey = monthKey(isoOf(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)));
    var paidPrev = S.invoices.reduce(function (s, i) {
      if (i.status !== 'paid' || i.type !== 'invoice') return s;
      if (monthKey(i.paidAt || i.date) !== prevKey) return s;
      return s + invoiceTotals(i).total;
    }, 0);
    var delta = paidPrev > 0 ? Math.round(((paidThisMonth - paidPrev) / paidPrev) * 100) : (paidThisMonth > 0 ? 100 : 0);

    var dueTotal = S.invoices.reduce(function (s, i) {
      var st = effStatus(i);
      if (i.type !== 'invoice' || st === 'paid' || st === 'draft' || st === 'cancelled') return s;
      return s + invoiceTotals(i).total;
    }, 0);
    var overdueCount = S.invoices.filter(function (i) { return effStatus(i) === 'overdue'; }).length;

    var todayTasks = S.tasks.filter(function (t) { return !t.done && t.date <= todayISO(); })
      .sort(function (a, b) { return (a.date + (a.time || '')) < (b.date + (b.time || '')) ? -1 : 1; });

    var chart = revenueByMonth(6);
    var maxV = Math.max.apply(null, chart.map(function (c) { return c.total; }).concat([1]));

    var attention = S.invoices.filter(function (i) {
      var st = effStatus(i);
      return st === 'overdue' || (st === 'sent' && i.type === 'invoice');
    }).sort(function (a, b) { return (a.dueDate || '') < (b.dueDate || '') ? -1 : 1; }).slice(0, 4);

    var topClients = S.clients.map(function (c) {
      var st = clientStats(c.id);
      return { c: c, total: st.totalPaid };
    }).filter(function (x) { return x.total > 0; }).sort(function (a, b) { return b.total - a.total; }).slice(0, 4);
    var topMax = topClients.length ? topClients[0].total : 1;

    var html = '';

    html += '<section class="hero">' +
      '<h2>أهلًا ' + esc((S.settings.owner || '').split(' ')[0]) + '</h2>' +
      '<p>' + (overdueCount > 0
        ? 'عندك <b style="color:var(--red)">' + overdueCount + '</b> فاتورة متأخرة، و' + todayTasks.length + ' متابعة مستنية النهاردة.'
        : 'مفيش فواتير متأخرة النهاردة. عندك ' + todayTasks.length + ' متابعة في قائمتك.') + '</p>' +
      '<div class="hero-row">' +
        '<button class="btn primary" data-act="new-invoice">' + ICON.plus + ' فاتورة جديدة</button>' +
        '<button class="btn" data-act="new-task">' + ICON.cal + ' متابعة</button>' +
        '<button class="btn ghost" data-act="new-client">' + ICON.users + ' عميل جديد</button>' +
      '</div>' +
    '</section>';

    html += '<div class="kpis">' +
      kpi('إيراد الشهر', money(paidThisMonth), (delta >= 0 ? '<span class="up">▲ ' + Math.abs(delta) + '%</span>' : '<span class="down">▼ ' + Math.abs(delta) + '%</span>') + ' عن الشهر اللي فات') +
      kpi('مستحقات', money(dueTotal), overdueCount > 0 ? '<span class="down">' + overdueCount + ' فاتورة متأخرة</span>' : 'كله في الميعاد') +
      kpi('العملاء', num(S.clients.length), S.clients.filter(function (c) { return c.stage === 'lead'; }).length + ' مهتم جديد') +
      kpi('متابعات مفتوحة', num(openTaskCount()), todayTasks.length + ' النهاردة أو متأخرة') +
    '</div>';

    html += '<div class="dash-grid"><div>';

    html += '<div class="card" style="margin-bottom:14px">' +
      '<div class="card-title">' + ICON.chart + ' الإيراد آخر ٦ شهور<span class="hint">المحصّل فقط</span></div>' +
      barChart(chart, maxV) +
      '</div>';

    html += '<div class="card">' +
      '<div class="card-title">' + ICON.clock + ' محتاجة متابعة<span class="hint"><a href="#/invoices" style="color:var(--gold)">الكل</a></span></div>';
    if (!attention.length) {
      html += '<div class="empty" style="padding:22px">' + ICON.check + '<b>تمام، مفيش حاجة متأخرة</b><p>كل الفواتير محصّلة أو في ميعادها.</p></div>';
    } else {
      html += '<div class="rows">' + attention.map(function (i) {
        var cl = clientById(i.clientId);
        var t = invoiceTotals(i);
        return '<div class="row" data-act="open-invoice" data-id="' + i.id + '">' +
          '<div class="row-main"><b>' + esc(cl ? cl.name : 'عميل محذوف') + '</b><span>' + esc(i.number) + ' · ' + relDay(i.dueDate) + '</span></div>' +
          '<div class="row-side"><b>' + money(t.total) + '</b>' + statusChip(i) + '</div>' +
        '</div>';
      }).join('') + '</div>';
    }
    html += '</div>';

    html += '</div><div>';

    html += '<div class="card" style="margin-bottom:14px">' +
      '<div class="card-title">' + ICON.cal + ' النهاردة<span class="hint"><a href="#/tasks" style="color:var(--gold)">الكل</a></span></div>';
    if (!todayTasks.length) {
      html += '<div class="empty" style="padding:22px">' + ICON.check + '<b>يومك فاضي</b><p>ضيف متابعة عشان متنساش حد.</p><button class="btn sm" data-act="new-task">إضافة متابعة</button></div>';
    } else {
      html += '<div class="rows">' + todayTasks.slice(0, 5).map(function (t) {
        var cl = clientById(t.clientId);
        return '<div class="row" data-act="toggle-task" data-id="' + t.id + '">' +
          '<div class="avatar" style="background:rgba(216,180,99,.14);color:var(--gold-2)">' + ICON.check + '</div>' +
          '<div class="row-main"><b>' + esc(t.title) + '</b><span>' + esc(cl ? cl.name : '') + (t.time ? ' · ' + t.time : '') + ' · ' + relDay(t.date) + '</span></div>' +
        '</div>';
      }).join('') + '</div>';
    }
    html += '</div>';

    html += '<div class="card">' +
      '<div class="card-title">' + ICON.users + ' أفضل العملاء</div>';
    if (!topClients.length) {
      html += '<div class="empty" style="padding:22px"><b>لسه مفيش إيراد</b><p>أول فاتورة مدفوعة هتظهر هنا.</p></div>';
    } else {
      html += topClients.map(function (x) {
        return '<div class="stat-line"><span style="min-width:92px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.c.name) + '</span>' +
          '<span class="bar"><i style="width:' + Math.max(6, pct(x.total, topMax)) + '%"></i></span>' +
          '<b class="num">' + num(Math.round(x.total)) + '</b></div>';
      }).join('');
    }
    html += '</div>';

    html += '</div></div>';

    return html;
  }

  function kpi(label, value, foot) {
    return '<div class="kpi"><div class="kpi-label">' + label + '</div>' +
      '<div class="kpi-value num">' + value + '</div>' +
      '<div class="kpi-foot">' + (foot || '') + '</div></div>';
  }

  function barChart(data, maxV) {
    var W = 320, H = 150, padB = 24, padT = 18, padX = 6;
    var n = data.length;
    var slot = (W - padX * 2) / n;
    var bw = Math.min(30, slot * 0.52);
    var plotH = H - padB - padT;
    var bars = '', grid = '';
    for (var g = 0; g <= 3; g++) {
      var gy = padT + (plotH / 3) * g;
      grid += '<line x1="0" y1="' + gy + '" x2="' + W + '" y2="' + gy + '" stroke="rgba(255,255,255,.06)" stroke-width="1"/>';
    }
    data.forEach(function (d, i) {
      var h = (maxV > 0 ? (d.total / maxV) : 0) * plotH;
      if (h < 3 && d.total > 0) h = 3;
      var x = padX + i * slot + (slot - bw) / 2;
      var y = padT + plotH - h;
      bars += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="4" fill="url(#goldGrad)" opacity="' + (d.total ? 1 : .18) + '"/>';
      bars += '<text x="' + (x + bw / 2) + '" y="' + (H - 7) + '" text-anchor="middle" fill="#7d8ca8" font-size="9.5">' + d.label + '</text>';
      if (d.total) bars += '<text x="' + (x + bw / 2) + '" y="' + (y - 6) + '" text-anchor="middle" fill="#93A3BF" font-size="9">' + num(Math.round(d.total / 1000)) + 'k</text>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block" role="img" aria-label="الإيراد الشهري">' +
      '<defs><linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#F2DCA6"/><stop offset="100%" stop-color="#A9852F"/></linearGradient></defs>' +
      grid + bars + '</svg>';
  }

  /* ==========================================================
     7) العملاء
     ========================================================== */
  var STAGE_LABEL = { lead: 'مهتم', active: 'عميل', vip: 'مميز', paused: 'متوقف' };
  var STAGE_CLASS = { lead: 'amber', active: 'blue', vip: 'gold', paused: '' };

  function filteredClients() {
    var q = UI.clientQ.trim().toLowerCase();
    return S.clients.filter(function (c) {
      if (UI.clientFilter !== 'all' && c.stage !== UI.clientFilter) return false;
      if (!q) return true;
      return (c.name + ' ' + (c.company || '') + ' ' + (c.phone || '') + ' ' + (c.notes || '')).toLowerCase().indexOf(q) > -1;
    });
  }

  function clientsView() {
    var list = filteredClients();
    var html = '';

    html += '<div class="toolbar">' +
      '<div class="field-search">' + ICON.search + '<input id="clientSearch" type="search" placeholder="ابحث بالاسم أو الموبايل…" autocomplete="off" data-search="client"></div>' +
      '<button class="btn primary" data-act="new-client">' + ICON.plus + ' عميل</button>' +
    '</div>';

    html += '<div class="seg" style="margin-bottom:14px">' +
      ['all:الكل', 'active:عملاء', 'lead:مهتم', 'vip:مميز', 'paused:متوقف'].map(function (s) {
        var p = s.split(':');
        return '<button data-act="filter-clients" data-val="' + p[0] + '" class="' + (UI.clientFilter === p[0] ? 'on' : '') + '">' + p[1] +
          ' <span style="opacity:.6">' + (p[0] === 'all' ? S.clients.length : S.clients.filter(function (c) { return c.stage === p[0]; }).length) + '</span></button>';
      }).join('') + '</div>';

    if (!list.length) {
      html += '<div class="empty">' + ICON.users + '<b>' + (UI.clientQ ? 'مفيش نتائج للبحث' : 'ابدأ بإضافة أول عميل') + '</b>' +
        '<p>' + (UI.clientQ ? 'جرّب اسم تاني أو رقم موبايل.' : 'كل عميل بتضيفه بيبقى عنده ملف كامل: فواتير، متابعات، وملاحظات.') + '</p>' +
        '<button class="btn primary" data-act="new-client">' + ICON.plus + ' إضافة عميل</button></div>';
    } else {
      html += '<div class="rows">' + list.map(function (c) {
        var st = clientStats(c.id);
        var side = st.totalDue > 0 ? '<b style="color:var(--amber)">' + money(st.totalDue) + '</b><span>مستحق</span>'
          : (st.totalPaid > 0 ? '<b>' + money(st.totalPaid) + '</b><span>إجمالي مدفوع</span>' : '<span>لسه مفيش فواتير</span>');
        return '<div class="row" data-act="open-client" data-id="' + c.id + '">' +
          avatarHTML(c.name) +
          '<div class="row-main"><b>' + esc(c.name) + '</b><span>' + esc(c.company || c.phone || 'بدون شركة') + '</span></div>' +
          '<div class="row-side">' + side + '</div>' +
          '<span class="chip ' + (STAGE_CLASS[c.stage] || '') + '" style="margin-inline-start:6px">' + (STAGE_LABEL[c.stage] || '') + '</span>' +
        '</div>';
      }).join('') + '</div>';
    }
    return html;
  }

  function clientDetailView(c) {
    var st = clientStats(c.id);
    var invs = invoicesFor(c.id);
    var tks = tasksFor(c.id);
    var openT = tks.filter(function (t) { return !t.done; });
    var html = '';

    html += '<a class="btn sm ghost" href="#/clients" style="margin-bottom:12px">' + ICON.back + ' كل العملاء</a>';

    html += '<div class="card gold" style="margin-bottom:14px">' +
      '<div style="display:flex;gap:12px;align-items:center">' +
        avatarHTML(c.name, 54) +
        '<div style="min-width:0;flex:1">' +
          '<h3 style="font-size:18px">' + esc(c.name) + '</h3>' +
          '<div style="font-size:12.5px;color:var(--muted-2);margin-top:2px">' + esc(c.company || 'بدون شركة') + (c.phone ? ' · ' + esc(c.phone) : '') + '</div>' +
          '<div class="tag-list"><span class="chip ' + (STAGE_CLASS[c.stage] || '') + '">' + (STAGE_LABEL[c.stage] || '') + '</span>' +
          (openT.length ? '<span class="chip amber">' + openT.length + ' متابعة مفتوحة</span>' : '') +
          (st.totalDue > 0 ? '<span class="chip red">مستحق ' + money(st.totalDue) + '</span>' : '') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="form-actions" style="margin-top:14px;flex-wrap:wrap">' +
        '<button class="btn sm primary" data-act="new-invoice" data-client="' + c.id + '">' + ICON.file + ' فاتورة</button>' +
        '<button class="btn sm" data-act="new-task" data-client="' + c.id + '">' + ICON.cal + ' متابعة</button>' +
        '<button class="btn sm" data-act="wa-compose" data-client="' + c.id + '">' + ICON.wa + ' واتساب</button>' +
        '<button class="btn sm ghost" data-act="edit-client" data-id="' + c.id + '">تعديل</button>' +
      '</div>' +
    '</div>';

    html += '<div class="kpis" style="grid-template-columns:repeat(3,1fr)">' +
      kpi('إجمالي مدفوع', money(st.totalPaid), st.paidCount + ' فاتورة') +
      kpi('مستحق', money(st.totalDue), st.totalDue > 0 ? 'محتاج تحصيل' : 'ولا حاجة') +
      kpi('فواتير', num(st.count), invs.filter(function (i) { return i.type === 'quote'; }).length + ' عرض سعر') +
    '</div>';

    html += '<div class="tabs-line">' +
      ['overview:نظرة عامة', 'invoices:الفواتير', 'tasks:المتابعات'].map(function (t) {
        var p = t.split(':');
        return '<button data-act="client-tab" data-val="' + p[0] + '" class="' + (UI.clientTab === p[0] ? 'on' : '') + '">' + p[1] + '</button>';
      }).join('') + '</div>';

    if (UI.clientTab === 'overview') {
      html += '<div class="card" style="margin-bottom:12px"><div class="card-title">بيانات التواصل</div>' +
        '<div class="rows">' +
          '<div class="row" style="cursor:default"><div class="row-main"><span>الموبايل</span><b class="num">' + esc(c.phone || '—') + '</b></div>' +
            (c.phone ? '<a class="btn sm" href="tel:' + esc(c.phone) + '">اتصال</a>' : '') + '</div>' +
          '<div class="row" style="cursor:default"><div class="row-main"><span>البريد</span><b>' + esc(c.email || '—') + '</b></div></div>' +
          '<div class="row" style="cursor:default"><div class="row-main"><span>الشركة</span><b>' + esc(c.company || '—') + '</b></div></div>' +
          '<div class="row" style="cursor:default"><div class="row-main"><span>عميل من</span><b>' + fmtDate(c.createdAt) + '</b></div></div>' +
        '</div>' +
        (c.notes ? '<div style="margin-top:12px;padding:12px;border-radius:12px;background:rgba(216,180,99,.07);border:1px solid rgba(216,180,99,.18);font-size:13px;line-height:1.7">' + esc(c.notes) + '</div>' : '') +
      '</div>';

      var timeline = invs.slice(0, 3).map(function (i) {
        return { at: i.date, text: (i.type === 'quote' ? 'عرض سعر ' : 'فاتورة ') + i.number + ' — ' + money(invoiceTotals(i).total) };
      }).concat(tks.slice(0, 3).map(function (t) {
        return { at: t.date, text: t.title };
      })).sort(function (a, b) { return a.at < b.at ? 1 : -1; });

      html += '<div class="card"><div class="card-title">آخر الحركة</div>' +
        (timeline.length ? '<div class="timeline">' + timeline.map(function (x) {
          return '<div class="tl-item"><b>' + esc(x.text) + '</b><span>' + fmtDate(x.at) + '</span></div>';
        }).join('') + '</div>' : '<p style="font-size:13px;color:var(--muted-2)">لسه مفيش حركة على العميل ده.</p>') +
      '</div>';
    }

    if (UI.clientTab === 'invoices') {
      if (!invs.length) {
        html += '<div class="empty">' + ICON.file + '<b>مفيش فواتير</b><p>اعمل أول فاتورة للعميل ده.</p><button class="btn primary" data-act="new-invoice" data-client="' + c.id + '">فاتورة جديدة</button></div>';
      } else {
        html += '<div class="rows">' + invs.map(function (i) {
          var t = invoiceTotals(i);
          return '<div class="row" data-act="open-invoice" data-id="' + i.id + '">' +
            '<div class="avatar" style="background:rgba(110,155,255,.14);color:var(--blue)">' + ICON.file + '</div>' +
            '<div class="row-main"><b>' + esc(i.number) + ' · ' + (i.type === 'quote' ? 'عرض سعر' : 'فاتورة') + '</b><span>' + fmtDate(i.date) + ' · ' + money(t.total) + '</span></div>' +
            '<div class="row-side">' + statusChip(i) + '</div></div>';
        }).join('') + '</div>';
      }
    }

    if (UI.clientTab === 'tasks') {
      if (!tks.length) {
        html += '<div class="empty">' + ICON.cal + '<b>مفيش متابعات</b><p>ضيف متابعة عشان متنسى العميل.</p><button class="btn primary" data-act="new-task" data-client="' + c.id + '">إضافة متابعة</button></div>';
      } else {
        html += '<div class="rows">' + tks.map(function (t) { return taskRow(t); }).join('') + '</div>';
      }
    }

    html += '<div style="margin-top:20px"><button class="btn danger sm" data-act="del-client" data-id="' + c.id + '">' + ICON.trash + ' حذف العميل</button></div>';
    return html;
  }

  /* ==========================================================
     8) المتابعات
     ========================================================== */
  function taskRow(t) {
    var cl = clientById(t.clientId);
    var late = !t.done && t.date < todayISO();
    return '<div class="row" data-act="toggle-task" data-id="' + t.id + '" style="' + (t.done ? 'opacity:.55' : '') + '">' +
      '<div class="avatar" style="background:' + (t.done ? 'rgba(57,217,138,.16)' : 'rgba(216,180,99,.14)') + ';color:' + (t.done ? 'var(--green)' : 'var(--gold-2)') + '">' + ICON.check + '</div>' +
      '<div class="row-main"><b style="' + (t.done ? 'text-decoration:line-through' : '') + '">' + esc(t.title) + '</b>' +
      '<span>' + esc(cl ? cl.name : 'بدون عميل') + (t.time ? ' · ' + t.time : '') + '</span></div>' +
      '<div class="row-side"><b style="font-size:11.5px;color:' + (late ? 'var(--red)' : 'var(--muted)') + '">' + relDay(t.date) + '</b>' +
      '<span>' + (t.kind === 'meeting' ? 'اجتماع' : t.kind === 'call' ? 'مكالمة' : 'متابعة') + '</span></div>' +
    '</div>';
  }

  function tasksView() {
    var f = UI.taskFilter;
    var list = S.tasks.filter(function (t) {
      if (f === 'open') return !t.done;
      if (f === 'today') return !t.done && t.date <= todayISO();
      if (f === 'late') return !t.done && t.date < todayISO();
      if (f === 'done') return t.done;
      return true;
    }).sort(function (a, b) { return (a.date + (a.time || '')) < (b.date + (b.time || '')) ? -1 : 1; });

    var html = '<div class="toolbar">' +
      '<div class="seg" style="flex:1">' +
        ['open:مفتوحة', 'today:النهاردة', 'late:متأخرة', 'done:خلصت'].map(function (s) {
          var p = s.split(':');
          var count = p[0] === 'open' ? openTaskCount() : (p[0] === 'today' ? S.tasks.filter(function (t) { return !t.done && t.date <= todayISO(); }).length : '');
          return '<button data-act="filter-tasks" data-val="' + p[0] + '" class="' + (f === p[0] ? 'on' : '') + '">' + p[1] + (count !== '' ? ' ' + count : '') + '</button>';
        }).join('') +
      '</div>' +
      '<button class="btn primary" data-act="new-task">' + ICON.plus + ' متابعة</button>' +
    '</div>';

    if (!list.length) {
      html += '<div class="empty">' + ICON.cal + '<b>' + (f === 'done' ? 'مفيش حاجة مكتملة' : 'مفيش متابعات هنا') + '</b>' +
        '<p>أي متابعة أو موعد بتضيفه هنا مع تنبيه بالتاريخ.</p><button class="btn primary" data-act="new-task">' + ICON.plus + ' إضافة متابعة</button></div>';
    } else {
      var groups = {};
      list.forEach(function (t) { (groups[t.date] = groups[t.date] || []).push(t); });
      var keys = Object.keys(groups).sort();
      html += keys.map(function (k) {
        var label = relDay(k) === fmtDateShort(k) ? fmtDate(k) : relDay(k) + ' · ' + fmtDateShort(k);
        return '<div class="sec-head"><h3>' + label + '</h3><span style="font-size:11.5px;color:var(--muted-2)">' + groups[k].length + '</span></div>' +
          '<div class="rows">' + groups[k].map(taskRow).join('') + '</div>';
      }).join('');
    }
    return html;
  }

  /* ==========================================================
     9) الفواتير — القائمة
     ========================================================== */
  function filteredInvoices() {
    var q = UI.invQ.trim().toLowerCase();
    return S.invoices.filter(function (i) {
      var st = effStatus(i);
      if (UI.invFilter === 'invoice' && i.type !== 'invoice') return false;
      if (UI.invFilter === 'quote' && i.type !== 'quote') return false;
      if (UI.invFilter === 'paid' && st !== 'paid') return false;
      if (UI.invFilter === 'overdue' && st !== 'overdue') return false;
      if (UI.invFilter === 'open' && (st === 'paid' || st === 'draft' || st === 'cancelled')) return false;
      if (!q) return true;
      var cl = clientById(i.clientId);
      return (i.number + ' ' + (cl ? cl.name : '') + ' ' + (i.note || '')).toLowerCase().indexOf(q) > -1;
    }).sort(function (a, b) { return (a.date + a.number) < (b.date + b.number) ? 1 : -1; });
  }

  function invoicesView() {
    var list = filteredInvoices();
    var totalAll = list.reduce(function (s, i) { return s + invoiceTotals(i).total; }, 0);
    var html = '';

    html += '<div class="toolbar">' +
      '<div class="field-search">' + ICON.search + '<input id="invSearch" type="search" placeholder="ابحث برقم الفاتورة أو العميل…" autocomplete="off" data-search="invoice"></div>' +
      '<button class="btn primary" data-act="new-invoice">' + ICON.plus + ' جديد</button>' +
    '</div>';

    html += '<div class="seg" style="margin-bottom:14px">' +
      ['all:الكل', 'invoice:فواتير', 'quote:عروض', 'open:غير محصّلة', 'paid:مدفوعة', 'overdue:متأخرة'].map(function (s) {
        var p = s.split(':');
        return '<button data-act="filter-invoices" data-val="' + p[0] + '" class="' + (UI.invFilter === p[0] ? 'on' : '') + '">' + p[1] + '</button>';
      }).join('') + '</div>';

    if (!list.length) {
      html += '<div class="empty">' + ICON.file + '<b>مفيش مستندات هنا</b><p>ابدأ بفاتورة أو عرض سعر، واطبعه أو ابعته واتساب بضغطة.</p>' +
        '<button class="btn primary" data-act="new-invoice">' + ICON.plus + ' إنشاء فاتورة</button></div>';
    } else {
      html += '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted-2);margin:0 4px 8px">' +
        '<span>' + list.length + ' مستند</span><span class="num">الإجمالي: ' + money(totalAll) + '</span></div>';
      html += '<div class="rows">' + list.map(function (i) {
        var cl = clientById(i.clientId);
        var t = invoiceTotals(i);
        return '<div class="row" data-act="open-invoice" data-id="' + i.id + '">' +
          '<div class="avatar" style="background:' + (i.type === 'quote' ? 'rgba(176,139,255,.16);color:var(--violet)' : 'rgba(110,155,255,.14);color:var(--blue)') + '">' + ICON.file + '</div>' +
          '<div class="row-main"><b>' + esc(i.number) + '</b><span>' + esc(cl ? cl.name : 'عميل محذوف') + ' · ' + fmtDateShort(i.date) + '</span></div>' +
          '<div class="row-side"><b class="num">' + money(t.total) + '</b><span style="margin-top:2px">' + statusChip(i) + '</span></div>' +
        '</div>';
      }).join('') + '</div>';
    }
    return html;
  }

  /* ==========================================================
     10) الفواتير — المحرر
     ========================================================== */
  function invoiceEditorView(inv) {
    var isNew = !inv;
    var d = inv || {
      id: '', number: '', clientId: UI.newInvoiceClient || (S.clients[0] ? S.clients[0].id : ''),
      type: 'invoice', date: todayISO(), dueDate: isoOf(addDays(new Date(), 14)),
      items: [{ desc: '', qty: 1, price: 0 }], discount: 0, taxRate: S.settings.taxRate || 0,
      status: 'draft', note: 'شكرًا لتعاملكم معنا.'
    };
    if (!d.items || !d.items.length) d.items = [{ desc: '', qty: 1, price: 0 }];

    var clientOpts = S.clients.map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === d.clientId ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');

    var html = '<a class="btn sm ghost" href="#/invoices" style="margin-bottom:12px">' + ICON.back + ' الفواتير</a>';

    html += '<form id="invoiceForm" data-id="' + esc(d.id) + '">';

    html += '<div class="card" style="margin-bottom:12px">' +
      '<div class="seg" style="margin-bottom:14px">' +
        '<button type="button" data-act="inv-type" data-val="invoice" class="' + (d.type === 'invoice' ? 'on' : '') + '">فاتورة</button>' +
        '<button type="button" data-act="inv-type" data-val="quote" class="' + (d.type === 'quote' ? 'on' : '') + '">عرض سعر</button>' +
      '</div>' +
      '<input type="hidden" id="invType" value="' + d.type + '">' +
      '<div class="form">' +
        '<div class="field"><label>العميل</label><select id="invClient" required>' +
          (S.clients.length ? clientOpts : '<option value="">— أضف عميل أولًا —</option>') + '</select></div>' +
        '<div class="grid2">' +
          '<div class="field"><label>التاريخ</label><input type="date" id="invDate" value="' + esc(d.date) + '"></div>' +
          '<div class="field"><label>الاستحقاق</label><input type="date" id="invDue" value="' + esc(d.dueDate) + '"></div>' +
        '</div>' +
      '</div>' +
    '</div>';

    html += '<div class="card" style="margin-bottom:12px">' +
      '<div class="card-title">البنود<span class="hint">الكمية × السعر</span></div>' +
      '<div class="inv-lines" id="invLines">' +
        d.items.map(function (it) { return invLineHTML(it); }).join('') +
      '</div>' +
      '<button type="button" class="btn sm" data-act="add-line" style="margin-top:10px">' + ICON.plus + ' إضافة بند</button>' +
      '<div class="totals" id="invTotals"></div>' +
    '</div>';

    html += '<div class="card" style="margin-bottom:12px">' +
      '<div class="grid2">' +
        '<div class="field"><label>خصم (مبلغ)</label><input type="number" id="invDiscount" min="0" step="0.01" value="' + (d.discount || 0) + '" inputmode="decimal"></div>' +
        '<div class="field"><label>الضريبة %</label><input type="number" id="invTax" min="0" max="100" step="0.5" value="' + (d.taxRate == null ? (S.settings.taxRate || 0) : d.taxRate) + '" inputmode="decimal"></div>' +
      '</div>' +
      '<div class="field" style="margin-top:10px"><label>ملاحظات على المستند</label>' +
        '<textarea id="invNote" rows="2">' + esc(d.note || '') + '</textarea></div>' +
    '</div>';

    html += '<div class="form-actions">' +
      '<button type="submit" class="btn primary">' + ICON.check + ' حفظ</button>' +
      '<a class="btn" href="#/invoices">إلغاء</a>' +
    '</div>';

    html += '</form>';
    return html;
  }

  function invLineHTML(it) {
    return '<div class="inv-line">' +
      '<input class="l-desc" placeholder="وصف البند" value="' + esc(it.desc || '') + '">' +
      '<input class="l-qty" type="number" min="0" step="0.5" inputmode="decimal" value="' + (it.qty == null ? 1 : it.qty) + '" aria-label="الكمية">' +
      '<input class="l-price" type="number" min="0" step="0.01" inputmode="decimal" value="' + (it.price == null ? 0 : it.price) + '" aria-label="السعر">' +
      '<button type="button" class="del" data-act="del-line" aria-label="حذف البند">' + ICON.trash + '</button>' +
    '</div>';
  }

  function recalcInvoice() {
    var lines = $$('#invLines .inv-line');
    var sub = 0;
    lines.forEach(function (ln) {
      var q = parseFloat($('.l-qty', ln).value) || 0;
      var p = parseFloat($('.l-price', ln).value) || 0;
      sub += q * p;
    });
    var discEl = $('#invDiscount');
    var taxEl = $('#invTax');
    var disc = discEl ? Math.min(parseFloat(discEl.value) || 0, sub) : 0;
    var rate = taxEl ? (parseFloat(taxEl.value) || 0) : 0;
    var taxable = sub - disc;
    var tax = taxable * rate / 100;
    var total = taxable + tax;
    var box = $('#invTotals');
    if (!box) return;
    box.innerHTML =
      '<div><span>الإجمالي قبل الخصم</span><b class="num">' + money(sub) + '</b></div>' +
      (disc > 0 ? '<div><span>الخصم</span><b class="num" style="color:var(--red)">- ' + money(disc) + '</b></div>' : '') +
      (rate > 0 ? '<div><span>الضريبة (' + rate + '%)</span><b class="num">' + money(tax) + '</b></div>' : '') +
      '<div class="grand"><span>الإجمالي</span><b class="num">' + money(total) + '</b></div>';
  }

  /* ==========================================================
     11) الفواتير — المعاينة والطباعة
     ========================================================== */
  function invoicePreviewView(inv) {
    var cl = clientById(inv.clientId);
    var t = invoiceTotals(inv);
    var st = effStatus(inv);
    var html = '';

    html += '<a class="btn sm ghost" href="#/invoices" style="margin-bottom:12px">' + ICON.back + ' الفواتير</a>';

    html += '<div class="card gold" style="margin-bottom:12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
      '<div><div style="font-size:11.5px;color:var(--muted-2)">' + (inv.type === 'quote' ? 'عرض سعر' : 'فاتورة') + '</div>' +
      '<div style="font-size:17px;font-weight:800" class="num">' + esc(inv.number) + '</div></div>' +
      '<div style="margin-inline-start:auto;display:flex;gap:6px;align-items:center">' + statusChip(inv) +
        '<b class="num" style="font-size:18px;color:var(--gold-2)">' + money(t.total) + '</b></div>' +
    '</div>';

    html += '<div class="form-actions" style="margin-bottom:14px;flex-wrap:wrap">' +
      '<button class="btn primary" data-act="print-invoice" data-id="' + inv.id + '">' + ICON.print + ' طباعة / PDF</button>' +
      (st !== 'paid' && inv.type === 'invoice' ? '<button class="btn" data-act="mark-paid" data-id="' + inv.id + '">' + ICON.check + ' تم التحصيل</button>' : '') +
      (inv.type === 'quote' ? '<button class="btn" data-act="quote-to-invoice" data-id="' + inv.id + '">' + ICON.file + ' تحويل لفاتورة</button>' : '') +
      '<button class="btn" data-act="wa-invoice" data-id="' + inv.id + '">' + ICON.wa + ' واتساب</button>' +
      '<a class="btn ghost" href="#/invoices/' + inv.id + '/edit">تعديل</a>' +
    '</div>';

    html += invoiceSheetHTML(inv, cl, t);

    html += '<div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">' +
      '<button class="btn sm danger" data-act="del-invoice" data-id="' + inv.id + '">' + ICON.trash + ' حذف</button>' +
      '<button class="btn sm ghost" data-act="dup-invoice" data-id="' + inv.id + '">' + ICON.copy + ' نسخة جديدة</button>' +
    '</div>';

    return html;
  }

  function invoiceSheetHTML(inv, cl, t) {
    var s = S.settings;
    var rows = (inv.items || []).map(function (it, idx) {
      var lineTotal = (Number(it.qty) || 0) * (Number(it.price) || 0);
      return '<tr><td>' + (idx + 1) + '</td><td>' + esc(it.desc || '—') + '</td>' +
        '<td class="end num">' + num(it.qty) + '</td>' +
        '<td class="end num">' + money(it.price) + '</td>' +
        '<td class="end num">' + money(lineTotal) + '</td></tr>';
    }).join('');

    return '<div class="inv-sheet">' +
      '<div class="s-head">' +
        '<div class="s-brand">' + brandMark() + '<div><b>' + esc(s.business) + '</b><span>' + esc(s.phone) + (s.email ? ' · ' + esc(s.email) : '') + '</span></div></div>' +
        '<div class="s-title"><b>' + (inv.type === 'quote' ? 'عرض سعر' : 'فاتورة') + '</b>' +
          '<span class="num">' + esc(inv.number) + '</span><br><span>' + fmtDate(inv.date) + '</span></div>' +
      '</div>' +
      '<div style="display:flex;gap:14px;margin-bottom:12px;font-size:12.5px;flex-wrap:wrap">' +
        '<div style="flex:1;min-width:140px"><div style="color:var(--muted-2);font-size:11px">إلى</div><b>' + esc(cl ? cl.name : '—') + '</b>' +
          (cl && cl.company ? '<div style="color:var(--muted-2);font-size:11.5px">' + esc(cl.company) + '</div>' : '') +
          (cl && cl.phone ? '<div style="color:var(--muted-2);font-size:11.5px" class="num">' + esc(cl.phone) + '</div>' : '') + '</div>' +
        '<div style="text-align:end"><div style="color:var(--muted-2);font-size:11px">تاريخ الاستحقاق</div><b>' + fmtDate(inv.dueDate) + '</b></div>' +
      '</div>' +
      '<table><thead><tr><th>#</th><th>البند</th><th class="end">الكمية</th><th class="end">السعر</th><th class="end">الإجمالي</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>' +
      '<div class="s-foot">' +
        '<div class="s-note">' + esc(inv.note || '') + '</div>' +
        '<div class="s-total">' +
          '<div class="line"><span>الإجمالي</span><b class="num">' + money(t.sub) + '</b></div>' +
          (t.disc > 0 ? '<div class="line"><span>الخصم</span><b class="num">- ' + money(t.disc) + '</b></div>' : '') +
          (t.rate > 0 ? '<div class="line"><span>ضريبة ' + t.rate + '%</span><b class="num">' + money(t.tax) + '</b></div>' : '') +
          '<div class="grand num">' + money(t.total) + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function printInvoice(id) {
    var inv = invoiceById(id);
    if (!inv) return;
    var cl = clientById(inv.clientId);
    var t = invoiceTotals(inv);
    var s = S.settings;
    var rows = (inv.items || []).map(function (it, idx) {
      return '<tr><td>' + (idx + 1) + '</td><td>' + esc(it.desc || '') + '</td>' +
        '<td class="end">' + num(it.qty) + '</td><td class="end">' + num(it.price) + '</td>' +
        '<td class="end">' + num((Number(it.qty) || 0) * (Number(it.price) || 0)) + '</td></tr>';
    }).join('');

    var doc = '<div class="print-doc">' +
      '<div class="p-head">' +
        '<div class="p-brand"><b>' + esc(s.business) + '</b><span>' + esc(s.owner) + '</span><span>' + esc(s.phone) + (s.email ? ' · ' + esc(s.email) : '') + '</span><span>' + esc(s.address || '') + '</span></div>' +
        '<div class="p-meta"><b>' + (inv.type === 'quote' ? 'عرض سعر' : 'فاتورة') + '</b>' +
          '<span>' + esc(inv.number) + '</span><br><span>التاريخ: ' + fmtDate(inv.date) + '</span><br><span>الاستحقاق: ' + fmtDate(inv.dueDate) + '</span></div>' +
      '</div>' +
      '<div class="p-parties">' +
        '<div class="box"><i>فاتورة إلى</i><b>' + esc(cl ? cl.name : '—') + '</b><br><span style="font-size:11px;color:#555">' + esc(cl && cl.company ? cl.company : '') + '</span>' +
          (cl && cl.phone ? '<br><span style="font-size:11px;color:#555">' + esc(cl.phone) + '</span>' : '') + '</div>' +
        '<div class="box"><i>طريقة الدفع</i><b>تحويل بنكي / فودافون كاش</b><br><span style="font-size:11px;color:#555">برجاء إرسال إشعار التحويل</span></div>' +
      '</div>' +
      '<table><thead><tr><th>#</th><th>البند</th><th class="end">الكمية</th><th class="end">السعر</th><th class="end">الإجمالي</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="p-total"><table>' +
        '<tr><td>الإجمالي</td><td class="end">' + num(t.sub) + ' ' + esc(s.currency) + '</td></tr>' +
        (t.disc > 0 ? '<tr><td>الخصم</td><td class="end">- ' + num(t.disc) + '</td></tr>' : '') +
        (t.rate > 0 ? '<tr><td>ضريبة ' + t.rate + '%</td><td class="end">' + num(t.tax) + '</td></tr>' : '') +
        '<tr class="grand"><td>الإجمالي المستحق</td><td class="end">' + num(t.total) + ' ' + esc(s.currency) + '</td></tr>' +
      '</table></div>' +
      (inv.note ? '<div class="p-note">' + esc(inv.note) + '</div>' : '') +
      '<div class="p-sign"><div>توقيع العميل</div><div>توقيع ' + esc(s.business) + '</div></div>' +
    '</div>';

    document.getElementById('print-root').innerHTML = doc;
    try {
      window.print();
      log('طباعة ' + inv.number, 'print');
      save();
    } catch (e) {
      toast('المتصفح مش سامح بالطباعة هنا. افتح الملف في تاب جديد وجرب تاني.', 'err');
    }
  }

  /* ==========================================================
     12) التقارير
     ========================================================== */
  function reportsView() {
    var paid = S.invoices.filter(function (i) { return i.status === 'paid' && i.type === 'invoice'; });
    var totalPaid = paid.reduce(function (s, i) { return s + invoiceTotals(i).total; }, 0);
    var openInv = S.invoices.filter(function (i) {
      var st = effStatus(i);
      return i.type === 'invoice' && (st === 'sent' || st === 'overdue');
    });
    var totalDue = openInv.reduce(function (s, i) { return s + invoiceTotals(i).total; }, 0);
    var avg = paid.length ? totalPaid / paid.length : 0;
    var collectRate = (totalPaid + totalDue) > 0 ? Math.round((totalPaid / (totalPaid + totalDue)) * 100) : 0;

    var chart = revenueByMonth(6);
    var maxV = Math.max.apply(null, chart.map(function (c) { return c.total; }).concat([1]));

    var byStatus = { paid: 0, sent: 0, overdue: 0, draft: 0 };
    S.invoices.forEach(function (i) {
      var st = effStatus(i);
      if (byStatus[st] == null) byStatus[st] = 0;
      byStatus[st] += invoiceTotals(i).total;
    });

    var top = S.clients.map(function (c) {
      var st = clientStats(c.id);
      return { c: c, paid: st.totalPaid, due: st.totalDue, n: st.count };
    }).filter(function (x) { return x.paid > 0; }).sort(function (a, b) { return b.paid - a.paid; }).slice(0, 6);
    var topMax = top.length ? Math.max.apply(null, top.map(function (x) { return x.paid; })) || 1 : 1;

    var html = '';
    html += '<div class="kpis">' +
      kpi('إجمالي محصّل', money(totalPaid), paid.length + ' فاتورة مدفوعة') +
      kpi('مستحق حاليًا', money(totalDue), openInv.length + ' فاتورة مفتوحة') +
      kpi('متوسط الفاتورة', money(Math.round(avg)), 'على الفواتير المدفوعة') +
      kpi('نسبة التحصيل', collectRate + '%', collectRate > 70 ? 'أداء كويس' : 'محتاج متابعة') +
    '</div>';

    html += '<div class="card" style="margin-bottom:14px">' +
      '<div class="card-title">' + ICON.chart + ' الإيراد الشهري</div>' + barChart(chart, maxV) + '</div>';

    html += '<div class="dash-grid"><div>';

    html += '<div class="card" style="margin-bottom:14px"><div class="card-title">توزيع المستندات</div>' +
      '<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">' +
        donut([
          { label: 'مدفوعة', value: byStatus.paid || 0, color: '#39D98A' },
          { label: 'مُرسلة', value: byStatus.sent || 0, color: '#6E9BFF' },
          { label: 'متأخرة', value: byStatus.overdue || 0, color: '#FF6B6B' },
          { label: 'مسودات', value: byStatus.draft || 0, color: '#93A3BF' }
        ]) +
        '<div style="flex:1;min-width:150px">' +
          ['paid:مدفوعة:#39D98A', 'sent:مُرسلة:#6E9BFF', 'overdue:متأخرة:#FF6B6B', 'draft:مسودات:#93A3BF'].map(function (x) {
            var p = x.split(':');
            return '<div class="stat-line"><span style="width:9px;height:9px;border-radius:3px;background:' + p[2] + ';display:inline-block"></span>' +
              '<span style="flex:1">' + p[1] + '</span><b class="num">' + money(Math.round(byStatus[p[0]] || 0)) + '</b></div>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>';

    html += '<div class="card"><div class="card-title">أفضل العملاء</div>' +
      (top.length ? top.map(function (x) {
        return '<div style="margin-bottom:10px">' +
          '<div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px"><span>' + esc(x.c.name) + '</span><b class="num">' + money(Math.round(x.paid)) + '</b></div>' +
          '<div class="stat-line" style="margin-top:0"><span class="bar"><i style="width:' + Math.max(4, pct(x.paid, topMax)) + '%"></i></span></div>' +
          (x.due > 0 ? '<div style="font-size:10.5px;color:var(--amber);margin-top:2px">مستحق ' + money(x.due) + '</div>' : '') +
        '</div>';
      }).join('') : '<p style="font-size:13px;color:var(--muted-2)">لسه مفيش بيانات كفاية.</p>') +
    '</div>';

    html += '</div><div>';

    html += '<div class="card"><div class="card-title">تفصيل شهري</div>' +
      '<div style="font-size:12.5px">' + chart.map(function (m) {
        var count = S.invoices.filter(function (i) { return i.status === 'paid' && monthKey(i.paidAt || i.date) === m.key; }).length;
        return '<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)">' +
          '<span>' + m.label + '</span><span style="color:var(--muted-2);font-size:11.5px">' + count + ' فاتورة</span>' +
          '<b class="num">' + money(Math.round(m.total)) + '</b></div>';
      }).join('') + '</div>' +
    '</div>';

    html += '<div class="card" style="margin-top:14px"><div class="card-title">ملخص سريع</div>' +
      '<div class="stat-line"><span style="flex:1">عملاء مسجّلين</span><b class="num">' + S.clients.length + '</b></div>' +
      '<div class="stat-line"><span style="flex:1">فواتير صادرة</span><b class="num">' + S.invoices.filter(function (i) { return i.type === 'invoice'; }).length + '</b></div>' +
      '<div class="stat-line"><span style="flex:1">عروض أسعار</span><b class="num">' + S.invoices.filter(function (i) { return i.type === 'quote'; }).length + '</b></div>' +
      '<div class="stat-line"><span style="flex:1">متابعات مفتوحة</span><b class="num">' + openTaskCount() + '</b></div>' +
    '</div>';

    html += '</div></div>';
    return html;
  }

  function donut(segments) {
    var total = segments.reduce(function (s, x) { return s + x.value; }, 0);
    var r = 34, c = 2 * Math.PI * r;
    var offset = 0;
    var arcs = '';
    if (total <= 0) {
      arcs = '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="14"/>';
    } else {
      arcs = segments.map(function (s) {
        var len = (s.value / total) * c;
        var el = '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="' + s.color + '" stroke-width="14" ' +
          'stroke-dasharray="' + len + ' ' + (c - len) + '" stroke-dashoffset="' + (-offset) + '" transform="rotate(-90 50 50)" stroke-linecap="butt"/>';
        offset += len;
        return el;
      }).join('');
    }
    return '<svg viewBox="0 0 100 100" style="width:120px;height:120px;flex:0 0 120px">' + arcs +
      '<text x="50" y="47" text-anchor="middle" fill="#93A3BF" font-size="9">الإجمالي</text>' +
      '<text x="50" y="58" text-anchor="middle" fill="#ECF1FA" font-size="10" font-weight="700">' + num(Math.round(total / 1000)) + 'k</text></svg>';
  }

  /* ==========================================================
     13) قوالب واتساب
     ========================================================== */
  function templatesView() {
    var html = '<div class="toolbar">' +
      '<div style="font-size:12.5px;color:var(--muted-2);flex:1">المتغيرات: {{الاسم}} · {{المبلغ}} · {{رقم_الفاتورة}} · {{اليوم}} · {{الوقت}} · {{عدد_أيام}}</div>' +
      '<button class="btn primary" data-act="new-template">' + ICON.plus + ' قالب</button>' +
    '</div>';

    if (!S.templates.length) {
      html += '<div class="empty">' + ICON.chat + '<b>مفيش قوالب</b><p>اكتب رسالة مرة واحدة واستخدمها مع أي عميل بضغطة.</p>' +
        '<button class="btn primary" data-act="new-template">' + ICON.plus + ' إضافة قالب</button></div>';
    } else {
      html += '<div class="rows">' + S.templates.map(function (t) {
        return '<div class="card" style="padding:14px">' +
          '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">' +
            '<div class="avatar" style="width:32px;height:32px;flex:0 0 32px;border-radius:10px;font-size:13px;background:rgba(57,217,138,.16);color:var(--green)">' + ICON.wa + '</div>' +
            '<b style="font-size:14px">' + esc(t.name) + '</b>' +
            '<div style="margin-inline-start:auto;display:flex;gap:6px">' +
              '<button class="btn sm" data-act="use-template" data-id="' + t.id + '">استخدام</button>' +
              '<button class="btn sm ghost" data-act="edit-template" data-id="' + t.id + '">تعديل</button>' +
              '<button class="btn sm ghost" data-act="del-template" data-id="' + t.id + '" aria-label="حذف">' + ICON.trash + '</button>' +
            '</div>' +
          '</div>' +
          '<p style="font-size:12.5px;color:var(--muted);white-space:pre-wrap;line-height:1.75">' + esc(t.body) + '</p>' +
        '</div>';
      }).join('') + '</div>';
    }
    return html;
  }

  /* ==========================================================
     14) الإعدادات
     ========================================================== */
  function settingsView() {
    var s = S.settings;
    var html = '';

    html += '<form id="settingsForm" class="card" style="margin-bottom:12px">' +
      '<div class="card-title">' + ICON.gear + ' بيانات النشاط</div>' +
      '<div class="form">' +
        '<div class="field"><label>اسم النشاط</label><input id="setBusiness" value="' + esc(s.business) + '"></div>' +
        '<div class="grid2">' +
          '<div class="field"><label>اسمك</label><input id="setOwner" value="' + esc(s.owner) + '"></div>' +
          '<div class="field"><label>الموبايل</label><input id="setPhone" inputmode="tel" value="' + esc(s.phone) + '"></div>' +
        '</div>' +
        '<div class="grid2">' +
          '<div class="field"><label>البريد</label><input id="setEmail" inputmode="email" value="' + esc(s.email) + '"></div>' +
          '<div class="field"><label>العملة</label><input id="setCurrency" value="' + esc(s.currency) + '"></div>' +
        '</div>' +
        '<div class="field"><label>العنوان (يظهر في الفاتورة)</label><input id="setAddress" value="' + esc(s.address) + '"></div>' +
        '<div class="grid2">' +
          '<div class="field"><label>بادئة أرقام الفواتير</label><input id="setPrefix" value="' + esc(s.invoicePrefix) + '"><span class="hint">مثال: RZ-2026-001</span></div>' +
          '<div class="field"><label>الضريبة الافتراضية %</label><input id="setTax" type="number" min="0" max="100" step="0.5" value="' + (s.taxRate || 0) + '"></div>' +
        '</div>' +
        '<div class="form-actions"><button class="btn primary" type="submit">' + ICON.check + ' حفظ الإعدادات</button></div>' +
      '</div>' +
    '</form>';

    html += '<div class="card" style="margin-bottom:12px">' +
      '<div class="card-title">' + ICON.moon + ' المظهر</div>' +
      '<div class="seg">' +
        '<button data-act="set-theme" data-val="dark" class="' + (s.theme !== 'light' ? 'on' : '') + '">داكن فخم</button>' +
        '<button data-act="set-theme" data-val="light" class="' + (s.theme === 'light' ? 'on' : '') + '">فاتح</button>' +
      '</div>' +
    '</div>';

    html += '<div class="card" style="margin-bottom:12px">' +
      '<div class="card-title">' + ICON.download + ' النسخ الاحتياطي</div>' +
      '<p style="font-size:12.5px;color:var(--muted-2);margin-bottom:12px;line-height:1.7">بياناتك محفوظة على الجهاز ده بس. نزّل نسخة احتياطية بانتظام، وخصوصًا قبل ما تغيّر الموبايل أو تمسح بيانات المتصفح.</p>' +
      '<div class="form-actions" style="flex-wrap:wrap">' +
        '<button class="btn" data-act="export-data">' + ICON.download + ' تصدير نسخة</button>' +
        '<button class="btn" data-act="import-data">' + ICON.upload + ' استيراد نسخة</button>' +
      '</div>' +
      '<input type="file" id="importFile" accept="application/json,.json" hidden>' +
    '</div>';

    html += '<div class="card" style="margin-bottom:12px">' +
      '<div class="card-title">' + ICON.box + ' التطبيق</div>' +
      '<div class="stat-line"><span style="flex:1">الحفظ على الجهاز</span><b style="color:' + (persistent ? 'var(--green)' : 'var(--amber)') + '">' + (persistent ? 'شغال' : 'غير متاح هنا') + '</b></div>' +
      '<div class="stat-line"><span style="flex:1">وضع التطبيق (PWA)</span><b>' + (window.matchMedia('(display-mode: standalone)').matches ? 'مثبّت' : 'من المتصفح') + '</b></div>' +
      '<div class="stat-line"><span style="flex:1">عدد العملاء / الفواتير</span><b class="num">' + S.clients.length + ' / ' + S.invoices.length + '</b></div>' +
      '<div class="form-actions" style="margin-top:12px;flex-wrap:wrap">' +
        '<button class="btn" data-act="install-pwa">' + ICON.download + ' تثبيت على الشاشة</button>' +
        '<button class="btn ghost" data-act="seed-demo">بيانات تجريبية</button>' +
      '</div>' +
    '</div>';

    html += '<div class="card">' +
      '<div class="card-title" style="color:var(--red)">' + ICON.trash + ' منطقة الخطر</div>' +
      '<p style="font-size:12.5px;color:var(--muted-2);margin-bottom:12px">مسح كل البيانات رجوعه مش ممكن. نزّل نسخة احتياطية الأول.</p>' +
      '<button class="btn danger" data-act="reset-data">' + ICON.trash + ' مسح كل البيانات</button>' +
      '<p style="font-size:11px;color:var(--muted-2);margin-top:16px;text-align:center">رزق — نسخة ١.٠ · تطوير محمد فرج</p>' +
    '</div>';

    return html;
  }

  /* ==========================================================
     15) النوافذ (Modals)
     ========================================================== */
  function openModal(inner) {
    document.getElementById('modal-root').innerHTML =
      '<div class="modal-wrap" data-backdrop="1"><div class="modal" role="dialog" aria-modal="true">' + inner + '</div></div>';
    document.body.classList.add('no-scroll');
    var first = document.querySelector('.modal input, .modal textarea, .modal select');
    if (first && window.innerWidth > 700) setTimeout(function () { first.focus(); }, 60);
  }
  function closeModal() {
    document.getElementById('modal-root').innerHTML = '';
    document.body.classList.remove('no-scroll');
  }

  function confirmModal(title, text, label, fn) {
    UI.confirmFn = fn;
    openModal(
      '<div class="modal-head"><div><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></div>' +
      '<button class="modal-close" data-act="close-modal" aria-label="إغلاق">' + ICON.x + '</button></div>' +
      '<div class="form-actions"><button class="btn danger" data-act="confirm-yes">' + esc(label) + '</button>' +
      '<button class="btn ghost" data-act="close-modal">إلغاء</button></div>'
    );
  }

  function clientModal(client) {
    var c = client || { name: '', phone: '', email: '', company: '', stage: 'active', notes: '' };
    var isEdit = !!client;
    openModal(
      '<div class="modal-head"><div><h3>' + (isEdit ? 'تعديل عميل' : 'عميل جديد') + '</h3><p>' +
        (isEdit ? 'عدّل البيانات واحفظ' : 'الاسم والموبايل كفاية للبداية') + '</p></div>' +
      '<button class="modal-close" data-act="close-modal" aria-label="إغلاق">' + ICON.x + '</button></div>' +
      '<form id="clientForm" data-id="' + esc(c.id || '') + '" class="form">' +
        '<div class="field"><label>الاسم *</label><input id="cName" required value="' + esc(c.name) + '" placeholder="اسم العميل أو الشركة"></div>' +
        '<div class="grid2">' +
          '<div class="field"><label>الموبايل</label><input id="cPhone" inputmode="tel" value="' + esc(c.phone) + '" placeholder="01xxxxxxxxx"></div>' +
          '<div class="field"><label>الشركة</label><input id="cCompany" value="' + esc(c.company) + '"></div>' +
        '</div>' +
        '<div class="grid2">' +
          '<div class="field"><label>البريد</label><input id="cEmail" inputmode="email" value="' + esc(c.email) + '"></div>' +
          '<div class="field"><label>الحالة</label><select id="cStage">' +
            ['active:عميل', 'lead:مهتم', 'vip:مميز', 'paused:متوقف'].map(function (o) {
              var p = o.split(':');
              return '<option value="' + p[0] + '"' + (c.stage === p[0] ? ' selected' : '') + '>' + p[1] + '</option>';
            }).join('') + '</select></div>' +
        '</div>' +
        '<div class="field"><label>ملاحظات</label><textarea id="cNotes" rows="3" placeholder="أي تفاصيل تفتكرها عنه">' + esc(c.notes) + '</textarea></div>' +
        '<div class="form-actions"><button class="btn primary" type="submit">' + ICON.check + ' حفظ</button>' +
        '<button class="btn ghost" type="button" data-act="close-modal">إلغاء</button></div>' +
      '</form>'
    );
  }

  function taskModal(task, clientId) {
    var t = task || { title: '', date: todayISO(), time: '', kind: 'followup', note: '', clientId: clientId || '' };
    var opts = '<option value="">بدون عميل</option>' + S.clients.map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === t.clientId ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
    openModal(
      '<div class="modal-head"><div><h3>' + (task ? 'تعديل متابعة' : 'متابعة جديدة') + '</h3><p>هتظهر في قائمتك وفي ملف العميل</p></div>' +
      '<button class="modal-close" data-act="close-modal" aria-label="إغلاق">' + ICON.x + '</button></div>' +
      '<form id="taskForm" data-id="' + esc(t.id || '') + '" class="form">' +
        '<div class="field"><label>المطلوب *</label><input id="tTitle" required value="' + esc(t.title) + '" placeholder="مثال: متابعة عرض السعر"></div>' +
        '<div class="field"><label>العميل</label><select id="tClient">' + opts + '</select></div>' +
        '<div class="grid2">' +
          '<div class="field"><label>التاريخ</label><input id="tDate" type="date" value="' + esc(t.date) + '"></div>' +
          '<div class="field"><label>الوقت</label><input id="tTime" type="time" value="' + esc(t.time || '') + '"></div>' +
        '</div>' +
        '<div class="field"><label>النوع</label><select id="tKind">' +
          ['followup:متابعة', 'call:مكالمة', 'meeting:اجتماع'].map(function (o) {
            var p = o.split(':');
            return '<option value="' + p[0] + '"' + (t.kind === p[0] ? ' selected' : '') + '>' + p[1] + '</option>';
          }).join('') + '</select></div>' +
        '<div class="field"><label>ملاحظة</label><input id="tNote" value="' + esc(t.note || '') + '" placeholder="اختياري"></div>' +
        '<div class="form-actions"><button class="btn primary" type="submit">' + ICON.check + ' حفظ</button>' +
        '<button class="btn ghost" type="button" data-act="close-modal">إلغاء</button></div>' +
      '</form>'
    );
  }

  function templateModal(t) {
    var x = t || { name: '', body: '' };
    openModal(
      '<div class="modal-head"><div><h3>' + (t ? 'تعديل قالب' : 'قالب جديد') + '</h3><p>المتغيرات بتتغير تلقائي حسب العميل</p></div>' +
      '<button class="modal-close" data-act="close-modal" aria-label="إغلاق">' + ICON.x + '</button></div>' +
      '<form id="templateForm" data-id="' + esc(x.id || '') + '" class="form">' +
        '<div class="field"><label>اسم القالب *</label><input id="tpName" required value="' + esc(x.name) + '" placeholder="مثال: تذكير بموعد"></div>' +
        '<div class="field"><label>نص الرسالة *</label><textarea id="tpBody" rows="6" required placeholder="أهلًا {{الاسم}} 👋">' + esc(x.body) + '</textarea>' +
          '<span class="hint">متاح: {{الاسم}} {{المبلغ}} {{رقم_الفاتورة}} {{اليوم}} {{الوقت}} {{عدد_أيام}}</span></div>' +
        '<div class="form-actions"><button class="btn primary" type="submit">' + ICON.check + ' حفظ</button>' +
        '<button class="btn ghost" type="button" data-act="close-modal">إلغاء</button></div>' +
      '</form>'
    );
  }

  function waModal(clientId, presetBody, invoiceId) {
    var cl = clientById(clientId);
    var opts = S.templates.map(function (t) {
      return '<option value="' + t.id + '">' + esc(t.name) + '</option>';
    }).join('');
    openModal(
      '<div class="modal-head"><div><h3>رسالة واتساب</h3><p>' + esc(cl ? cl.name : 'اختر عميل') + (cl && cl.phone ? ' · ' + esc(cl.phone) : '') + '</p></div>' +
      '<button class="modal-close" data-act="close-modal" aria-label="إغلاق">' + ICON.x + '</button></div>' +
      '<div class="form">' +
        (S.clients.length ? '<div class="field"><label>العميل</label><select id="waClient">' + S.clients.map(function (c) {
          return '<option value="' + c.id + '"' + (c.id === clientId ? ' selected' : '') + '>' + esc(c.name) + '</option>';
        }).join('') + '</select></div>' : '') +
        (S.templates.length ? '<div class="field"><label>قالب</label><select id="waTemplate"><option value="">— بدون قالب —</option>' + opts + '</select></div>' : '') +
        '<div class="field"><label>الرسالة</label><textarea id="waBody" rows="6">' + esc(presetBody || '') + '</textarea></div>' +
        '<div class="form-actions"><button class="btn primary" data-act="wa-send" data-invoice="' + esc(invoiceId || '') + '">' + ICON.wa + ' فتح واتساب</button>' +
        '<button class="btn ghost" data-act="wa-copy">نسخ النص</button></div>' +
        '<p class="hint" style="font-size:11px;color:var(--muted-2)">لو الرقم مش متسجل، واتساب هيسألك تختار جهة الاتصال.</p>' +
      '</div>'
    );
  }

  function welcomeModal() {
    openModal(
      '<div class="modal-head"><div><h3>أهلًا في رزق</h3><p>نظام صغير لإدارة عملائك وفواتيرك من الموبايل</p></div></div>' +
      '<div style="font-size:13px;color:var(--muted);line-height:1.8;margin-bottom:16px">' +
        'كل حاجة بتتحفظ على جهازك بس، من غير حساب ولا إنترنت. تقدر تبدأ ببيانات تجريبية تشوف بيها الشكل، أو تبدأ فاضي وتضيف عملاءك.' +
      '</div>' +
      '<div class="form-actions" style="flex-direction:column">' +
        '<button class="btn primary block" data-act="start-demo">ابدأ ببيانات تجريبية</button>' +
        '<button class="btn ghost block" data-act="start-empty">ابدأ فاضي</button>' +
      '</div>'
    );
  }

  /* ==========================================================
     16) تنفيذ الأوامر
     ========================================================== */
  function toast(msg, kind) {
    var root = document.getElementById('toast-root');
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.innerHTML = (kind === 'err' ? ICON.x : ICON.check) + '<span>' + esc(msg) + '</span>';
    root.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .3s, transform .3s';
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(function () { el.remove(); }, 320);
    }, 2400);
  }

  function fillTemplate(body, ctx) {
    return String(body)
      .replace(/\{\{\s*الاسم\s*\}\}/g, ctx.name || '')
      .replace(/\{\{\s*المبلغ\s*\}\}/g, ctx.amount || '')
      .replace(/\{\{\s*رقم_الفاتورة\s*\}\}/g, ctx.invNumber || '')
      .replace(/\{\{\s*اليوم\s*\}\}/g, ctx.day || '')
      .replace(/\{\{\s*الوقت\s*\}\}/g, ctx.time || '')
      .replace(/\{\{\s*عدد_أيام\s*\}\}/g, ctx.days || '');
  }

  function waNumber(phone) {
    var d = String(phone || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.charAt(0) === '0') d = '20' + d.slice(1);
    return d;
  }

  function openWhatsApp(phone, text) {
    var n = waNumber(phone);
    var url = n ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(text) : 'https://wa.me/?text=' + encodeURIComponent(text);
    try {
      var w = window.open(url, '_blank', 'noopener');
      if (!w) throw new Error('blocked');
      log('رسالة واتساب', 'wa');
      save();
      return true;
    } catch (e) {
      toast('المتصفح منع فتح واتساب. انسخ النص وابعته بنفسك.', 'err');
      return false;
    }
  }

  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast('تم نسخ النص'); } catch (e) { toast('مش قادر أنسخ هنا', 'err'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('تم نسخ النص'); }, fallback);
    } else fallback();
  }

  function exportData() {
    var data = JSON.stringify(S, null, 2);
    var name = 'rizq-backup-' + todayISO() + '.json';
    try {
      var blob = new Blob([data], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast('تم تنزيل النسخة الاحتياطية');
    } catch (e) {
      openModal('<div class="modal-head"><div><h3>انسخ نسختك</h3><p>التنزيل مش متاح هنا — انسخ النص ده واحفظه في ملف</p></div>' +
        '<button class="modal-close" data-act="close-modal">' + ICON.x + '</button></div>' +
        '<textarea rows="10" style="width:100%;background:rgba(255,255,255,.05);color:var(--text);border:1px solid var(--line);border-radius:12px;padding:10px;font-size:11px">' + esc(data) + '</textarea>');
    }
  }

  function importData(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.clients)) throw new Error('bad');
        S = Object.assign(blankState(), parsed);
        S.settings = Object.assign(JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), parsed.settings || {});
        save();
        renderView();
        toast('تم استيراد البيانات');
      } catch (e) {
        toast('الملف مش صالح', 'err');
      }
    };
    reader.readAsText(file);
  }

  function applyTheme() {
    document.body.classList.toggle('light', S.settings.theme === 'light');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', S.settings.theme === 'light' ? '#F4F6FB' : '#070B14');
  }

  /* ---------- الموجّه العام للأحداث ---------- */
  document.addEventListener('click', function (ev) {
    var backdrop = ev.target.closest('[data-backdrop]');
    if (backdrop && ev.target === backdrop) { closeModal(); return; }

    var el = ev.target.closest('[data-act]');
    if (!el) return;
    var act = el.dataset.act;
    var id = el.dataset.id;
    var val = el.dataset.val;

    switch (act) {
      case 'close-modal': closeModal(); break;

      case 'confirm-yes':
        var fn = UI.confirmFn; UI.confirmFn = null; closeModal();
        if (fn) fn();
        break;

      /* العملاء */
      case 'new-client': closeModal(); clientModal(null); break;
      case 'edit-client': closeModal(); clientModal(clientById(id)); break;
      case 'open-client': location.hash = '#/clients/' + id; break;
      case 'del-client':
        var cc = clientById(id);
        confirmModal('حذف العميل؟', 'هيتحذف «' + (cc ? cc.name : '') + '» مع كل فواتيره ومتابعاته. مش هينفع التراجع.', 'احذف', function () {
          S.clients = S.clients.filter(function (x) { return x.id !== id; });
          S.invoices = S.invoices.filter(function (x) { return x.clientId !== id; });
          S.tasks = S.tasks.filter(function (x) { return x.clientId !== id; });
          log('حذف عميل', 'del'); save();
          location.hash = '#/clients'; renderView(); toast('تم حذف العميل');
        });
        break;
      case 'filter-clients': UI.clientFilter = val; renderView(); break;
      case 'client-tab': UI.clientTab = val; renderView(); break;

      /* المتابعات */
      case 'new-task': closeModal(); taskModal(null, el.dataset.client || ''); break;
      case 'edit-task': closeModal(); taskModal(S.tasks.filter(function (t) { return t.id === id; })[0]); break;
      case 'toggle-task':
        var t = S.tasks.filter(function (x) { return x.id === id; })[0];
        if (t) {
          t.done = !t.done;
          log((t.done ? 'إتمام متابعة: ' : 'إعادة فتح متابعة: ') + t.title, 'task');
          save(); renderView();
          if (t.done) toast('تم إتمام المتابعة');
        }
        break;
      case 'filter-tasks': UI.taskFilter = val; renderView(); break;

      /* الفواتير */
      case 'new-invoice':
        closeModal();
        UI.newInvoiceClient = el.dataset.client || '';
        if (!S.clients.length) { clientModal(null); toast('ضيف عميل الأول'); break; }
        location.hash = '#/invoices/new';
        break;
      case 'open-invoice': location.hash = '#/invoices/' + id; break;
      case 'inv-type':
        var hidden = $('#invType');
        if (hidden) hidden.value = val;
        $$('.seg [data-act="inv-type"]').forEach(function (b) { b.classList.toggle('on', b.dataset.val === val); });
        break;
      case 'add-line':
        var wrap = $('#invLines');
        if (wrap) {
          var div = document.createElement('div');
          div.className = 'inv-line';
          div.innerHTML = invLineHTML({ desc: '', qty: 1, price: 0 }).replace(/^<div class="inv-line">/, '').replace(/<\/div>$/, '');
          wrap.appendChild(div);
          recalcInvoice();
          var inputs = $$('.l-desc', wrap);
          if (inputs.length) inputs[inputs.length - 1].focus();
        }
        break;
      case 'del-line':
        var line = el.closest('.inv-line');
        if (line) {
          var all = $$('#invLines .inv-line');
          if (all.length <= 1) { toast('لازم بند واحد على الأقل', 'err'); break; }
          line.remove(); recalcInvoice();
        }
        break;
      case 'print-invoice': printInvoice(id); break;
      case 'mark-paid':
        var mi = invoiceById(id);
        if (mi) {
          mi.status = 'paid'; mi.paidAt = todayISO();
          log('تحصيل ' + mi.number, 'paid'); save(); renderView(); toast('تم تسجيل التحصيل');
        }
        break;
      case 'del-invoice':
        var di = invoiceById(id);
        confirmModal('حذف المستند؟', 'هيتحذف «' + (di ? di.number : '') + '» نهائيًا.', 'احذف', function () {
          S.invoices = S.invoices.filter(function (x) { return x.id !== id; });
          log('حذف مستند', 'del'); save();
          location.hash = '#/invoices'; renderView(); toast('تم الحذف');
        });
        break;
      case 'dup-invoice':
        var src = invoiceById(id);
        if (src) {
          var copy = JSON.parse(JSON.stringify(src));
          copy.id = uid('inv'); copy.number = nextInvoiceNumber();
          copy.date = todayISO(); copy.dueDate = isoOf(addDays(new Date(), 14));
          copy.status = 'draft'; copy.paidAt = null;
          S.invoices.unshift(copy); save();
          location.hash = '#/invoices/' + copy.id + '/edit';
          toast('تم إنشاء نسخة');
        }
        break;
      case 'quote-to-invoice':
        var q = invoiceById(id);
        if (q) {
          var ni = JSON.parse(JSON.stringify(q));
          ni.id = uid('inv'); ni.type = 'invoice'; ni.number = nextInvoiceNumber();
          ni.date = todayISO(); ni.dueDate = isoOf(addDays(new Date(), 14)); ni.status = 'draft'; ni.paidAt = null;
          S.invoices.unshift(ni); save();
          location.hash = '#/invoices/' + ni.id;
          toast('تم التحويل لفاتورة');
        }
        break;
      case 'filter-invoices': UI.invFilter = val; renderView(); break;

      /* واتساب والقوالب */
      case 'wa-compose': closeModal(); waModal(el.dataset.client || (S.clients[0] && S.clients[0].id), ''); break;
      case 'wa-invoice':
        var wi = invoiceById(id);
        if (wi) {
          var wc = clientById(wi.clientId);
          var wt = invoiceTotals(wi);
          var body = 'أهلًا ' + (wc ? wc.name : '') + ' 👋\n' +
            (wi.type === 'quote' ? 'عرض السعر ' : 'فاتورة ') + wi.number + ' بمبلغ ' + money(wt.total) + '.\n' +
            'تاريخ الاستحقاق: ' + fmtDate(wi.dueDate) + '.\nشكرًا لتعاملك مع ' + S.settings.business + '.';
          waModal(wi.clientId, body, wi.id);
        }
        break;
      case 'use-template':
        closeModal();
        var tpl = S.templates.filter(function (x) { return x.id === id; })[0];
        var firstCl = S.clients[0] || null;
        waModal(firstCl ? firstCl.id : '', tpl ? fillTemplate(tpl.body, {
          name: firstCl ? firstCl.name : '', day: dayName(todayISO()), time: '', days: 3
        }) : '');
        if (tpl) { var selT = $('#waTemplate'); if (selT) selT.value = tpl.id; }
        break;
      case 'wa-send':
        var sel = $('#waClient');
        var cl = sel ? clientById(sel.value) : null;
        var txt = ($('#waBody') || {}).value || '';
        if (!txt.trim()) { toast('اكتب رسالة الأول', 'err'); break; }
        closeModal();
        openWhatsApp(cl ? cl.phone : '', txt);
        break;
      case 'wa-copy':
        copyText(($('#waBody') || {}).value || '');
        break;
      case 'new-template': closeModal(); templateModal(null); break;
      case 'edit-template': closeModal(); templateModal(S.templates.filter(function (x) { return x.id === id; })[0]); break;
      case 'del-template':
        confirmModal('حذف القالب؟', 'مش هينفع ترجع تاني.', 'احذف', function () {
          S.templates = S.templates.filter(function (x) { return x.id !== id; });
          save(); renderView(); toast('تم حذف القالب');
        });
        break;

      /* الإعدادات */
      case 'set-theme': S.settings.theme = val; save(); applyTheme(); renderView(); break;
      case 'toggle-theme': S.settings.theme = S.settings.theme === 'light' ? 'dark' : 'light'; save(); applyTheme(); renderView(); break;
      case 'export-data': exportData(); break;
      case 'import-data': var f = $('#importFile'); if (f) f.click(); break;
      case 'install-pwa':
        if (window.__deferredPrompt) {
          window.__deferredPrompt.prompt();
          window.__deferredPrompt.userChoice.then(function () { window.__deferredPrompt = null; });
        } else {
          toast('من قائمة المتصفح: «إضافة إلى الشاشة الرئيسية»');
        }
        break;
      case 'seed-demo':
        confirmModal('تحميل بيانات تجريبية؟', 'ده هيستبدل البيانات الحالية. نزّل نسخة احتياطية الأول لو محتاج.', 'حمّل التجريبي', function () {
          seedDemo(); renderView(); toast('تم تحميل البيانات التجريبية');
        });
        break;
      case 'reset-data':
        confirmModal('مسح كل البيانات؟', 'كل العملاء والفواتير والمتابعات هتتمسح نهائيًا.', 'امسح كل حاجة', function () {
          S = blankState(); S.settings.started = true; save();
          location.hash = '#/'; renderView(); toast('تم مسح البيانات');
        });
        break;
      case 'start-demo': closeModal(); seedDemo(); renderView(); toast('جاهز — دي بيانات تجريبية'); break;
      case 'start-empty':
        closeModal(); S.settings.started = true; save(); renderView();
        clientModal(null);
        break;
    }
  });

  /* ---------- البحث الحي ---------- */
  document.addEventListener('input', function (ev) {
    var t = ev.target;
    if (t.dataset && t.dataset.search === 'client') {
      UI.clientQ = t.value;
      var list = filteredClients();
      var view = $('#view');
      var rowsHost = view.querySelector('.rows');
      // إعادة رسم القائمة فقط للحفاظ على تركيز الحقل
      var host = view.querySelector('[data-list-host]') || null;
      renderClientRowsOnly();
    } else if (t.dataset && t.dataset.search === 'invoice') {
      UI.invQ = t.value;
      renderInvoiceRowsOnly();
    } else if (t.id === 'invDiscount' || t.id === 'invTax' || t.classList.contains('l-qty') || t.classList.contains('l-price')) {
      recalcInvoice();
    } else if (t.id === 'waTemplate') {
      var tp = S.templates.filter(function (x) { return x.id === t.value; })[0];
      if (tp) {
        var sel = $('#waClient');
        var cl = sel ? clientById(sel.value) : null;
        $('#waBody').value = fillTemplate(tp.body, { name: cl ? cl.name : '', day: dayName(todayISO()), time: '', days: 3 });
      }
    } else if (t.id === 'waClient') {
      var sel2 = $('#waClient');
      var cl2 = sel2 ? clientById(sel2.value) : null;
      var tsel = $('#waTemplate');
      if (tsel && tsel.value) {
        var tp2 = S.templates.filter(function (x) { return x.id === tsel.value; })[0];
        if (tp2) $('#waBody').value = fillTemplate(tp2.body, { name: cl2 ? cl2.name : '', day: dayName(todayISO()), time: '', days: 3 });
      }
    }
  });

  function renderClientRowsOnly() {
    var view = $('#view');
    if (!view) return;
    var list = filteredClients();
    var host = view.querySelector('.rows');
    if (!host) { renderView(); return; }
    if (!list.length) { renderView(); return; }
    host.innerHTML = list.map(function (c) {
      var st = clientStats(c.id);
      var side = st.totalDue > 0 ? '<b style="color:var(--amber)">' + money(st.totalDue) + '</b><span>مستحق</span>'
        : (st.totalPaid > 0 ? '<b>' + money(st.totalPaid) + '</b><span>إجمالي مدفوع</span>' : '<span>لسه مفيش فواتير</span>');
      return '<div class="row" data-act="open-client" data-id="' + c.id + '">' +
        avatarHTML(c.name) +
        '<div class="row-main"><b>' + esc(c.name) + '</b><span>' + esc(c.company || c.phone || 'بدون شركة') + '</span></div>' +
        '<div class="row-side">' + side + '</div>' +
        '<span class="chip ' + (STAGE_CLASS[c.stage] || '') + '" style="margin-inline-start:6px">' + (STAGE_LABEL[c.stage] || '') + '</span>' +
      '</div>';
    }).join('');
  }

  function renderInvoiceRowsOnly() {
    var view = $('#view');
    if (!view) return;
    var list = filteredInvoices();
    var host = view.querySelector('.rows');
    if (!host || !list.length) { renderView(); return; }
    host.innerHTML = list.map(function (i) {
      var cl = clientById(i.clientId);
      var t = invoiceTotals(i);
      return '<div class="row" data-act="open-invoice" data-id="' + i.id + '">' +
        '<div class="avatar" style="background:' + (i.type === 'quote' ? 'rgba(176,139,255,.16);color:var(--violet)' : 'rgba(110,155,255,.14);color:var(--blue)') + '">' + ICON.file + '</div>' +
        '<div class="row-main"><b>' + esc(i.number) + '</b><span>' + esc(cl ? cl.name : 'عميل محذوف') + ' · ' + fmtDateShort(i.date) + '</span></div>' +
        '<div class="row-side"><b class="num">' + money(t.total) + '</b><span style="margin-top:2px">' + statusChip(i) + '</span></div>' +
      '</div>';
    }).join('');
  }

  /* ---------- حفظ النماذج ---------- */
  document.addEventListener('submit', function (ev) {
    var form = ev.target;
    ev.preventDefault();

    if (form.id === 'clientForm') {
      var name = $('#cName').value.trim();
      if (!name) { toast('اكتب اسم العميل', 'err'); return; }
      var existing = clientById(form.dataset.id);
      var data = {
        name: name,
        phone: $('#cPhone').value.trim(),
        company: $('#cCompany').value.trim(),
        email: $('#cEmail').value.trim(),
        stage: $('#cStage').value,
        notes: $('#cNotes').value.trim()
      };
      if (existing) {
        Object.assign(existing, data);
        log('تعديل عميل: ' + name, 'edit');
      } else {
        S.clients.unshift(Object.assign({ id: uid('c'), createdAt: todayISO(), tags: [] }, data));
        log('إضافة عميل: ' + name, 'new');
      }
      save(); closeModal(); renderView(); toast(existing ? 'تم تعديل العميل' : 'تم إضافة العميل');
      return;
    }

    if (form.id === 'taskForm') {
      var title = $('#tTitle').value.trim();
      if (!title) { toast('اكتب المطلوب', 'err'); return; }
      var ex = S.tasks.filter(function (x) { return x.id === form.dataset.id; })[0];
      var td = {
        title: title, clientId: $('#tClient').value, date: $('#tDate').value || todayISO(),
        time: $('#tTime').value, kind: $('#tKind').value, note: $('#tNote').value.trim()
      };
      if (ex) { Object.assign(ex, td); }
      else { S.tasks.push(Object.assign({ id: uid('t'), done: false }, td)); }
      log((ex ? 'تعديل متابعة: ' : 'متابعة جديدة: ') + title, 'task');
      save(); closeModal(); renderView(); toast('تم الحفظ');
      return;
    }

    if (form.id === 'templateForm') {
      var tn = $('#tpName').value.trim();
      var tb = $('#tpBody').value.trim();
      if (!tn || !tb) { toast('اكمل البيانات', 'err'); return; }
      var exT = S.templates.filter(function (x) { return x.id === form.dataset.id; })[0];
      if (exT) { exT.name = tn; exT.body = tb; }
      else S.templates.push({ id: uid('tp'), name: tn, body: tb });
      save(); closeModal(); renderView(); toast('تم حفظ القالب');
      return;
    }

    if (form.id === 'invoiceForm') {
      var clientId = $('#invClient').value;
      if (!clientId) { toast('اختار عميل', 'err'); return; }
      var items = $$('#invLines .inv-line').map(function (ln) {
        return {
          desc: $('.l-desc', ln).value.trim(),
          qty: parseFloat($('.l-qty', ln).value) || 0,
          price: parseFloat($('.l-price', ln).value) || 0
        };
      }).filter(function (it) { return it.desc || it.price; });
      if (!items.length) { toast('ضيف بند واحد على الأقل', 'err'); return; }

      var payload = {
        clientId: clientId,
        type: $('#invType').value,
        date: $('#invDate').value || todayISO(),
        dueDate: $('#invDue').value || isoOf(addDays(new Date(), 14)),
        items: items,
        discount: parseFloat($('#invDiscount').value) || 0,
        taxRate: parseFloat($('#invTax').value) || 0,
        note: $('#invNote').value.trim()
      };

      var editing = invoiceById(form.dataset.id);
      if (editing) {
        Object.assign(editing, payload);
        log('تعديل ' + editing.number, 'edit');
        save();
        location.hash = '#/invoices/' + editing.id;
        toast('تم حفظ التعديلات');
      } else {
        var inv = Object.assign({
          id: uid('inv'), number: nextInvoiceNumber(), status: 'draft', paidAt: null
        }, payload);
        S.invoices.unshift(inv);
        log('إنشاء ' + (inv.type === 'quote' ? 'عرض سعر ' : 'فاتورة ') + inv.number, 'new');
        save();
        location.hash = '#/invoices/' + inv.id;
        toast('تم الحفظ');
      }
      return;
    }

    if (form.id === 'settingsForm') {
      S.settings.business = $('#setBusiness').value.trim() || 'نشاطي';
      S.settings.owner = $('#setOwner').value.trim();
      S.settings.phone = $('#setPhone').value.trim();
      S.settings.email = $('#setEmail').value.trim();
      S.settings.currency = $('#setCurrency').value.trim() || 'ج.م';
      S.settings.address = $('#setAddress').value.trim();
      S.settings.invoicePrefix = ($('#setPrefix').value.trim() || 'RZ').toUpperCase();
      S.settings.taxRate = parseFloat($('#setTax').value) || 0;
      save(); renderView(); toast('تم حفظ الإعدادات');
      return;
    }
  });

  document.addEventListener('change', function (ev) {
    if (ev.target.id === 'importFile' && ev.target.files && ev.target.files[0]) {
      importData(ev.target.files[0]);
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') closeModal();
  });

  /* ==========================================================
     17) التشغيل
     ========================================================== */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
    try {
      navigator.serviceWorker.register('sw.js').catch(function () { });
    } catch (e) { }
  }

  function init() {
    var hadData = load();
    applyTheme();
    mountShell();
    renderView();

    window.addEventListener('hashchange', function () {
      UI.globalQ = '';
      var gs = document.getElementById('globalSearch');
      if (gs) gs.value = '';
      renderView();
    });

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      window.__deferredPrompt = e;
    });

    if (!hadData || (!S.settings.started && !S.clients.length)) {
      welcomeModal();
    }

    registerSW();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
