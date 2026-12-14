/* =========================================================================
 * store.js — 外贸CRM 数据层
 * 纯 localStorage 持久化，无后端、无外部依赖，file:// 直接可用。
 * 字段模型来自「muse 同步到 CRM 提示词」，去重规则来自其四关去重约定。
 * ========================================================================= */
(function (global) {
  'use strict';

  var KEY = 'trade_crm_v1';

  /* ---- 默认设置 ---- */
  var defaultSettings = {
    company: 'ABC Lighting',
    owner: 'Bruce Ai',
    email: '',
    whatsapp: '',
    site: '',
    lastBackup: ''
  };

  /* ---- 示例线索（泰国批 2 条 + 其他演示数据，均来自 prompts 中的实例） ---- */
  var seedLeads = [
    {
      id: 'lead_1001',
      company: 'Thai Wah Public Company Limited',
      country: 'Thailand',
      website: 'www.thaiwah.com',
      contact: 'Ho Ren Hua',
      title: 'CEO',
      email: 'vendor@thaiwah.com',
      phone: '',
      altEmails: 'product.enquiry@thaiwah.com; ir@thaiwah.com',
      emailSource: '官网标注的采购对口邮箱',
      need: '淀粉干燥出口在线测水分控结块',
      strategy: 'vendor@ 为官网标注采购邮箱，本批最优先；先发英文开发信再 WhatsApp 跟进',
      source: 'muse',
      status: 'new',
      priority: 'high',
      tags: ['食品', '重点'],
      notes: '官网已核实为 starch 行业龙头。',
      followUps: [],
      createdAt: '2026-12-08T10:00:00',
      updatedAt: '2026-12-08T10:00:00'
    },
    {
      id: 'lead_1002',
      company: 'Mitr Phol Group',
      country: 'Thailand',
      website: 'www.mitrphol.com',
      contact: 'Krisda Monthienvichienchai',
      title: 'CEO',
      email: '',
      phone: '+66 2 794 1000',
      altEmails: '',
      emailSource: '无公开业务邮箱（DPO 为隐私合规邮箱，禁止开发）',
      need: '制糖/生物质，需干燥与料位测量方案',
      strategy: '走总机转接采购/工程部；不要发邮件到 DPO@',
      source: 'muse',
      status: 'new',
      priority: 'medium',
      tags: ['食品', '需转接'],
      notes: '邮箱留空是正确状态，不要编造。',
      followUps: [],
      createdAt: '2026-12-08T10:05:00',
      updatedAt: '2026-12-08T10:05:00'
    },
    {
      id: 'lead_1003',
      company: 'Siam Cement Group',
      country: 'Thailand',
      website: 'www.scg.com',
      contact: 'Prawat Daorattanachai',
      title: 'Purchasing Manager',
      email: 'procurement@scg.com',
      phone: '+66 2 586 4444',
      altEmails: '',
      emailSource: '官网 Contact 页面',
      need: '厂区户外照明节能改造（工矿灯/泛光灯）',
      strategy: '主推 LED UFO 工矿灯与 960W 球场泛光灯，附节能效益表',
      source: 'muse',
      status: 'contacted',
      priority: 'high',
      tags: ['照明', '已发开发信'],
      notes: '2026-12-10 已发首封开发信，待回复。',
      followUps: [
        { date: '2026-12-10T09:30:00', type: '开发信', note: '发送首封英文开发信，附 LED 工矿灯目录' }
      ],
      createdAt: '2026-12-05T08:00:00',
      updatedAt: '2026-12-10T09:30:00'
    },
    {
      id: 'lead_1004',
      company: 'PTT Public Company Limited',
      country: 'Thailand',
      website: 'www.pttplc.com',
      contact: '',
      title: '',
      email: '',
      phone: '+66 2 239 8000',
      altEmails: '',
      emailSource: '总机（无公开业务邮箱）',
      need: '炼化厂区防爆/防水照明',
      strategy: '电话转接工程采购部，跟进防水泛光灯与 T8 雷达感应灯管',
      source: 'lup',
      status: 'new',
      priority: 'low',
      tags: ['照明', '需转接'],
      notes: '',
      followUps: [],
      createdAt: '2026-12-06T08:00:00',
      updatedAt: '2026-12-06T08:00:00'
    },
    {
      id: 'lead_1005',
      company: 'Central Group (Central Pattana)',
      country: 'Thailand',
      website: 'www.centralpattana.co.th',
      contact: 'Nadhavudhi Tantivej',
      title: 'VP Marketing',
      email: 'n.tantivej@centralpattana.co.th',
      phone: '',
      altEmails: '',
      emailSource: '年报披露',
      need: '商场室内面板灯/筒灯替换',
      strategy: '面板灯 + DALI 调光筒灯方案，突出节能回收期',
      source: 'goodjob',
      status: 'replied',
      priority: 'high',
      tags: ['照明', '有回复'],
      notes: '客户回复询问 10W DALI 调光筒灯 MOQ 与交期。',
      followUps: [
        { date: '2026-12-09T14:00:00', type: '开发信', note: '发送 DALI 调光筒灯方案' },
        { date: '2026-12-11T16:20:00', type: '回复', note: '客户询价 MOQ / 交期，待报价' }
      ],
      createdAt: '2026-12-04T08:00:00',
      updatedAt: '2026-12-11T16:20:00'
    },
    {
      id: 'lead_1006',
      company: 'Charoen Pokphand Foods PCL',
      country: 'Thailand',
      website: 'www.cpfworldwide.com',
      contact: '',
      title: '',
      email: '',
      phone: '+66 2 766 8000',
      altEmails: '',
      emailSource: '总机',
      need: '食品加工厂防潮照明',
      strategy: '7W 防水明装筒灯 + 雷达感应方案',
      source: 'muse',
      status: 'quoting',
      priority: 'medium',
      tags: ['食品', '报价中'],
      notes: '已发报价单，等待确认。',
      followUps: [
        { date: '2026-12-12T11:00:00', type: '报价', note: '发送 7W 防水筒灯 PI' }
      ],
      createdAt: '2026-12-02T08:00:00',
      updatedAt: '2026-12-12T11:00:00'
    }
  ];

  /* ---- 工具 ---- */
  function uid(prefix) {
    return (prefix || 'lead') + '_' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
  }

  function nowISO() {
    var d = new Date();
    var off = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - off).toISOString().slice(0, 19);
  }

  /* 归一化域名：去协议 / www / 路径 / 端口 */
  function normalizeDomain(url) {
    if (!url) return '';
    var s = String(url).trim().toLowerCase();
    s = s.replace(/^https?:\/\//, '').replace(/^www\./, '');
    s = s.split('/')[0].split('?')[0].split(':')[0];
    return s.replace(/\s+/g, '');
  }

  var SUFFIXES = /(limited|ltd|company|co|corporation|corp|incorporated|inc|public|pcl|gmbh|llc|plc|group|sa|s\.a\.|bv|nv|limited liability)\.?/g;

  /* 归一化公司名：小写、去法务后缀、去标点、去空格 */
  function normalizeCompany(name) {
    if (!name) return '';
    var s = String(name).toLowerCase().trim();
    s = s.replace(SUFFIXES, '');
    s = s.replace(/[^a-z0-9\u4e00-\u9fa5]/g, '');
    return s;
  }

  function normalizeEmail(email) {
    return email ? String(email).trim().toLowerCase() : '';
  }

  function normalizePerson(person) {
    if (!person) return '';
    return String(person).trim().toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, '');
  }

  /*
   * 四关去重：① 官网域名 → ② 公司名归一化 → ③ 邮箱 → ④ 决策人+国家
   * 返回 { duplicate:boolean, level:number, reason:string, match:lead|null }
   */
  function checkDuplicate(candidate, leads, excludeId) {
    var d = normalizeDomain(candidate.website);
    var c = normalizeCompany(candidate.company);
    var e = normalizeEmail(candidate.email);
    var p = normalizePerson(candidate.contact);
    var country = (candidate.country || '').trim().toLowerCase();
    var all = (candidate.altEmails || '').split(/[;,，]/).map(normalizeEmail).filter(Boolean);
    var emails = [e].concat(all).filter(Boolean);

    var list = (leads || []).filter(function (l) { return l.id !== excludeId; });

    // 关 1：官网域名
    if (d) {
      var m1 = list.find(function (l) { return normalizeDomain(l.website) === d; });
      if (m1) return { duplicate: true, level: 1, reason: '官网域名一致：' + d, match: m1 };
    }
    // 关 2：公司名归一化
    if (c) {
      var m2 = list.find(function (l) { return normalizeCompany(l.company) === c; });
      if (m2) return { duplicate: true, level: 2, reason: '公司名归一化后一致', match: m2 };
    }
    // 关 3：邮箱（主邮箱 + 备用邮箱）
    if (emails.length) {
      var m3 = list.find(function (l) {
        var others = (l.altEmails || '').split(/[;,，]/).map(normalizeEmail);
        return emails.some(function (x) { return x === normalizeEmail(l.email) || others.indexOf(x) !== -1; });
      });
      if (m3) return { duplicate: true, level: 3, reason: '邮箱一致', match: m3 };
    }
    // 关 4：决策人 + 国家
    if (p && country) {
      var m4 = list.find(function (l) {
        return normalizePerson(l.contact) === p && (l.country || '').trim().toLowerCase() === country;
      });
      if (m4) return { duplicate: true, level: 4, reason: '决策人姓名 + 国家一致', match: m4 };
    }
    return { duplicate: false, level: 0, reason: '', match: null };
  }

  /* ---- 状态字典 ---- */
  var STATUS = {
    new: { label: '新线索', color: '#3b82f6' },
    contacted: { label: '已联系', color: '#8b5cf6' },
    replied: { label: '有回复', color: '#0ea5e9' },
    quoting: { label: '报价中', color: '#f59e0b' },
    won: { label: '成交', color: '#10b981' },
    lost: { label: '丢单', color: '#94a3b8' }
  };
  var SOURCE = { muse: 'muse获客', goodjob: 'GoodJob', lup: 'Lup抓取', manual: '手工录入', import: '批量导入' };
  var PRIORITY = { high: '高', medium: '中', low: '低' };

  /* ---- 读写 ---- */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && Array.isArray(data.leads)) {
          data.settings = Object.assign({}, defaultSettings, data.settings || {});
          data.followUps = Array.isArray(data.followUps) ? data.followUps : [];
          return data;
        }
      }
    } catch (e) { console.warn('读取本地数据失败', e); }
    return { leads: seedLeads.slice(), settings: Object.assign({}, defaultSettings), followUps: [] };
  }

  var state = load();

  function save() {
    state.settings.lastBackup = nowISO();
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      console.error('保存失败', e);
      return false;
    }
  }

  /* ---- CRUD ---- */
  function listLeads(filters) {
    var arr = state.leads.slice();
    if (filters) {
      if (filters.status && filters.status !== 'all') arr = arr.filter(function (l) { return l.status === filters.status; });
      if (filters.country && filters.country !== 'all') arr = arr.filter(function (l) { return l.country === filters.country; });
      if (filters.source && filters.source !== 'all') arr = arr.filter(function (l) { return l.source === filters.source; });
      if (filters.q) {
        var q = filters.q.toLowerCase();
        arr = arr.filter(function (l) {
          return [l.company, l.contact, l.email, l.country, l.phone, l.need, l.website]
            .join(' ').toLowerCase().indexOf(q) !== -1;
        });
      }
    }
    return arr.sort(function (a, b) { return (b.updatedAt || '').localeCompare(a.updatedAt || ''); });
  }

  function getLead(id) {
    return state.leads.find(function (l) { return l.id === id; }) || null;
  }

  function upsertLead(data, opts) {
    opts = opts || {};
    var lead = data.id ? getLead(data.id) : null;
    if (lead) {
      Object.assign(lead, data, { updatedAt: nowISO() });
    } else {
      lead = Object.assign({
        id: uid('lead'),
        status: 'new',
        source: 'manual',
        priority: 'medium',
        tags: [],
        followUps: [],
        createdAt: nowISO(),
        updatedAt: nowISO()
      }, data);
      state.leads.unshift(lead);
    }
    if (!opts.noSave) save();
    return lead;
  }

  function deleteLead(id) {
    var idx = state.leads.findIndex(function (l) { return l.id === id; });
    if (idx !== -1) { state.leads.splice(idx, 1); save(); return true; }
    return false;
  }

  function addFollowUp(id, type, note) {
    var lead = getLead(id);
    if (!lead) return null;
    var item = { date: nowISO(), type: type || '跟进', note: note || '' };
    lead.followUps = lead.followUps || [];
    lead.followUps.push(item);
    lead.updatedAt = nowISO();
    if (type === '开发信' && lead.status === 'new') lead.status = 'contacted';
    if (type === '回复' && lead.status !== 'replied') lead.status = 'replied';
    save();
    return item;
  }

  function setStatus(id, status) {
    var lead = getLead(id);
    if (!lead || !STATUS[status]) return null;
    lead.status = status;
    lead.updatedAt = nowISO();
    save();
    return lead;
  }

  function resetData() {
    state = { leads: seedLeads.slice(), settings: Object.assign({}, defaultSettings), followUps: [] };
    save();
    return state;
  }

  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }

  function importJSON(text, mode) {
    var data = JSON.parse(text);
    if (!data || !Array.isArray(data.leads)) throw new Error('文件格式不正确：缺少 leads 数组');
    if (mode === 'replace') {
      state.leads = data.leads;
    } else {
      var incoming = data.leads.map(function (l) {
        var copy = Object.assign({}, l);
        if (!copy.id || getLead(copy.id)) copy.id = uid('lead');
        return copy;
      });
      state.leads = incoming.concat(state.leads);
    }
    if (data.settings) state.settings = Object.assign({}, state.settings, data.settings);
    save();
    return state.leads.length;
  }

  function toCSV() {
    var cols = ['id', 'company', 'country', 'website', 'contact', 'title', 'email', 'phone',
      'altEmails', 'emailSource', 'need', 'strategy', 'source', 'status', 'priority', 'tags', 'notes'];
    function esc(v) {
      var s = Array.isArray(v) ? v.join('; ') : (v == null ? '' : String(v));
      return '"' + s.replace(/"/g, '""') + '"';
    }
    var lines = [cols.join(',')];
    state.leads.forEach(function (l) {
      lines.push(cols.map(function (c) { return esc(l[c]); }).join(','));
    });
    return '\ufeff' + lines.join('\r\n');
  }

  function parseCSV(text) {
    text = text.replace(/^\ufeff/, '');
    var rows = [], row = [], cur = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQ) {
        if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') inQ = false;
        else cur += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ',') { row.push(cur); cur = ''; }
        else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
        else if (ch !== '\r') cur += ch;
      }
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return h.trim(); });
    return rows.slice(1).filter(function (r) { return r.some(function (c) { return c && c.trim(); }); })
      .map(function (r) {
        var obj = {};
        head.forEach(function (h, i) { obj[h] = (r[i] || '').trim(); });
        obj.tags = obj.tags ? obj.tags.split(/[;，,]/).map(function (t) { return t.trim(); }).filter(Boolean) : [];
        return obj;
      });
  }

  /* 统计 */
  function stats() {
    var leads = state.leads;
    var byStatus = {};
    var byCountry = {};
    var bySource = {};
    Object.keys(STATUS).forEach(function (k) { byStatus[k] = 0; });
    leads.forEach(function (l) {
      byStatus[l.status] = (byStatus[l.status] || 0) + 1;
      var c = l.country || '未知';
      byCountry[c] = (byCountry[c] || 0) + 1;
      var s = l.source || 'manual';
      bySource[s] = (bySource[s] || 0) + 1;
    });
    var withEmail = leads.filter(function (l) { return !!l.email; }).length;
    var followed = leads.filter(function (l) { return (l.followUps || []).length > 0; }).length;
    return {
      total: leads.length,
      byStatus: byStatus,
      byCountry: Object.keys(byCountry).map(function (k) { return { name: k, value: byCountry[k] }; }).sort(function (a, b) { return b.value - a.value; }),
      bySource: Object.keys(bySource).map(function (k) { return { name: SOURCE[k] || k, value: bySource[k] }; }).sort(function (a, b) { return b.value - a.value; }),
      emailRate: leads.length ? Math.round(withEmail / leads.length * 100) : 0,
      followRate: leads.length ? Math.round(followed / leads.length * 100) : 0
    };
  }

  global.CRMStore = {
    STATUS: STATUS, SOURCE: SOURCE, PRIORITY: PRIORITY,
    normalizeDomain: normalizeDomain, normalizeCompany: normalizeCompany, normalizeEmail: normalizeEmail,
    checkDuplicate: checkDuplicate,
    get state() { return state; },
    listLeads: listLeads, getLead: getLead, upsertLead: upsertLead, deleteLead: deleteLead,
    addFollowUp: addFollowUp, setStatus: setStatus, resetData: resetData,
    save: save, exportJSON: exportJSON, importJSON: importJSON, toCSV: toCSV, parseCSV: parseCSV,
    stats: stats, nowISO: nowISO, uid: uid
  };
})(window);
