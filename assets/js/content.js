/* =========================================================================
 * content.js — 开发信模板 + 多语翻译词典 + 获客方法论
 * 全部离线可用；翻译采用本地短语词典 + 逐词回退，必要时可接在线 API。
 * ========================================================================= */
(function (global) {
  'use strict';

  /* ---- 开发信模板（阶段 × 角色 × 目标） ---- */
  var templates = [
    {
      id: 'tpl_first',
      name: '首封开发信 · 通用',
      stage: '首次触达',
      role: '采购/工程负责人',
      goal: '引起兴趣 + 索取需求',
      subject: 'Energy-saving LED lighting solution for {{company}}',
      body: 'Dear {{contact}},\n\nI am {{owner}} from {{ourCompany}}, a manufacturer of LED outdoor & industrial lighting since 2008. We have helped factories and facilities cut lighting energy costs by up to 60%.\n\nI noticed {{company}} in {{country}} and believe our {{product}} could be a good fit' +
        ('' ) + '.\n\nWould you be open to a short call or a quick quotation? I can send our catalog and a savings estimate for your site.\n\nBest regards,\n{{owner}}\n{{ourCompany}}\n{{site}}'
    },
    {
      id: 'tpl_need',
      name: '首封开发信 · 带需求点',
      stage: '首次触达',
      role: '决策人',
      goal: '精准切入痛点',
      subject: '{{need}} — a solution from {{ourCompany}}',
      body: 'Dear {{contact}},\n\nI hope this message finds you well. We learned that {{company}} is working on "{{need}}".\n\nAt {{ourCompany}} we specialize in LED lighting for exactly this kind of application — with CE / RoHS / FCC / TUV certifications and full OEM/ODM support.\n\nMay I send you our technical proposal and a no-obligation quote?\n\nKind regards,\n{{owner}}\n{{ourCompany}}'
    },
    {
      id: 'tpl_followup',
      name: '跟进信 · 未回复',
      stage: '已联系未回复',
      role: '采购',
      goal: '温和提醒 + 增值',
      subject: 'Re: LED lighting proposal for {{company}}',
      body: 'Hi {{contact}},\n\nJust following up on the LED lighting proposal I sent last week. I have attached a short energy-savings table so you can see the payback period at a glance.\n\nIf the timing is not right, just let me know and I will close the loop.\n\nRegards,\n{{owner}}'
    },
    {
      id: 'tpl_quote',
      name: '报价跟进 · 报价中',
      stage: '报价后',
      role: '采购/老板',
      goal: '推动决策',
      subject: 'Quotation {{ref}} — {{product}} for {{company}}',
      body: 'Dear {{contact}},\n\nThank you for the opportunity to quote. Please find attached our PI for {{product}}.\n\n- MOQ: {{moq}}\n- Lead time: {{leadtime}}\n- Certifications: CE / RoHS / FCC / TUV\n\nLet me know if you would like a sample before placing the order. I can arrange it this week.\n\nBest,\n{{owner}}\n{{ourCompany}}'
    },
    {
      id: 'tpl_sample',
      name: '样品安排 · 有回复',
      stage: '有回复',
      role: '工程/品质',
      goal: '寄样推进',
      subject: 'Sample arrangement for {{company}}',
      body: 'Hello {{contact}},\n\nGreat to hear from you. We are happy to provide samples of {{product}} for your evaluation.\n\nCould you kindly share your preferred courier account and delivery address? We will dispatch within 2 working days.\n\nThanks & regards,\n{{owner}}'
    },
    {
      id: 'tpl_whatsapp',
      name: 'WhatsApp 短跟进',
      stage: '即时通讯',
      role: '任意',
      goal: '快速确认',
      subject: '',
      body: 'Hi {{contact}}, this is {{owner}} from {{ourCompany}}. Just checking if you received my email about {{product}} for {{company}}. Happy to send the catalog or a quote. Thanks!'
    }
  ];

  /* 变量说明 */
  var variables = [
    ['{{company}}', '客户公司名'], ['{{contact}}', '联系人'],
    ['{{country}}', '国家'], ['{{need}}', '工艺/产品需求点'],
    ['{{product}}', '产品（如 LED UFO 工矿灯）'], ['{{owner}}', '你的名字（设置中配置）'],
    ['{{ourCompany}}', '你的公司（设置中配置）'], ['{{site}}', '官网（设置中配置）'],
    ['{{ref}}', '报价编号'], ['{{moq}}', '最小起订量'], ['{{leadtime}}', '交期']
  ];

  /* 翻译词典：常见外贸短语 EN ↔ ZH ↔ FR */
  var dict = {
    'hello': { zh: '你好', fr: 'bonjour' },
    'dear': { zh: '亲爱的', fr: 'cher' },
    'thank you': { zh: '谢谢', fr: 'merci' },
    'thanks': { zh: '谢谢', fr: 'merci' },
    'please': { zh: '请', fr: "s'il vous plaît" },
    'quotation': { zh: '报价单', fr: 'devis' },
    'price': { zh: '价格', fr: 'prix' },
    'sample': { zh: '样品', fr: 'échantillon' },
    'order': { zh: '订单', fr: 'commande' },
    'lead time': { zh: '交期', fr: 'délai de livraison' },
    'moq': { zh: '最小起订量', fr: 'quantité minimale' },
    'catalog': { zh: '目录', fr: 'catalogue' },
    'lighting': { zh: '照明', fr: 'éclairage' },
    'led': { zh: 'LED', fr: 'LED' },
    'factory': { zh: '工厂', fr: 'usine' },
    'company': { zh: '公司', fr: 'entreprise' },
    'best regards': { zh: '此致 敬礼', fr: 'cordialement' },
    'best': { zh: '此致', fr: 'cordialement' },
    'kind regards': { zh: '谨致问候', fr: 'salutations distinguées' },
    'follow up': { zh: '跟进', fr: 'suivi' },
    'reply': { zh: '回复', fr: 'réponse' },
    'energy saving': { zh: '节能', fr: 'économie d\'énergie' },
    'warranty': { zh: '质保', fr: 'garantie' },
    'certification': { zh: '认证', fr: 'certification' },
    'delivery': { zh: '交货', fr: 'livraison' },
    'payment': { zh: '付款', fr: 'paiement' },
    'interest': { zh: '兴趣', fr: 'intérêt' },
    'specification': { zh: '规格', fr: 'spécification' },
    'manufacturer': { zh: '制造商', fr: 'fabricant' },
    'would you be open to': { zh: '你是否愿意', fr: 'seriez-vous ouvert à' },
    'let me know': { zh: '请告诉我', fr: 'faites-moi savoir' },
    'looking forward': { zh: '期待', fr: 'dans l\'attente' }
  };

  /* 反向词典（zh/fr → en） */
  var reverse = {};
  Object.keys(dict).forEach(function (en) {
    var v = dict[en];
    ['zh', 'fr'].forEach(function (lang) {
      reverse[lang] = reverse[lang] || {};
      if (v[lang]) reverse[lang][v[lang].toLowerCase()] = en;
    });
  });

  /*
   * 本地翻译：优先整句 → 短语 → 逐词，未收录词保留原文。
   * dir: 'en-zh' | 'zh-en' | 'en-fr' | 'fr-en'
   */
  function translate(text, dir) {
    if (!text || !text.trim()) return '';
    var parts = dir.split('-');
    var from = parts[0], to = parts[1];
    var lower = text.trim().toLowerCase();

    if (from === 'en' && (to === 'zh' || to === 'fr')) {
      if (dict[lower] && dict[lower][to]) return dict[lower][to];
      // 逐词/短语替换（长短语优先）
      var keys = Object.keys(dict).sort(function (a, b) { return b.length - a.length; });
      var out = text;
      keys.forEach(function (k) {
        if (dict[k][to]) {
          var re = new RegExp('\\b' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi');
          out = out.replace(re, dict[k][to]);
        }
      });
      return out;
    }
    if ((from === 'zh' || from === 'fr') && to === 'en') {
      if (reverse[from] && reverse[from][lower]) return reverse[from][lower];
      var rev = reverse[from] || {};
      var keys2 = Object.keys(rev).sort(function (a, b) { return b.length - a.length; });
      var out2 = text;
      keys2.forEach(function (k) {
        if (rev[k]) out2 = out2.split(k).join(rev[k]);
      });
      return out2;
    }
    return text;
  }

  /* 用线索字段填充模板 */
  function renderTemplate(tpl, lead, settings) {
    settings = settings || {};
    var map = {
      '{{company}}': lead.company || '',
      '{{contact}}': lead.contact || '',
      '{{country}}': lead.country || '',
      '{{need}}': lead.need || '',
      '{{product}}': lead.product || 'LED lighting',
      '{{owner}}': settings.owner || '',
      '{{ourCompany}}': settings.company || '',
      '{{site}}': settings.site || '',
      '{{ref}}': lead.ref || 'PI-2026-001',
      '{{moq}}': lead.moq || '500 pcs',
      '{{leadtime}}': lead.leadtime || '15-20 days'
    };
    var subject = tpl.subject || '';
    var body = tpl.body || '';
    Object.keys(map).forEach(function (k) {
      subject = subject.split(k).join(map[k]);
      body = body.split(k).join(map[k]);
    });
    return { subject: subject, body: body };
  }

  /* 获客方法论（来自 GoodJob 领域技能包，供侧栏参考） */
  var methodology = [
    { title: '渠道矩阵', body: 'Alibaba / Made-in-China / Google / LinkedIn / 海关数据 / 招标平台，按产品与地区选主渠道，避免单点依赖。' },
    { title: '检索式构造', body: '行业词 + 地区词 + 应用词 + 排除词，组合多组检索式；用官网、展会名录、协会名单交叉补齐。' },
    { title: '两轮核实', body: '第一轮确认公司真实存在与业务相关；第二轮确认联系人/邮箱归属与决策链位置。' },
    { title: '置信度分级', body: '高：官网+直邮+职务明确；中：官网+总机；低：仅名录来源。低置信不进开发信队列。' },
    { title: '四关去重', body: '官网域名 → 公司名归一化 → 邮箱 → 决策人+国家。判重只更新原线索，不新建。' },
    { title: '录入≠触达', body: '同步只建线索，不发邮件；发开发信是单独一步，须先确认收件人与稿件。' }
  ];

  global.CRMContent = {
    templates: templates, variables: variables, dict: dict,
    translate: translate, renderTemplate: renderTemplate, methodology: methodology
  };
})(window);
