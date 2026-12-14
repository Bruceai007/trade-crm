// Minimal harness: mock browser globals, load CRM modules, assert core logic.
global.window = global;
var mem = {};
global.localStorage = {
  getItem: function(k){ return mem[k] || null; },
  setItem: function(k,v){ mem[k] = v; },
  removeItem: function(k){ delete mem[k]; }
};
require('./assets/js/store.js');
require('./assets/js/content.js');
var S = global.CRMStore, C = global.CRMContent;
var pass=0, fail=0;
function ok(name, cond, extra){ if(cond){pass++; console.log('PASS', name);} else {fail++; console.log('FAIL', name, extra||'');} }

// Seed
ok('seed leads count = 6', S.state.leads.length === 6, S.state.leads.length);

// Dedup gate 1: website domain
var r1 = S.checkDuplicate({company:'Thai Wah Public Company Limited', website:'https://www.thaiwah.com/about', country:'Thailand', email:'x@x.com', contact:'Nobody'}, S.state.leads);
ok('gate1 website domain', r1.duplicate && r1.level===1, JSON.stringify(r1));

// Dedup gate 2: normalized company name
var r2 = S.checkDuplicate({company:'Mitr Phol Group Co., Ltd.', website:'www.other.com', country:'Thailand', email:'a@b.com', contact:'Nobody'}, S.state.leads);
ok('gate2 company normalized', r2.duplicate && r2.level===2, JSON.stringify(r2));

// Dedup gate 3: email among altEmails
var r3 = S.checkDuplicate({company:'Different Corp', website:'www.diff.com', country:'USA', email:'ir@thaiwah.com', contact:'Nobody'}, S.state.leads);
ok('gate3 alt email', r3.duplicate && r3.level===3, JSON.stringify(r3));

// Dedup gate 4: person + country
var r4 = S.checkDuplicate({company:'Another Ltd', website:'www.another.com', country:'Thailand', email:'new@mail.com', contact:'Ho Ren Hua'}, S.state.leads);
ok('gate4 person+country', r4.duplicate && r4.level===4, JSON.stringify(r4));

// No duplicate
var r5 = S.checkDuplicate({company:'Brand New Ventures', website:'www.brandnew.com', country:'Vietnam', email:'hi@brandnew.com', contact:'Alex Tran'}, S.state.leads);
ok('no duplicate', !r5.duplicate, JSON.stringify(r5));

// Normalize
ok('normalizeDomain', S.normalizeDomain('HTTPS://WWW.Foo.com/path?q=1')==='foo.com', S.normalizeDomain('HTTPS://WWW.Foo.com/path?q=1'));
ok('normalizeCompany', S.normalizeCompany('Siam Cement Group Co., Ltd.')==='siamcement', S.normalizeCompany('Siam Cement Group Co., Ltd.'));

// Stats
var st = S.stats();
ok('stats byStatus new=3', st.byStatus.new===3, JSON.stringify(st.byStatus));
ok('stats emailRate', st.emailRate===50, st.emailRate);

// CRUD + persistence
var lead = S.upsertLead({company:'Test Co', country:'Vietnam', email:'t@test.com'});
ok('upsert adds', S.getLead(lead.id) && S.state.leads.length===7);
S.setStatus(lead.id,'contacted');
ok('setStatus', S.getLead(lead.id).status==='contacted');
S.addFollowUp(lead.id,'回复','客户已回复');
ok('addFollowUp updates status to replied', S.getLead(lead.id).status==='replied');

// JSON export/import
var json = S.exportJSON();
var before = S.state.leads.length;
S.resetData();
var n = S.importJSON(json,'merge');
ok('export/import merge', n===13, n); // 6 seed + 7 exported

// CSV
var csv = S.toCSV();
ok('csv header', csv.split('\r\n')[0].indexOf('company')>-1);
var rows = S.parseCSV(csv);
ok('csv roundtrip rows', rows.length===S.state.leads.length, rows.length);

// Templates
var tpl = C.templates[0];
var rendered = C.renderTemplate(tpl, {company:'Acme Ltd', contact:'John', country:'Thailand', need:' LED lighting '}, {owner:'Bruce Ai', company:'ABC Lighting', site:'abclighting.cn'});
ok('template fills company', rendered.subject.indexOf('Acme Ltd')>-1, rendered.subject);
ok('template fills owner', rendered.body.indexOf('Bruce Ai')>-1);

// Translation
ok('translate en->zh phrase', C.translate('Thank you','en-zh')==='谢谢', C.translate('thank you','en-zh'));
ok('translate en->fr phrase', C.translate('quotation','en-fr')==='devis', C.translate('quotation','en-fr'));
ok('translate zh->en phrase', C.translate('报价单','zh-en')==='quotation', C.translate('报价单','zh-en'));
ok('translate preserves unknown', C.translate('Supercalifragilistic','en-zh')==='Supercalifragilistic');
var sent = C.translate('Dear John, thank you for the quotation.','en-zh');
ok('translate sentence', sent.indexOf('谢谢')>-1 && sent.indexOf('报价单')>-1, sent);

console.log('\nRESULT: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
