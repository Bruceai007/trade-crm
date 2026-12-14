/* =========================================================================
 * app.js — 外贸CRM 交互层
 * ========================================================================= */
(function () {
  'use strict';

  var S = window.CRMStore;
  var C = window.CRMContent;
  var currentView = 'dashboard';
  var leadFilters = { q: '', status: 'all', country: 'all', source: 'all' };
  var parsedBatch = [];
  var selectedLeadForTpl = '';
  var tplPreview = null;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(s) {
    if (s == null) return '';
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function statusChip(status) {
    var st = S.STATUS[status] || S.STATUS.new;
    return '<span class="chip" style="--chip:' + st.color + '">' + st.label + '</span>';
  }
  function toast(msg, type) {
    var t = document.createElement('div');
    t.className = 'toast ' + (type || 'ok');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 10);
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 300); }, 2600);
  }

  /* ================= 导航 ================= */
  var navs = [
    { id: 'dashboard', icon: '▦', label: '数据看板' },
    { id: 'leads', icon: '▤', label: '线索管理' },
    { id: 'dedup', icon: '◎', label: '去重导入' },
    { id: 'templates', icon: '✉', label: '开发信' },
    { id: 'translate', icon: '文', label: '多语翻译' },
    { id: 'settings', icon: '⚙', label: '设置' }
  ];

  function renderNav() {
    $('#nav').innerHTML = navs.map(function (n) {
      return '<button class="nav-item' + (currentView === n.id ? ' active' : '') + '" data-view="' + n.id + '">' +
        '<span class="nav-icon">' + n.icon + '</span>' + n.label + '</button>';
    }).join('');
    $$('#nav .nav-item').forEach(function (b) {
      b.addEventListener('click', function () { switchView(b.dataset.view); });
    });
  }

  function switchView(view) {
    currentView = view;
    renderNav();
    var titles = { dashboard: '数据看板', leads: '线索管理', dedup: '去重导入', templates: '开发信', translate: '多语翻译', settings: '设置' };
    $('#pageTitle').textContent = titles[view];
    $('#view').innerHTML = '';
    ({ dashboard: viewDashboard, leads: viewLeads, dedup: viewDedup,
       templates: viewTemplates, translate: viewTranslate, settings: viewSettings })[view]();
  }

  /* ================= 数据看板 ================= */
  function viewDashboard() {
    var s = S.stats();
    var maxCountry = s.byCountry[0] ? s.byCountry[0].value : 1;
    var funnelKeys = ['new', 'contacted', 'replied', 'quoting', 'won'];
    var maxFunnel = Math.max.apply(null, funnelKeys.map(function (k) { return s.byStatus[k] || 0; }).concat([1]));
    var recent = S.listLeads().slice(0, 6);

    $('#view').innerHTML =
      '<div class="kpis">' +
        kpi('总线索', s.total, '条', '#2563eb') +
        kpi('已联系', (s.byStatus.contacted || 0) + (s.byStatus.replied || 0) + (s.byStatus.quoting || 0) + (s.byStatus.won || 0), '条', '#8b5cf6') +
        kpi('有回复', s.byStatus.replied || 0, '条', '#0ea5e9') +
        kpi('成交', s.byStatus.won || 0, '条', '#10b981') +
        kpi('带邮箱率', s.emailRate + '%', '', '#f59e0b') +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="card"><h3>销售漏斗</h3>' +
          funnelKeys.map(function (k) {
            var st = S.STATUS[k];
            var v = s.byStatus[k] || 0;
            return '<div class="bar-row"><span class="bar-label">' + st.label + '</span>' +
              '<div class="bar-track"><div class="bar-fill" style="width:' + (v / maxFunnel * 100) + '%;background:' + st.color + '"></div></div>' +
              '<span class="bar-val">' + v + '</span></div>';
          }).join('') +
        '</div>' +
        '<div class="card"><h3>国家分布</h3>' +
          (s.byCountry.length ? s.byCountry.slice(0, 6).map(function (c) {
            return '<div class="bar-row"><span class="bar-label">' + esc(c.name) + '</span>' +
              '<div class="bar-track"><div class="bar-fill" style="width:' + (c.value / maxCountry * 100) + '%;background:#0ea5e9"></div></div>' +
              '<span class="bar-val">' + c.value + '</span></div>';
          }).join('') : '<p class="muted">暂无数据</p>') +
        '</div>' +
      '</div>' +
      '<div class="card"><div class="card-head"><h3>最近更新的线索</h3><button class="btn ghost sm" id="toLeads">查看全部 →</button></div>' +
        '<table class="table"><thead><tr><th>公司</th><th>国家</th><th>联系人</th><th>状态</th><th>来源</th><th>更新时间</th></tr></thead><tbody>' +
        recent.map(function (l) {
          return '<tr><td><b>' + esc(l.company) + '</b></td><td>' + esc(l.country) + '</td><td>' + esc(l.contact || '—') + '</td>' +
            '<td>' + statusChip(l.status) + '</td><td>' + esc(S.SOURCE[l.source] || l.source) + '</td><td class="muted">' + esc((l.updatedAt || '').slice(0, 10)) + '</td></tr>';
        }).join('') +
        '</tbody></table>' +
      '</div>';

    $('#toLeads').addEventListener('click', function () { switchView('leads'); });
  }

  function kpi(label, val, unit, color) {
    return '<div class="kpi"><div class="kpi-label">' + label + '</div><div class="kpi-val" style="color:' + color + '">' + val + '<small>' + unit + '</small></div></div>';
  }

  /* ================= 线索管理 ================= */
  function viewLeads() {
    $('#view').innerHTML =
      '<div class="toolbar">' +
        '<input id="leadSearch" class="input" placeholder="搜索公司 / 联系人 / 邮箱 / 需求点…" value="' + esc(leadFilters.q) + '">' +
        '<select id="filterStatus" class="input sm"><option value="all">全部状态</option>' +
          Object.keys(S.STATUS).map(function (k) { return '<option value="' + k + '"' + (leadFilters.status === k ? ' selected' : '') + '>' + S.STATUS[k].label + '</option>'; }).join('') +
        '</select>' +
        '<select id="filterCountry" class="input sm"><option value="all">全部国家</option>' +
          uniqueCountries().map(function (c) { return '<option value="' + esc(c) + '"' + (leadFilters.country === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') +
        '</select>' +
        '<select id="filterSource" class="input sm"><option value="all">全部来源</option>' +
          Object.keys(S.SOURCE).map(function (k) { return '<option value="' + k + '"' + (leadFilters.source === k ? ' selected' : '') + '>' + S.SOURCE[k] + '</option>'; }).join('') +
        '</select>' +
        '<button class="btn primary" id="addLead">+ 新增线索</button>' +
      '</div>' +
      '<div class="card"><div id="leadTable"></div></div>';

    $('#leadSearch').addEventListener('input', function (e) { leadFilters.q = e.target.value; renderLeadTable(); });
    $('#filterStatus').addEventListener('change', function (e) { leadFilters.status = e.target.value; renderLeadTable(); });
    $('#filterCountry').addEventListener('change', function (e) { leadFilters.country = e.target.value; renderLeadTable(); });
    $('#filterSource').addEventListener('change', function (e) { leadFilters.source = e.target.value; renderLeadTable(); });
    $('#addLead').addEventListener('click', function () { openLeadModal(); });
    renderLeadTable();
  }

  function uniqueCountries() {
    var set = {};
    S.state.leads.forEach(function (l) { if (l.country) set[l.country] = 1; });
    return Object.keys(set).sort();
  }

  function renderLeadTable() {
    var leads = S.listLeads(leadFilters);
    $('#leadTable').innerHTML =
      '<table class="table"><thead><tr><th>公司</th><th>国家</th><th>联系人 / 邮箱</th><th>状态</th><th>优先级</th><th>需求点</th><th>操作</th></tr></thead><tbody>' +
      (leads.length ? leads.map(function (l) {
        return '<tr data-id="' + l.id + '">' +
          '<td><b>' + esc(l.company) + '</b><div class="sub">' + esc(l.website) + ' · ' + esc(S.SOURCE[l.source] || l.source) + '</div></td>' +
          '<td>' + esc(l.country || '—') + '</td>' +
          '<td>' + esc(l.contact || '—') + '<div class="sub">' + esc(l.email || (l.phone || '无邮箱')) + '</div></td>' +
          '<td>' + statusChip(l.status) + '</td>' +
          '<td><span class="prio ' + l.priority + '">' + (S.PRIORITY[l.priority] || '中') + '</span></td>' +
          '<td class="clip">' + esc(l.need || '—') + '</td>' +
          '<td class="actions"><button class="link" data-act="detail">详情</button><button class="link" data-act="edit">编辑</button><button class="link danger" data-act="del">删</button></td>' +
          '</tr>';
      }).join('') : '<tr><td colspan="7" class="empty">没有匹配的线索，试试调整筛选或新增一条。</td></tr>') +
      '</tbody></table><div class="count">共 ' + leads.length + ' 条</div>';

    $$('#leadTable tr[data-id]').forEach(function (tr) {
      var id = tr.dataset.id;
      $$('[data-act]', tr).forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.dataset.act === 'detail') openDetail(id);
          if (b.dataset.act === 'edit') openLeadModal(id);
          if (b.dataset.act === 'del') {
            if (confirm('确认删除这条线索？')) { S.deleteLead(id); toast('已删除'); renderLeadTable(); }
          }
        });
      });
    });
  }

  /* ---- 线索详情抽屉 ---- */
  function openDetail(id) {
    var l = S.getLead(id);
    if (!l) return;
    var fields = [
      ['公司', l.company], ['国家', l.country], ['官网/来源链接', l.website],
      ['联系人', l.contact], ['职务', l.title], ['主邮箱', l.email], ['电话', l.phone],
      ['备用邮箱', l.altEmails], ['邮箱来源', l.emailSource], ['工艺需求点', l.need],
      ['建议打法', l.strategy], ['来源标记', S.SOURCE[l.source] || l.source], ['状态', S.STATUS[l.status].label],
      ['优先级', S.PRIORITY[l.priority]], ['标签', (l.tags || []).join('、')], ['备注', l.notes]
    ];
    var timeline = (l.followUps || []).slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    $('#drawerBody').innerHTML =
      '<div class="drawer-head"><h2>' + esc(l.company) + '</h2>' + statusChip(l.status) + '</div>' +
      '<div class="kv">' + fields.map(function (f) {
        return '<div class="kv-row"><span>' + esc(f[0]) + '</span><span>' + esc(f[1] || '—') + '</span></div>';
      }).join('') + '</div>' +
      '<h3>跟进记录</h3>' +
      '<div class="timeline">' + (timeline.length ? timeline.map(function (t) {
        return '<div class="tl-item"><span class="tl-dot"></span><div class="tl-date">' + esc((t.date || '').replace('T', ' ')) + ' · ' + esc(t.type) + '</div><div class="tl-note">' + esc(t.note) + '</div></div>';
      }).join('') : '<p class="muted">暂无跟进记录</p>') + '</div>' +
      '<div class="drawer-actions">' +
        '<select id="fuType" class="input sm"><option>开发信</option><option>回复</option><option>电话</option><option>WhatsApp</option><option>报价</option><option>跟进</option></select>' +
        '<input id="fuNote" class="input" placeholder="记录跟进内容…">' +
        '<button class="btn primary sm" id="addFu">添加跟进</button>' +
        '<button class="btn sm" id="toTpl">写开发信</button>' +
        '<select id="setStatus" class="input sm"><option value="">改状态…</option>' +
          Object.keys(S.STATUS).map(function (k) { return '<option value="' + k + '">' + S.STATUS[k].label + '</option>'; }).join('') +
        '</select>' +
      '</div>';
    openDrawer();
    $('#addFu').addEventListener('click', function () {
      var note = $('#fuNote').value.trim();
      if (!note) return toast('请填写跟进内容', 'warn');
      S.addFollowUp(id, $('#fuType').value, note);
      toast('已记录');
      openDetail(id);
      if (currentView === 'leads') renderLeadTable();
    });
    $('#setStatus').addEventListener('change', function (e) {
      if (!e.target.value) return;
      S.setStatus(id, e.target.value);
      toast('状态已更新');
      openDetail(id);
      if (currentView === 'leads') renderLeadTable();
    });
    $('#toTpl').addEventListener('click', function () {
      selectedLeadForTpl = id;
      closeDrawer();
      switchView('templates');
    });
  }

  /* ---- 新增/编辑弹窗 ---- */
  function openLeadModal(id) {
    var l = id ? S.getLead(id) : {};
    var fields = [
      ['company', '公司名称 *'], ['country', '国家'], ['website', '官网/来源链接'],
      ['contact', '联系人'], ['title', '职务'], ['email', '主邮箱'], ['phone', '电话'],
      ['altEmails', '备用邮箱（分号分隔）'], ['emailSource', '邮箱来源'], ['need', '工艺/产品需求点'],
      ['strategy', '建议打法'], ['tags', '标签（分号分隔）'], ['notes', '备注']
    ];
    var form = fields.map(function (f) {
      var key = f[0], label = f[1];
      var val = key === 'tags' && Array.isArray(l.tags) ? l.tags.join('; ') : (l[key] || '');
      if (['need', 'strategy', 'notes'].indexOf(key) !== -1) {
        return '<label class="field full">' + label + '<textarea rows="2" data-k="' + key + '">' + esc(val) + '</textarea></label>';
      }
      return '<label class="field">' + label + '<input class="input" data-k="' + key + '" value="' + esc(val) + '"></label>';
    }).join('');

    var dupHtml = '<div id="dupWarn" class="dup-warn" style="display:none"></div>';
    $('#modalBody').innerHTML =
      '<h2>' + (id ? '编辑线索' : '新增线索') + '</h2>' +
      '<div class="form-grid">' + form +
        '<label class="field">状态<select class="input" data-k="status">' +
          Object.keys(S.STATUS).map(function (k) { return '<option value="' + k + '"' + (l.status === k ? ' selected' : '') + '>' + S.STATUS[k].label + '</option>'; }).join('') +
        '</select></label>' +
        '<label class="field">优先级<select class="input" data-k="priority">' +
          Object.keys(S.PRIORITY).map(function (k) { return '<option value="' + k + '"' + ((l.priority || 'medium') === k ? ' selected' : '') + '>' + S.PRIORITY[k] + '</option>'; }).join('') +
        '</select></label>' +
        '<label class="field">来源<select class="input" data-k="source">' +
          Object.keys(S.SOURCE).map(function (k) { return '<option value="' + k + '"' + ((l.source || 'manual') === k ? ' selected' : '') + '>' + S.SOURCE[k] + '</option>'; }).join('') +
        '</select></label>' +
      '</div>' + dupHtml +
      '<div class="modal-foot"><button class="btn ghost" id="checkDupBtn">检查重复</button><button class="btn ghost" id="cancelModal">取消</button><button class="btn primary" id="saveLead">保存</button></div>';

    openModal();
    $('#cancelModal').addEventListener('click', closeModal);
    $('#checkDupBtn').addEventListener('click', function () {
      var cand = collectLeadForm();
      var r = S.checkDuplicate(cand, S.state.leads, id);
      var el = $('#dupWarn');
      el.style.display = 'block';
      el.className = 'dup-warn ' + (r.duplicate ? 'bad' : 'good');
      el.textContent = r.duplicate ? ('⚠ 第 ' + r.level + ' 关命中重复：' + r.reason + '（' + (r.match.company || '') + '）') : '✓ 四关去重通过，未发现重复线索。';
    });
    $('#saveLead').addEventListener('click', function () {
      var cand = collectLeadForm();
      if (!cand.company.trim()) return toast('公司名称必填', 'warn');
      var r = S.checkDuplicate(cand, S.state.leads, id);
      if (r.duplicate && !id && !confirm('检测到重复（' + r.reason + '）。仍要新建吗？')) return;
      S.upsertLead(cand, id ? { } : {});
      closeModal();
      toast(id ? '已更新' : '已新增线索');
      renderLeadTable();
    });
  }

  function collectLeadForm() {
    var data = {};
    $$('#modalBody [data-k]').forEach(function (el) {
      var k = el.dataset.k;
      data[k] = el.value.trim();
    });
    data.tags = data.tags ? data.tags.split(/[;，,]/).map(function (t) { return t.trim(); }).filter(Boolean) : [];
    return data;
  }

  /* ================= 去重导入 ================= */
  function viewDedup() {
    $('#view').innerHTML =
      '<div class="card"><h3>批量粘贴名单 → 四关去重 → 导入</h3>' +
      '<p class="muted">按「公司｜官网｜联系人（职务）｜邮箱｜电话｜备注」格式每行一条。也可粘贴 CSV 内容。</p>' +
      '<textarea id="batchInput" class="input mono" rows="9" placeholder="1. 公司：Thai Wah Public Company Limited｜国家：Thailand｜官网 www.thaiwah.com｜联系人：Ho Ren Hua（CEO）｜邮箱：vendor@thaiwah.com｜电话：｜备注：淀粉干燥在线测水分控结块；product.enquiry@thaiwah.com；官网采购邮箱，本批最优先"></textarea>' +
      '<div class="toolbar"><label class="muted" style="display:flex;align-items:center;gap:6px">名单默认国家：<input id="defaultCountry" class="input sm" style="width:130px" placeholder="如 Thailand"></label><button class="btn primary" id="parseBatch">解析并去重</button><button class="btn ghost" id="clearBatch">清空</button><span class="muted" id="batchCount"></span></div>' +
      '</div>' +
      '<div class="card" id="batchResult" style="display:none"></div>' +
      '<div class="card"><h3>去重规则</h3><div class="rules">' +
        ['① 官网域名完全一致', '② 公司名归一化一致（去 Ltd/Co/Inc/Group 等后缀）', '③ 主邮箱或备用邮箱一致', '④ 决策人姓名 + 国家一致']
          .map(function (r) { return '<div class="rule">' + r + '</div>'; }).join('') +
      '</div><p class="muted">判重的只更新原线索，不新建；邮箱留空是正确状态，不要编造。</p></div>';

    $('#parseBatch').addEventListener('click', parseAndDedup);
    $('#clearBatch').addEventListener('click', function () { $('#batchInput').value = ''; $('#batchResult').style.display = 'none'; $('#batchCount').textContent = ''; });
  }

  function parseBatchText(text) {
    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim() && !/^\d+\.\s*$/.test(l.trim()); });
    return lines.map(function (line, idx) {
      var s = line.replace(/^\s*\d+[\.、]\s*/, '');
      function grab(label) {
        var m = s.match(new RegExp(label + '[:：]\\s*([^｜|]*)'));
        return m ? m[1].trim() : '';
      }
      var websiteM = s.match(/(?:官网|来源链接)[:：]?\s*([^｜|]+)/);
      var contactRaw = grab('联系人');
      var cm = contactRaw.match(/^([^（(]+)[（(]([^）)]+)[）)]?/);
      var note = grab('备注');
      var extras = note.split(/[;；]/).map(function (x) { return x.trim(); }).filter(Boolean);
      return {
        company: grab('公司'),
        country: grab('国家') || grab('国家/地区'),
        website: websiteM ? websiteM[1].trim() : '',
        contact: cm ? cm[1].trim() : contactRaw,
        title: cm ? cm[2].trim() : '',
        email: grab('邮箱').replace(/（[^）]*）/g, '').trim(),
        phone: grab('电话'),
        need: extras[0] || '',
        altEmails: extras.filter(function (x) { return /@/.test(x); }).join('; '),
        strategy: extras.filter(function (x) { return !/@/.test(x); }).join('；'),
        emailSource: '批量导入',
        source: 'import',
        status: 'new',
        priority: 'medium',
        tags: [],
        notes: '',
        followUps: [],
        createdAt: S.nowISO(),
        updatedAt: S.nowISO(),
        _line: idx + 1
      };
    }).filter(function (l) { return l.company; });
  }

  function parseAndDedup() {
    var text = $('#batchInput').value.trim();
    if (!text) return toast('请先粘贴名单', 'warn');
    var defCountry = ($('#defaultCountry') && $('#defaultCountry').value.trim()) || '';
    parsedBatch = parseBatchText(text);
    if (!parsedBatch.length) return toast('未解析出有效记录，请检查格式', 'warn');
    parsedBatch.forEach(function (l) { if (!l.country && defCountry) l.country = defCountry; });
    var rows = parsedBatch.map(function (l, i) {
      var r = S.checkDuplicate(l, S.state.leads);
      l._dup = r.duplicate ? r : S.checkDuplicate(l, parsedBatch.slice(0, i).concat(S.state.leads));
      return l;
    });
    var dupCount = rows.filter(function (l) { return l._dup.duplicate; }).length;
    $('#batchCount').textContent = '解析 ' + rows.length + ' 条，重复 ' + dupCount + ' 条，新增 ' + (rows.length - dupCount) + ' 条';
    var el = $('#batchResult');
    el.style.display = 'block';
    el.innerHTML = '<h3>去重结果（勾选要导入的；重复的默认不导入）</h3>' +
      '<table class="table"><thead><tr><th></th><th>#</th><th>公司</th><th>国家/官网</th><th>联系人/邮箱</th><th>判定</th></tr></thead><tbody>' +
      rows.map(function (l, i) {
        return '<tr><td><input type="checkbox" class="batchSel" data-i="' + i + '"' + (l._dup.duplicate ? '' : ' checked') + '></td>' +
          '<td>' + (i + 1) + '</td><td><b>' + esc(l.company) + '</b></td>' +
          '<td>' + esc(l.country || '—') + '<div class="sub">' + esc(l.website) + '</div></td>' +
          '<td>' + esc(l.contact || '—') + '<div class="sub">' + esc(l.email || l.phone || '无邮箱') + '</div></td>' +
          '<td>' + (l._dup.duplicate ? '<span class="badge bad">第' + l._dup.level + '关重复 · ' + esc(l._dup.reason) + '</span>' : '<span class="badge good">新增</span>') + '</td></tr>';
      }).join('') +
      '</tbody></table><div class="toolbar"><button class="btn primary" id="doImport">导入选中项</button><button class="btn ghost" id="updateDups">仅更新重复项</button></div>';

    $('#doImport').addEventListener('click', function () {
      var idxs = $$('.batchSel:checked').map(function (c) { return +c.dataset.i; });
      var added = 0;
      idxs.forEach(function (i) {
        var l = Object.assign({}, parsedBatch[i]);
        delete l._dup; delete l._line;
        // 补全国家：从备注或官网推断失败则留空
        S.upsertLead(l, { noSave: true });
        added++;
      });
      S.save();
      toast('已导入 ' + added + ' 条线索');
      $('#batchResult').style.display = 'none';
    });

    $('#updateDups').addEventListener('click', function () {
      var updated = 0;
      rows.forEach(function (l) {
        if (l._dup.duplicate && l._dup.match) {
          var m = l._dup.match;
          Object.assign(m, {
            altEmails: [m.altEmails, l.email, l.altEmails].filter(Boolean).join('; '),
            need: m.need || l.need,
            strategy: m.strategy || l.strategy,
            updatedAt: S.nowISO()
          });
          updated++;
        }
      });
      S.save();
      toast('已更新 ' + updated + ' 条重复线索');
    });
  }

  /* ================= 开发信 ================= */
  function viewTemplates() {
    $('#view').innerHTML =
      '<div class="toolbar">' +
        '<select id="leadSelect" class="input"><option value="">选择线索（可选，用于填充变量）…</option>' +
          S.listLeads().map(function (l) { return '<option value="' + l.id + '"' + (selectedLeadForTpl === l.id ? ' selected' : '') + '>' + esc(l.company) + ' — ' + esc(l.contact || '无联系人') + '</option>'; }).join('') +
        '</select>' +
        '<span class="muted">变量：' + C.variables.map(function (v) { return esc(v[0]); }).join(' ') + '</span>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="card"><h3>模板库</h3><div id="tplList">' +
          C.templates.map(function (t) {
            return '<button class="tpl-item" data-tpl="' + t.id + '"><div class="tpl-name">' + esc(t.name) + '</div>' +
              '<div class="tpl-meta">' + esc(t.stage) + ' · ' + esc(t.role) + ' · ' + esc(t.goal) + '</div></button>';
          }).join('') +
        '</div><div class="method"><h3>获客方法论</h3>' + C.methodology.map(function (m) {
          return '<details><summary>' + esc(m.title) + '</summary><p>' + esc(m.body) + '</p></details>';
        }).join('') + '</div></div>' +
        '<div class="card"><h3>邮件预览</h3><div id="tplPreview"><p class="muted">从左侧选一个模板开始撰写。</p></div></div>' +
      '</div>';

    $('#leadSelect').addEventListener('change', function (e) {
      selectedLeadForTpl = e.target.value;
      if (tplPreview) renderPreview(tplPreview);
    });
    $$('#tplList .tpl-item').forEach(function (b) {
      b.addEventListener('click', function () {
        tplPreview = C.templates.find(function (t) { return t.id === b.dataset.tpl; });
        $$('#tplList .tpl-item').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        renderPreview(tplPreview);
      });
    });
  }

  function renderPreview(tpl) {
    var lead = selectedLeadForTpl ? S.getLead(selectedLeadForTpl) : {};
    var rendered = C.renderTemplate(tpl, lead, S.state.settings);
    $('#tplPreview').innerHTML =
      '<label class="field">主题<input id="mailSubject" class="input" value="' + esc(rendered.subject) + '"></label>' +
      '<label class="field">正文<textarea id="mailBody" class="input mono" rows="16">' + esc(rendered.body) + '</textarea></label>' +
      '<div class="toolbar">' +
        '<button class="btn primary" id="copyMail">复制邮件</button>' +
        '<button class="btn ghost" id="translateMail">翻译成 ZH / FR</button>' +
        '<button class="btn ghost" id="recordMail">记录为已联系</button>' +
      '</div>' +
      '<div id="translatedBox"></div>';
    $('#copyMail').addEventListener('click', function () {
      var text = $('#mailSubject').value + '\n\n' + $('#mailBody').value;
      copyText(text);
      if (selectedLeadForTpl) S.addFollowUp(selectedLeadForTpl, '开发信', '发送开发信：' + $('#mailSubject').value);
      toast('已复制并记入跟进');
    });
    $('#translateMail').addEventListener('click', function () {
      var body = $('#mailBody').value;
      $('#translatedBox').innerHTML = '<h4>中文（本地词典）</h4><div class="preview-box">' + esc(C.translate(body, 'en-zh')) + '</div>' +
        '<h4>Français（本地词典）</h4><div class="preview-box">' + esc(C.translate(body, 'en-fr')) + '</div>' +
        '<p class="muted">本地词典覆盖常用外贸短语，未收录词保留原文；完整翻译可用「新版翻译插件」。完整离线翻译建议接入自有 API。</p>';
    });
    $('#recordMail').addEventListener('click', function () {
      if (!selectedLeadForTpl) return toast('请先选择线索', 'warn');
      S.addFollowUp(selectedLeadForTpl, '开发信', '发送开发信：' + $('#mailSubject').value);
      toast('已记录为已联系');
    });
  }

  function copyText(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }

  /* ================= 多语翻译 ================= */
  function viewTranslate() {
    $('#view').innerHTML =
      '<div class="card"><h3>外贸短语快速翻译（离线）</h3>' +
      '<div class="toolbar"><select id="trDir" class="input sm">' +
        '<option value="en-zh">EN → 中文</option><option value="zh-en">中文 → EN</option>' +
        '<option value="en-fr">EN → Français</option><option value="fr-en">Français → EN</option>' +
      '</select><button class="btn primary" id="doTranslate">翻译</button><button class="btn ghost" id="copyTrans">复制结果</button></div>' +
      '<textarea id="trInput" class="input mono" rows="6" placeholder="输入要翻译的内容…"></textarea>' +
      '<div id="trOutput" class="preview-box">结果将显示在这里。</div>' +
      '</div>' +
      '<div class="card"><h3>常用短语速查</h3><div class="phrase-grid">' +
        Object.keys(C.dict).slice(0, 30).map(function (k) {
          return '<div class="phrase"><b>' + esc(k) + '</b><span>' + esc(C.dict[k].zh) + '</span><span>' + esc(C.dict[k].fr) + '</span></div>';
        }).join('') +
      '</div></div>' +
      '<div class="card"><h3>WhatsApp 翻译插件</h3><p>完整网页版 WhatsApp 实时翻译（含多语/通话/归档），请安装你附带的「新版翻译插件」扩展；安装教程在插件包内 <code>扩展安装教程.html</code>。</p></div>';

    $('#doTranslate').addEventListener('click', function () {
      var out = C.translate($('#trInput').value, $('#trDir').value);
      $('#trOutput').textContent = out;
    });
    $('#copyTrans').addEventListener('click', function () { copyText($('#trOutput').textContent); toast('已复制'); });
  }

  /* ================= 设置 ================= */
  function viewSettings() {
    var st = S.state.settings;
    $('#view').innerHTML =
      '<div class="card"><h3>公司信息（用于开发信落款）</h3><div class="form-grid">' +
        [['company', '公司名称'], ['owner', '你的名字'], ['email', '邮箱'], ['whatsapp', 'WhatsApp'], ['site', '官网']]
          .map(function (f) { return '<label class="field">' + f[1] + '<input class="input" data-set="' + f[0] + '" value="' + esc(st[f[0]] || '') + '"></label>'; }).join('') +
      '</div><button class="btn primary" id="saveSettings">保存</button></div>' +
      '<div class="card"><h3>数据备份与迁移</h3><div class="toolbar">' +
        '<button class="btn ghost" id="exportJson">导出 JSON 备份</button>' +
        '<button class="btn ghost" id="importJson">导入 JSON（合并）</button>' +
        '<button class="btn ghost" id="exportCsv">导出 CSV</button>' +
        '<button class="btn danger" id="resetData">恢复示例数据</button>' +
        '</div><input type="file" id="fileInput" accept=".json,.csv,.txt" style="display:none">' +
        '<p class="muted">数据保存在本机浏览器 localStorage。换设备/清缓存前请先导出 JSON 备份。当前共 ' + S.state.leads.length + ' 条线索。</p>' +
      '</div>' +
      '<div class="card"><h3>关于</h3><p>外贸CRM v1.0 · 字段模型来自 GoodJob/muse 同步提示词 · 四关去重 · 全流程线索管理 · 数据本地存储，隐私可控。</p>' +
        '<p class="muted">提示：本系统只管理线索，不自动发邮件；发送开发信、WhatsApp 触达由你手动完成并回写跟进记录。</p></div>';

    $('#saveSettings').addEventListener('click', function () {
      $$('#view [data-set]').forEach(function (el) { st[el.dataset.set] = el.value.trim(); });
      S.save(); toast('设置已保存');
    });
    $('#exportJson').addEventListener('click', function () {
      download('trade-crm-backup-' + new Date().toISOString().slice(0, 10) + '.json', S.exportJSON(), 'application/json');
      toast('已导出备份');
    });
    $('#exportCsv').addEventListener('click', function () {
      download('trade-crm-leads-' + new Date().toISOString().slice(0, 10) + '.csv', S.toCSV(), 'text/csv');
      toast('已导出 CSV');
    });
    $('#importJson').addEventListener('click', function () { $('#fileInput').dataset.mode = 'json'; $('#fileInput').click(); });
    $('#resetData').addEventListener('click', function () {
      if (confirm('恢复示例数据会覆盖当前所有线索，确认？')) { S.resetData(); toast('已恢复示例数据'); viewSettings(); }
    });
    $('#fileInput').addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var n = S.importJSON(reader.result, 'merge');
          toast('已导入，共 ' + n + ' 条线索');
          viewSettings();
        } catch (err) { toast('导入失败：' + err.message, 'warn'); }
      };
      reader.readAsText(file);
      e.target.value = '';
    });
  }

  function download(name, content, type) {
    var blob = new Blob([content], { type: type + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ================= 抽屉/弹窗 ================= */
  function syncOverlay() {
    var anyOpen = $('#drawer').classList.contains('open') || $('#modal').classList.contains('open');
    $('#overlay').classList.toggle('show', anyOpen);
  }
  function openDrawer() { $('#drawer').classList.add('open'); syncOverlay(); }
  function closeDrawer() { $('#drawer').classList.remove('open'); syncOverlay(); }
  function openModal() { $('#modal').classList.add('open'); syncOverlay(); }
  function closeModal() { $('#modal').classList.remove('open'); syncOverlay(); }

  document.addEventListener('DOMContentLoaded', function () {
    $('#drawerClose').addEventListener('click', closeDrawer);
    $('#modalClose').addEventListener('click', closeModal);
    $('#overlay').addEventListener('click', function () { closeDrawer(); closeModal(); });
    switchView('dashboard');
  });
})();
