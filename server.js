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

app.post('/api/login', async (req, res) => {
  const { user = '', pass = '' } = req.body;
  if (Date.now() < blocage) return res.status(429).json({ erreur: 'تسنى دقيقة وعاود' });
  const nom = String(user).trim().toLowerCase();
  if ((nom === 'aboubaker' || nom === EMAIL.toLowerCase()) && await bonPass(String(pass))) {
    essais = 0;
    return res.json({});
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