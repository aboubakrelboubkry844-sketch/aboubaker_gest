const express = require('express');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

process.loadEnvFile(path.join(__dirname, '.env'));
const { EMAIL, EMAIL_PASS, FIRST_PASSWORD } = process.env;
const AUTH = path.join(__dirname, 'auth.json');

// كلمة السر كتتحفظ مشفرة، ماشي كيفما هي
const hacher = (pass, sel = crypto.randomBytes(16).toString('hex')) =>
  ({ sel, hash: crypto.scryptSync(pass, sel, 64).toString('hex') });
// قاعدة البيانات: المعلومات كتجي من PGUSER و PGPASSWORD و PGDATABASE فـ .env
const { Pool } = require('pg');
const db = new Pool();
const bonPass = async pass => {
  const { rows } = await db.query('SELECT sel, hash FROM utilisateurs WHERE nom = $1', ['aboubaker']);
  return hacher(pass, rows[0].sel).hash === rows[0].hash;
};
async function preparer() {
  await db.query(`CREATE TABLE IF NOT EXISTS utilisateurs (
    nom TEXT PRIMARY KEY, sel TEXT NOT NULL, hash TEXT NOT NULL)`);
  await db.query(`CREATE TABLE IF NOT EXISTS factures (
    id SERIAL PRIMARY KEY, date TIMESTAMPTZ NOT NULL, client TEXT NOT NULL,
    vendeur TEXT NOT NULL, lignes JSONB NOT NULL, total NUMERIC(12,2) NOT NULL)`);
  await db.query(`CREATE TABLE IF NOT EXISTS paiements (
    id SERIAL PRIMARY KEY, facture_id INTEGER NOT NULL REFERENCES factures(id),
    date TIMESTAMPTZ, montant NUMERIC(12,2) NOT NULL CHECK (montant > 0))`);
  await db.query(`CREATE TABLE IF NOT EXISTS produits (
    nom TEXT PRIMARY KEY, cat TEXT NOT NULL, achat NUMERIC(12,2) NOT NULL,
    gros NUMERIC(12,2) NOT NULL, demi NUMERIC(12,2) NOT NULL, detail NUMERIC(12,2) NOT NULL,
    qte INTEGER NOT NULL CHECK (qte >= 0))`);
  await db.query('ALTER TABLE produits ADD COLUMN IF NOT EXISTS carton INTEGER NOT NULL DEFAULT 0');
  // أول مرة: ناخدو كلمة السر القديمة من auth.json ولا FIRST_PASSWORD
  const a = fs.existsSync(AUTH) ? JSON.parse(fs.readFileSync(AUTH)) : hacher(FIRST_PASSWORD);
  await db.query('INSERT INTO utilisateurs VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
    ['aboubaker', a.sel, a.hash]);
}

const mail = nodemailer.createTransport({ service: 'gmail', auth: { user: EMAIL, pass: EMAIL_PASS } });
let attente = null; // الكود اللي كنتسناو
let essais = 0, blocage = 0;

const app = express();
app.use(express.json());
// غير هاد الملفات اللي كيبانو فالمتصفح (.env لا)
app.get(['/', '/index.html'], (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.use('/css', express.static(path.join(__dirname, 'css')));
app.use('/js', express.static(path.join(__dirname, 'js')));

// غير اللي داخل بكلمة السر يقدر يشوف الفواتير
const sessions = new Set();
const protege = (req, res, next) => sessions.has(req.get('x-jeton'))
  ? next() : res.status(401).json({ erreur: 'خرج وعاود دخل' });
const rond = n => Math.round(n * 100) / 100;

async function lireFactures() {
  const f = await db.query('SELECT * FROM factures ORDER BY id DESC');
  const p = await db.query('SELECT * FROM paiements ORDER BY id');
  return f.rows.map(x => {
    const paiements = p.rows.filter(y => y.facture_id === x.id)
      .map(y => ({ date: y.date, montant: Number(y.montant) }));
    return { ...x, num: x.id, total: Number(x.total), paiements,
      paye: rond(paiements.reduce((t, y) => t + y.montant, 0)) };
  });
}
app.get('/api/factures', protege, async (req, res) => res.json({ factures: await lireFactures() }));

app.post('/api/factures', protege, async (req, res) => {
  const { date, client, vendeur = '', lignes, paiements = [], ancien } = req.body;
  if (!Array.isArray(lignes) || !lignes.length || !lignes.every(l => Number.isInteger(l.nb) && l.nb > 0 && l.pu >= 0 && Number.isInteger(l.carton || 0) && (l.carton || 0) >= 0))
    return res.status(400).json({ erreur: 'السطور ديال الفاتورة غالطين' });
  const total = rond(lignes.reduce((t, l) => t + l.pu * l.nb, 0));
  const paye = rond(paiements.reduce((t, x) => t + x.montant, 0));
  if (paye > total || !paiements.every(x => x.montant > 0))
    return res.status(400).json({ erreur: 'المبلغ المدفوع غالط' });
  // يا كلشي يتحفظ يا والو
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const { rows } = await c.query(
      'INSERT INTO factures (date, client, vendeur, lignes, total) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [date, client || 'CLIENT DIVERS', vendeur, JSON.stringify(lignes), total]);
    for (const x of paiements)
      await c.query('INSERT INTO paiements (facture_id, date, montant) VALUES ($1,$2,$3)',
        [rows[0].id, x.date, x.montant]);
    // الستوك كينقص، إلا ما كافيش كلشي كيتلغى
    for (const l of ancien ? [] : lignes) {
      const r = await c.query('UPDATE produits SET qte = qte - $1::int WHERE nom = $2 AND qte >= $1::int',
        [l.nb * (l.carton || 1), l.nom]); // بالحبة
      if (!r.rowCount) {
        await c.query('ROLLBACK');
        return res.status(400).json({ erreur: 'الستوك ما كافيش: ' + l.nom });
      }
    }
    await c.query('COMMIT');
    res.json({ num: rows[0].id });
  } catch (e) {
    await c.query('ROLLBACK');
    console.log(e.message);
    res.status(500).json({ erreur: 'ما تحفظاتش، شوف الـ Terminal' });
  } finally {
    c.release();
  }
});

app.post('/api/factures/:num/paiements', protege, async (req, res) => {
  const f = (await lireFactures()).find(x => x.num === Number(req.params.num));
  const v = rond(Number(req.body.montant));
  if (!f || !(v > 0 && v <= rond(f.total - f.paye)))
    return res.status(400).json({ erreur: 'المبلغ غالط' });
  await db.query('INSERT INTO paiements (facture_id, date, montant) VALUES ($1, NOW(), $2)', [f.num, v]);
  res.json({});
});

app.get('/api/produits', protege, async (req, res) => {
  const { rows } = await db.query('SELECT * FROM produits');
  res.json({ produits: rows.map(p => ({ ...p, achat: Number(p.achat),
    gros: Number(p.gros), demi: Number(p.demi), detail: Number(p.detail) })) });
});
// أول مرة: نعمرو الجدول باللائحة اللي فالتطبيق
app.post('/api/produits/init', protege, async (req, res) => {
  for (const p of req.body.produits)
    await db.query('INSERT INTO produits VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING',
      [p.nom, p.cat, p.achat, p.gros, p.demi, p.detail, p.qte]);
  res.json({});
});
// سلعة جديدة ولا تبديل أثمنة سلعة كاينة
app.post('/api/produits', protege, async (req, res) => {
  const { nouveau, nom = '', cat = '', qte = 0 } = req.body;
  const texte = t => /^[^<>"&]{1,60}$/.test(t);
  const prix = ['achat', 'gros', 'demi', 'detail'].map(k => Number(req.body[k]));
  if (!texte(nom.trim()) || !texte(cat.trim()) || !prix.every(v => v > 0))
    return res.status(400).json({ erreur: 'عمر السمية والقسم والأثمنة مزيان' });
  if (nouveau && !(Number.isInteger(Number(qte)) && Number(qte) >= 0))
    return res.status(400).json({ erreur: 'الكمية غالطة' });
  const r = nouveau
    ? await db.query('INSERT INTO produits VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING RETURNING nom',
        [nom.trim(), cat.trim(), ...prix, Number(qte)])
    : await db.query('UPDATE produits SET cat = $2, achat = $3, gros = $4, demi = $5, detail = $6 WHERE nom = $1 RETURNING nom',
        [nom, cat.trim(), ...prix]);
  const carton = Number(req.body.carton) || 0;
  if (r.rows.length && Number.isInteger(carton) && carton >= 0)
    await db.query('UPDATE produits SET carton = $1 WHERE nom = $2', [carton, r.rows[0].nom]);
  if (!r.rows.length)
    return res.status(400).json({ erreur: nouveau ? 'هاد السلعة كاينة ديجا' : 'ما لقيتش السلعة' });
  res.json({});
});
// دخول السلعة (ولا تصحيح بعدد ناقص)
app.post('/api/produits/entree', protege, async (req, res) => {
  const n = Number(req.body.qte);
  if (!Number.isInteger(n) || !n) return res.status(400).json({ erreur: 'كتب عدد صحيح' });
  const r = await db.query('UPDATE produits SET qte = qte + $1::int WHERE nom = $2 AND qte + $1::int >= 0',
    [n, req.body.nom]);
  if (!r.rowCount) return res.status(400).json({ erreur: 'الكمية ما يمكنش تولي ناقصة' });
  res.json({});
});

app.post('/api/login', async (req, res) => {
  const { user = '', pass = '' } = req.body;
  if (Date.now() < blocage) return res.status(429).json({ erreur: 'تسنى دقيقة وعاود' });
  const nom = String(user).trim().toLowerCase();
  if ((nom === 'aboubaker' || nom === EMAIL.toLowerCase()) && await bonPass(String(pass))) {
    essais = 0;
    const jeton = crypto.randomBytes(24).toString('hex');
    sessions.add(jeton);
    return res.json({ jeton });
  }
  if (++essais >= 5) { essais = 0; blocage = Date.now() + 60000; }
  res.status(401).json({ erreur: 'السمية ولا كلمة السر غالطة' });
});

app.post('/api/code', async (req, res) => {
  if (String(req.body.email).trim().toLowerCase() !== EMAIL.toLowerCase())
    return res.status(400).json({ erreur: 'هاد الإيميل ماشي ديال الحساب' });
  if (attente && Date.now() - attente.depuis < 60000)
    return res.status(429).json({ erreur: 'تسنى دقيقة قبل ما تطلب كود آخر' });
  const code = String(crypto.randomInt(100000, 1000000));
  try {
    await mail.sendMail({ from: EMAIL, to: EMAIL, subject: 'Aboubaker Stock: code',
      text: 'الكود ديالك: ' + code + ' (صالح 10 دقايق)' });
  } catch (e) {
    console.log(e.message);
    return res.status(500).json({ erreur: 'الإيميل ما تصيفطش، شوف الـ Terminal' });
  }
  attente = { code, depuis: Date.now(), essais: 0 };
  res.json({});
});

// كيرجع رسالة الخطأ، ولا null إلا كان الكود صحيح
function verifier(code) {
  if (!attente || Date.now() - attente.depuis > 600000 || attente.essais >= 5)
    return 'الكود سالا، طلب واحد جديد';
  if (String(code).trim() === attente.code) return null;
  attente.essais++;
  return 'الكود غالط';
}
app.post('/api/verifier', (req, res) => {
  const erreur = verifier(req.body.code);
  res.status(erreur ? 400 : 200).json(erreur ? { erreur } : {});
});
app.post('/api/reset', async (req, res) => {
  const { code, pass = '' } = req.body;
  const erreur = verifier(code);
  if (erreur) return res.status(400).json({ erreur });
  if (String(pass).length < 6) return res.status(400).json({ erreur: 'على الأقل 6 حروف ولا أرقام' });
  const a = hacher(String(pass));
  await db.query('UPDATE utilisateurs SET sel = $1, hash = $2 WHERE nom = $3', [a.sel, a.hash, 'aboubaker']);
  attente = null;
  res.json({});
});

preparer()
  .then(() => app.listen(3000, '127.0.0.1', () => console.log('http://localhost:3000')))
  .catch(e => console.log('مشكل فقاعدة البيانات:', e.message));