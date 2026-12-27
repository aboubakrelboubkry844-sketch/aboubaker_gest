// معطيات تجريبية: من بعد غتجي من قاعدة البيانات
// سلعة تجريبية: الأثمنة تقديرية، بدلها بالأثمنة ديال المحل
// [القسم، الأنواع، الأحجام مع ثمن الشرا]
const familles = [
  ['زيت', 'زيت المائدة,زيت الصوجا,زيت نوار الشمس,زيت الزيتون', '1 لتر:15,2 لتر:29,5 لتر:70,0.5 لتر:8'],
  ['سكر', 'سكر سنيدة,سكر القالب,سكر المقرطع,سكر الڭلاصي', '1 كيلو:7,2 كيلو:13,5 كيلو:31'],
  ['أتاي', 'أتاي حبوب,أتاي خيط,أتاي أكياس,أتاي منعنع,أتاي بالشيبة', '100 غرام:7,200 غرام:13,500 غرام:30'],
  ['دقيق وسميد', 'دقيق القمح,فينو,سميدة رقيقة,سميدة غليظة,دقيق الشعير', '1 كيلو:7,5 كيلو:32,10 كيلو:60'],
  ['قطاني', 'عدس,لوبيا,حمص,فول,جلبانة,بشنة', '500 غرام:8,1 كيلو:15,5 كيلو:70'],
  ['روز وعجائن', 'روز,سباغيتي,مقرونية,شعرية,كسكسو,المحمصة', '500 غرام:6,1 كيلو:11,5 كيلو:50'],
  ['حليب ومشتقات', 'حليب,لبن,رايب,زبدة,فرماج', 'صغير:3,وسط:6,كبير:11'],
  ['مشروبات', 'ماء,ماء غازي,صودا ليمون,صودا كولا,عصير ليمون,عصير تفاح', '33 سنتيلتر:3,0.5 لتر:4,1 لتر:7,1.5 لتر:9'],
  ['بسكوي وحلوة', 'بسكوي سادة,بسكوي بالشكلاط,ڭوفريط,كيك,حلوى,مسكة', 'حبة:1,باكية:8,علبة:30'],
  ['معلبات', 'طون,سردين,مطيشة الحك,كونفيتير,زيتون', 'صغير:5,وسط:10,كبير:18'],
  ['تنظيف', 'تيد,جافيل,صابون الماعن,منظف الأرض,صابون الحجرة,إسفنجة', 'صغير:4,وسط:12,كبير:35'],
  ['نظافة', 'شامبوان,صابون الوجه,معجون السنان,مناديل,حفاظات', 'صغير:5,وسط:15,كبير:40'],
  ['توابل', 'ملحة,إبزار,كامون,سكينجبير,خرقوم,تحميرة,قرفة,راس الحانوت', '50 غرام:3,100 غرام:5,250 غرام:11']
];
const prix = n => Math.round(n * 100) / 100;
const produits = familles.flatMap(([cat, noms, tailles]) =>
  noms.split(',').flatMap(nom => tailles.split(',').map(t => {
    const [taille, a] = t.split(':');
    const achat = Number(a);
    return { nom: nom + ' ' + taille, cat, achat,
      gros: prix(achat * 1.06), demi: prix(achat * 1.12), detail: prix(achat * 1.2) };
  }))
).map((p, i) => ({ ...p, qte: (i * 7) % 41 }));
const $ = id => document.getElementById(id);

function voir(id) {
  $('fenetre').classList.remove('large');
  ['login', 'oubli', 'bureau', 'fenetre'].forEach(x => $(x).hidden = x !== id);
  $('barre').hidden = id === 'login' || id === 'oubli';
}
function table(tetes, lignes) {
  const tr = (cells, t) => '<tr>' + cells.map(c => `<${t}>${c}</${t}>`).join('') + '</tr>';
  return '<table>' + tr(tetes, 'th') + lignes.map(l => tr(l, 'td')).join('') + '</table>';
}
function listeStock() {
  const q = $('q').value.trim(), c = $('cat').value;
  const liste = produits.filter(p => p.nom.includes(q) && (!c || p.cat === c));
  $('liste').innerHTML = liste.length
    ? '<p>' + liste.length + ' سلعة</p>' + table(['السلعة', 'القسم', 'الكمية', 'جملة', 'نص جملة', 'تقسيط', ''],
        liste.map(p => [p.nom, p.cat,
          p.carton > 1 ? `${p.qte} (${Math.floor(p.qte / p.carton)} كرطونة + ${p.qte % p.carton})` : p.qte, p.gros, p.demi, p.detail,
          `<button type="button" data-entree="${p.nom}">زيد</button> <button type="button" data-fiche="${p.nom}">بدل</button>`]))
    : 'ما كاينة حتى سلعة بهاد السمية';
  $('liste').querySelectorAll('[data-entree]').forEach(b => b.onclick = () => entree(b.dataset.entree));
  $('liste').querySelectorAll('[data-fiche]').forEach(b =>
    b.onclick = () => fiche(produits.find(p => p.nom === b.dataset.fiche)));
}
// p خاوية = سلعة جديدة
function fiche(p) {
  const champ = (id, titre, type, val = '') =>
    `<label>${titre} <input id="f-${id}" type="${type}" ${type === 'number' ? 'step="0.01" min="0"' : ''} value="${val}" required></label>`;
  $('contenu').innerHTML = '<form id="fiche" class="corps">' +
    champ('nom', 'السمية', 'text', p?.nom) + champ('cat', 'القسم', 'text', p?.cat) +
    champ('achat', 'ثمن الشرا', 'number', p?.achat) + champ('gros', 'جملة', 'number', p?.gros) +
    champ('demi', 'نص جملة', 'number', p?.demi) + champ('detail', 'تقسيط', 'number', p?.detail) +
    champ('carton', 'شحال من حبة فالكرطونة (0 إلا ما كتباعش بالكرطون)', 'number', p?.carton ?? 0) +
    (p ? '' : champ('qte', 'الكمية بالحبة', 'number', 0)) +
    '<button>حفظ</button><button type="button" id="annuler">رجوع</button></form>';
  if (p) $('f-nom').readOnly = true;
  else $('f-qte').step = 1;
  $('f-carton').step = 1;
  $('annuler').onclick = () => pages.stock();
  $('fiche').onsubmit = async e => {
    e.preventDefault();
    const data = { nouveau: !p };
    ['nom', 'cat', 'achat', 'gros', 'demi', 'detail', 'carton', 'qte'].forEach(k => {
      if ($('f-' + k)) data[k] = $('f-' + k).value;
    });
    if (Number(data.detail) < Number(data.achat) && !confirm('ثمن التقسيط قل من الشرا، نحفظ؟')) return;
    const r = await api('/api/produits', data);
    if (r.erreur) return alert(r.erreur);
    await charger();
    pages.stock();
  };
}
async function entree(nom) {
  const v = prompt('شحال دخل من ' + nom + '؟ (للتصحيح كتب مثلا -2)');
  if (!v) return;
  const r = await api('/api/produits/entree', { nom, qte: Number(v) });
  if (r.erreur) return alert(r.erreur);
  await charger();
  listeStock();
}
const facture = [];
const libelle = l => l.carton ? `${l.nom} (كرطونة ${l.carton})` : l.nom;
const trouver = () => produits.find(p => p.nom === $('prod').value);
// أ إ آ = ا ، ة = ه ، ى = ي
const norm = t => t.trim().replace(/\s+/g, ' ').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
function filtrer() {
  const q = norm($('q').value);
  const mots = q.split(' ');
  // السلعة اللي كتبدا بداكشي اللي كتبتي كتطلع الأولى
  const rang = p => norm(p.nom).startsWith(q) ? 0 : 1;
  $('prod').innerHTML = produits
    .filter(p => mots.every(m => norm(p.nom + ' ' + p.cat).includes(m)))
    .sort((a, b) => rang(a) - rang(b))
    .map(p => `<option value="${p.nom}">${p.nom}</option>`).join('');
  $('prod').selectedIndex = 0;
  choisir();
}
function choisir() {
  const p = trouver();
  $('type').innerHTML = p
    ? [['تقسيط', p.detail], ['نص جملة', p.demi], ['جملة', p.gros]]
        .concat(p.carton > 1 ? [['كرطونة جملة', prix(p.gros * p.carton), p.carton]] : [])
        .map(([n, v, c = 0]) => `<option value="${v}" data-carton="${c}">${n}: ${v.toFixed(2)} د.م.</option>`).join('')
    : '<option value="">ما كاينة حتى سلعة</option>';
  $('pu').value = p ? p.detail : '';
}
function ajouter(e) {
  e.preventDefault();
  const p = trouver();
  if (!p) return alert('ما كاينة حتى سلعة بهاد السمية');
  facture.push({ nom: p.nom, type: $('type').selectedOptions[0].text.split(':')[0],
    pu: Number($('pu').value), nb: Number($('nb').value),
    carton: Number($('type').selectedOptions[0].dataset.carton) });
  $('q').value = '';
  $('nb').value = 1;
  filtrer();
  afficherFacture();
}
function afficherFacture() {
  const total = facture.reduce((t, l) => t + l.pu * l.nb, 0);
  $('lignes').innerHTML = !facture.length ? 'الفاتورة خاوية' :
    table(['السلعة', 'نوع الثمن', 'ثمن الوحدة', 'الكمية', 'المجموع', ''],
      facture.map((l, i) => [libelle(l), l.type, l.pu.toFixed(2), l.nb, (l.pu * l.nb).toFixed(2),
        `<button type="button" data-i="${i}">حيد</button>`])) +
    `<h3>المجموع: ${total.toFixed(2)} د.م.</h3>`;
  $('lignes').querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    facture.splice(b.dataset.i, 1);
    afficherFacture();
  });
}
// التيكي: بدل السمية والنمرة بديال المحل
const magasin = { nom: 'Aboubaker Stock', tel: '05 00 00 00 00' };
let vendeur = '';
const ticket = document.body.appendChild(document.createElement('div'));
ticket.id = 'ticket';
const argent = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// الفواتير كتتحفظ فـ PostgreSQL
let jeton = '';
async function lire() {
  const r = await api('/api/factures');
  if (r.erreur) alert(r.erreur);
  return r.factures || [];
}
// السلع والستوك من القاعدة
async function charger() {
  let r = await api('/api/produits');
  if (r.produits && !r.produits.length) {
    await api('/api/produits/init', { produits });
    r = await api('/api/produits');
  }
  if (r.erreur) return alert(r.erreur);
  // نفس الترتيب ديال اللائحة، والسلع الجداد فالأخير
  const ordre = new Map(produits.map((p, k) => [p.nom, k]));
  const rang = p => ordre.get(p.nom) ?? Infinity;
  produits.splice(0, produits.length, ...r.produits.sort((x, y) => rang(x) - rang(y)));
}
// الفواتير اللي كانو محفوظين فالمتصفح كيطلعو للقاعدة مرة وحدة
async function transferer() {
  let anciennes;
  try { anciennes = JSON.parse(localStorage.getItem('factures')) || []; } catch (e) { return; }
  while (anciennes.length) {
    const f = anciennes[0];
    const paiements = f.paiements ?? (f.paye > 0 ? [{ date: null, montant: f.paye }] : []);
    if ((await api('/api/factures', { ...f, paiements, ancien: true })).erreur) return;
    anciennes.shift();
    localStorage.setItem('factures', JSON.stringify(anciennes));
  }
}
function aujourdhui() {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
async function enregistrer() {
  if (!facture.length) return alert('الفاتورة خاوية');
  const total = Math.round(facture.reduce((t, l) => t + l.pu * l.nb, 0) * 100) / 100;
  const credit = $('mode').value === 'credit';
  const client = $('client').value.trim();
  const paye = credit ? Number($('paye').value) : total;
  if (credit && !client) return alert('كتب سمية الزبون باش تسجل الكريدي');
  if (paye < 0 || paye > total) return alert('المبلغ المدفوع خاصو يكون بين 0 و ' + total);
  // النهار اللي اختاريتي مع الساعة ديال دابا
  const jour = $('jour').value || aujourdhui();
  if (jour > aujourdhui()) return alert('التاريخ ما خاصوش يكون من بعد اليوم');
  const date = new Date(jour + 'T' + new Date().toTimeString().slice(0, 8)).toISOString();
  const f = { date, client: client || 'CLIENT DIVERS', vendeur, lignes: [...facture], total, paye,
    paiements: paye > 0 ? [{ date, montant: paye }] : [] };
  const bouton = [$('enregistrer'), $('imprimer')];
  bouton.forEach(b => b.disabled = true); // باش ما تتحفظش جوج مرات
  const r = await api('/api/factures', f);
  bouton.forEach(b => b.disabled = false);
  if (r.erreur) return alert(r.erreur);
  f.num = r.num;
  await charger();
  filtrer();
  facture.length = 0;
  $('client').value = '';
  $('paye').value = 0;
  $('jour').value = aujourdhui();
  $('mode').value = 'cash';
  $('l-paye').hidden = true;
  afficherFacture();
  $('info').textContent = 'تحفظات الفاتورة رقم ' + f.num;
  return f;
}
async function listeFactures() {
  const liste = await lire();
  $('contenu').innerHTML = '<button type="button" id="retour">فاتورة جديدة</button>' + (liste.length
    ? table(['رقم', 'التاريخ', 'الزبون', 'المجموع', 'خلص', 'الباقي', ''], liste.map(f => [f.num,
        new Date(f.date).toLocaleDateString('fr-FR'), esc(f.client), argent(f.total), argent(f.paye),
        argent(f.total - f.paye),
        `<button type="button" data-details="${f.num}">تفاصيل</button> <button type="button" data-voir-f="${f.num}">طبع</button>` +
        (f.total - f.paye > 0.001 ? ` <button type="button" data-payer="${f.num}">خلاص</button>` : '')]))
    : '<p>ما كاينة حتى فاتورة محفوظة</p>');
  $('retour').onclick = pages.factures;
  $('contenu').querySelectorAll('[data-details]').forEach(b => b.onclick = () => details(Number(b.dataset.details)));
  $('contenu').querySelectorAll('[data-voir-f]').forEach(b =>
    b.onclick = () => imprimer(liste.find(f => f.num == b.dataset.voirF)));
  brancherPaiement();
}
function brancherPaiement() {
  $('contenu').querySelectorAll('[data-payer]').forEach(b => b.onclick = () => {
    const num = Number(b.dataset.payer);
    const v = Number(String(prompt('شحال دفع دابا؟') || '').replace(',', '.'));
    if (!v) return;
    api(`/api/factures/${num}/paiements`, { montant: v })
      .then(r => r.erreur ? alert(r.erreur) : details(num));
  });
}
const quand = iso => iso
  ? new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
  : 'بلا تاريخ (دفعات قديمة)';
// الدفعات مع الباقي من بعد كل وحدة
function tablePaiements(f) {
  const liste = f.paiements ?? (f.paye > 0 ? [{ date: null, montant: f.paye }] : []);
  let reste = f.total;
  return liste.length
    ? table(['تاريخ الدفعة', 'المبلغ', 'الباقي'], liste.map(x => {
        reste -= x.montant;
        return [quand(x.date), argent(x.montant), argent(Math.abs(reste))];
      }))
    : '<p>ما دفع والو</p>';
}
async function details(num) {
  const f = (await lire()).find(x => x.num === num);
  const reste = f.total - f.paye;
  $('contenu').innerHTML =
    '<button type="button" id="liste-f">رجوع للفواتير</button>' +
    `<h3>فاتورة ${f.num} - ${esc(f.client)}</h3><p>تاريخ الشرا: ${quand(f.date)}</p>` +
    table(['السلعة', 'الكمية', 'الثمن', 'المجموع'],
      f.lignes.map(l => [libelle(l), l.nb, argent(l.pu), argent(l.pu * l.nb)])) +
    `<h3>المجموع: ${argent(f.total)} د.م.</h3>` + tablePaiements(f) +
    `<h3>الباقي: ${argent(reste)} د.م.</h3>` +
    (reste > 0.001 ? `<button type="button" data-payer="${f.num}">خلاص</button>` : '');
  $('liste-f').onclick = listeFactures;
  brancherPaiement();
}
function imprimer(f) {
  const d = new Date(f.date);
  ticket.innerHTML =
    `<h1>${magasin.nom}</h1><p class="centre">الهاتف <bdi>${magasin.tel}</bdi></p>` +
    `<h2 dir="ltr">TICKET ${f.num}</h2>` +
    `<p dir="ltr">Le: ${d.toLocaleDateString('fr-FR')} [${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}]</p>` +
    `<p dir="ltr">Mr: <bdi>${esc(f.client)}</bdi></p>` +
    table(['العدد', 'المادة', 'الثمن', 'المجموع'],
      f.lignes.map(l => [l.nb, libelle(l), argent(l.pu), argent(l.pu * l.nb)])) +
    `<div class="total">المجموع<br><b>${argent(f.total)}</b></div>` +
    (f.total > f.paye || f.paiements?.length > 1
      ? tablePaiements(f) + `<p>الباقي: ${argent(f.total - f.paye)}</p>` : '') +
    `<p dir="ltr">Editeur: <bdi>${esc(f.vendeur)}</bdi> &nbsp; ${f.lignes.length} Articles</p>` +
    '<p class="merci">شكرا على زيارتكم</p>';
  window.print();
}
const pages = {
  stock() {
    const cats = [...new Set(produits.map(p => p.cat))];
    $('contenu').innerHTML = '<button type="button" id="nouveau-p">+ سلعة جديدة</button><div class="filtres"><input id="q" placeholder="قلب على سلعة">' +
      '<select id="cat"><option value="">كاع الأقسام</option>' +
      cats.map(c => `<option>${c}</option>`).join('') + '</select></div><div id="liste"></div>';
    $('nouveau-p').onclick = () => fiche();
    $('q').oninput = $('cat').onchange = listeStock;
    listeStock();
  },
  factures() {
    $('fenetre').classList.add('large');
    $('contenu').innerHTML =
      '<div class="caisse"><form id="ajout">' +
      '<input id="q" placeholder="قلب على سلعة (مثلا: زيت)" autocomplete="off">' +
      '<select id="prod" size="9" aria-label="السلعة"></select>' +
      '<label>الثمن <select id="type"></select></label>' +
      '<div class="duo"><label>ثمن الوحدة <input id="pu" type="number" step="0.01" min="0" required></label>' +
      '<label>الكمية <input id="nb" type="number" min="1" value="1" required></label></div>' +
      '<button>زيد للفاتورة</button></form>' +
      '<div><div class="feuille"><h3>' + magasin.nom + '</h3>' +
      '<label>تاريخ البون <input id="jour" type="date" max="' + aujourdhui() + '" value="' + aujourdhui() + '"></label>' +
      '<label>الزبون <input id="client" placeholder="CLIENT DIVERS"></label><div id="lignes"></div></div>' +
      '<div class="duo"><label>الخلاص <select id="mode"><option value="cash">كاش</option><option value="credit">كريدي</option></select></label>' +
      '<label id="l-paye" hidden>شحال غيدفع دابا <input id="paye" type="number" min="0" step="0.01" value="0"></label></div>' +
      '<div class="duo"><button type="button" id="enregistrer">حفظ الفاتورة</button>' +
      '<button type="button" id="imprimer">حفظ وطبع</button></div>' +
      '<p id="info" role="status"></p><button type="button" id="voir-liste">شوف الفواتير المحفوظة</button></div></div>';
    $('q').oninput = filtrer;
    $('prod').onchange = choisir;
    $('type').onchange = () => $('pu').value = $('type').value;
    $('ajout').onsubmit = ajouter;
    $('mode').onchange = () => $('l-paye').hidden = $('mode').value !== 'credit';
    $('enregistrer').onclick = () => enregistrer();
    $('imprimer').onclick = async () => { const f = await enregistrer(); if (f) imprimer(f); };
    $('voir-liste').onclick = listeFactures;
    filtrer();
    afficherFacture();
  },
  profits() {
    $('contenu').innerHTML = '<p>الربح فالوحدة بالدرهم</p>' + table(['السلعة', 'جملة', 'نص جملة', 'تقسيط'],
      produits.map(p => [p.nom, prix(p.gros - p.achat), prix(p.demi - p.achat), prix(p.detail - p.achat)]));
  },
  async clients() {
    const dus = {};
    (await lire()).forEach(f => dus[f.client] = (dus[f.client] || 0) + f.total - f.paye);
    const lignes = Object.entries(dus).filter(([, d]) => d > 0.001).map(([n, d]) => [esc(n), argent(d) + ' د.م.']);
    $('contenu').innerHTML = lignes.length ? table(['الزبون', 'الكريدي اللي باقي'], lignes) : 'حتى واحد ما عليه الكريدي';
  }
};

// الدخول وكلمة السر كيتأكد منهم السيرفر
async function api(url, data) {
  try {
    const r = await fetch(url, { method: data ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', 'x-jeton': jeton },
      body: data && JSON.stringify(data) });
    return await r.json();
  } catch (e) {
    return { erreur: 'السيرفر ما خدامش: شغل node server.js وحل localhost:3000' };
  }
}
$('f-login').onsubmit = async e => {
  e.preventDefault();
  const form = e.target, user = $('user').value.trim();
  const r = await api('/api/login', { user, pass: $('pass').value });
  $('err').textContent = r.erreur || '';
  if (r.erreur) return;
  vendeur = user;
  jeton = r.jeton;
  await transferer();
  await charger();
  form.reset();
  voir('bureau');
};
// 3 مراحل: الإيميل ثم الكود ثم كلمة السر الجديدة
function etape(n) {
  ['e1', 'e2', 'e3'].forEach((id, i) => { $(id).reset(); $(id).hidden = i !== n - 1; });
}
document.querySelectorAll('[data-voir]').forEach(b => b.onclick = () => {
  etape(1);
  $('msg').textContent = '';
  voir(b.dataset.voir);
});
let codeValide = '';
async function envoi(e, url, data, suite) {
  e.preventDefault();
  $('msg').textContent = 'تسنى...';
  const r = await api(url, data);
  $('msg').textContent = r.erreur || '';
  if (!r.erreur) suite();
}
$('e1').onsubmit = e => envoi(e, '/api/code', { email: $('contact').value }, () => {
  etape(2);
  $('msg').textContent = 'تصيفط الكود، شوف الإيميل ديالك';
});
$('e2').onsubmit = e => {
  const code = $('code').value;
  envoi(e, '/api/verifier', { code }, () => { codeValide = code; etape(3); });
};
$('e3').onsubmit = e => {
  const pass = $('nouveau').value;
  if (pass !== $('nouveau2').value) {
    e.preventDefault();
    return $('msg').textContent = 'كلمتين السر ماشي بحال بحال';
  }
  envoi(e, '/api/reset', { code: codeValide, pass }, () => {
    etape(1);
    voir('login');
    $('err').textContent = 'تبدلات كلمة السر، دخل بالجديدة';
  });
};

// كليك وحدة: تحديد. جوج كليكات (ولا Enter): فتح
const icones = [...document.querySelectorAll('[data-ouvrir]')];
const deselect = () => icones.forEach(i => i.classList.remove('choisi'));
function ouvrir(b) {
  deselect();
  voir('fenetre');
  $('titre').textContent = b.textContent;
  pages[b.dataset.ouvrir]();
}
icones.forEach(b => b.onclick = e => {
  if (e.detail === 0 || e.detail === 2) return ouvrir(b);
  deselect();
  b.classList.add('choisi');
});

// مربع التحديد بالماوس بحال Windows
const cadre = document.body.appendChild(document.createElement('div'));
cadre.id = 'cadre';
cadre.hidden = true;
let depart = null;
document.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button !== 0 || $('bureau').hidden) return;
  if (e.target.closest('button, footer')) return;
  e.preventDefault();
  deselect();
  depart = { x: e.pageX, y: e.pageY };
});
document.addEventListener('pointermove', e => {
  if (!depart) return;
  const g = Math.min(e.pageX, depart.x), h = Math.min(e.pageY, depart.y);
  Object.assign(cadre.style, {
    left: g + 'px', top: h + 'px',
    width: Math.abs(e.pageX - depart.x) + 'px',
    height: Math.abs(e.pageY - depart.y) + 'px'
  });
  cadre.hidden = false;
  const c = cadre.getBoundingClientRect();
  icones.forEach(i => {
    const r = i.getBoundingClientRect();
    i.classList.toggle('choisi', r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top);
  });
});
const finir = () => { depart = null; cadre.hidden = true; };
document.addEventListener('pointerup', finir);
document.addEventListener('pointercancel', finir);

document.querySelector('.x').onclick = () => voir('bureau');
$('sortir').onclick = () => location.reload();