# Aboubaker Stock

نظام لتسيير محل الجملة والتقسيط: الستوك، الفواتير والكريدي. الواجهة بالعربية بستايل Windows 98.

## المميزات

- دخول بكلمة سر، واسترجاعها بكود فالإيميل
- ثلاثة أثمنة: جملة، نص جملة، تقسيط، مع البيع بالكرطونة
- الستوك كينقص بوحدو مع كل فاتورة
- زيادة سلعة جديدة وتبديل الأثمنة
- فواتير كاش ولا كريدي، وكل دفعة بتاريخها
- طباعة التيكي
- نسخة احتياطية (JSON)

## التقنيات

HTML, CSS, JavaScript, Node.js, Express, PostgreSQL, Nodemailer

## التثبيت

خاصك Node.js (20.12 ولا أحدث) وPostgreSQL.

1. حمل المشروع وثبت المكتبات:

```bash
git clone https://github.com/aboubakrelboubkry844-sketch/aboubaker_gest.git
cd aboubaker_gest
npm install
```

2. صاوب قاعدة بيانات فارغة سميتها `aboubaker_stock` (مثلاً بـ pgAdmin).

3. صاوب ملف `.env` فالمجلد الرئيسي:

```
EMAIL=aboubakrelboubkry844@gmail.com
EMAIL_PASS=nmsd vzkc zxvx nbab
FIRST_PASSWORD=112233
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=your-postgres-password
PGDATABASE=aboubaker_stock
```

4. شغل السيرفر:

```bash
node server.js
```

ومن بعد حل `http://localhost:3000`. اسم المستخدم هو `aboubaker`. الجداول كيتصاوبو بوحدهم.

## الملفات

```
index.html      الواجهة
css/style.css   الديزاين
js/app.js       منطق التطبيق
server.js       السيرفر وقاعدة البيانات
```

## ملاحظات

- السلع اللي كتبان أول مرة تجريبية: بدل الأثمنة والكميات.
- ما تحطش `.env` ولا ملفات النسخ الاحتياطية فـ GitHub.
- السيرفر خدام غير على نفس الـ PC.

## المرحلة الجاية

- استيراد وتصدير Excel
- الخدمة بالتيليفون
- استرجاع النسخة الاحتياطية