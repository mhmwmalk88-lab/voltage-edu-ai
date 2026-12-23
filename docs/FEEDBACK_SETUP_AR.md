# ربط زرار «رأيك» بإيميلك (مرة واحدة، مجاني)

التطبيق بيبعت كل رأي أو بلاغ خطأ كـ JSON لرابط إنت تحدده. أسهل طريقة مجانية: **Google Apps Script** بيحط الرسائل في Google Sheet ويبعتلك إيميل.

1. افتح https://sheets.google.com وأنشئ Sheet جديدة (اسمها مثلًا VOLTAGE Feedback).
2. من القايمة: **Extensions → Apps Script** وامسح الكود وحط ده (غيّر الإيميل):

```javascript
function doPost(e) {
  var data = {};
  try { data = JSON.parse(e.postData.contents || "{}"); } catch (err) {}
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  sheet.appendRow([new Date(), data.kind, data.rating, data.app_version, data.code, data.contact, data.message]);
  MailApp.sendEmail("YOUR_EMAIL@gmail.com", data.subject || "VOLTAGE feedback", data.message || "");
  return ContentService.createTextOutput(JSON.stringify({ok: true})).setMimeType(ContentService.MimeType.JSON);
}
```

3. اضغط **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
   وافق على الأذونات. هيديك رابط شكله `https://script.google.com/macros/s/.../exec`.
4. في GitHub: **Settings → Secrets and variables → Actions → Variables → New repository variable**
   - الاسم: `FEEDBACK_URL` والقيمة: الرابط اللي فات.
5. اعمل Release جديد (ارفع إصدار جديد). الرابط بيوصل لكل التطبيقات تلقائيًا عن طريق `update.json`، ومش محتاج تبني تاني لو غيّرت الرابط بعدين.

ملاحظات:
- حد الإيميلات اليومي لحسابات Gmail العادية بسيط (حوالي ١٠٠ رسالة يوميًا). الآراء بتتسجل في الـ Sheet دايمًا.
- بلاغات الأخطاء التلقائية («المستر تعبان») بتتبعت بنفس الطريقة بنوع `error`، ومتكررة الـ٥ دقايق بتتجمّع.
- بدائل جاهزة: Formspree أو Web3Forms (حط رابط الاستقبال في `FEEDBACK_URL` والمفتاح لو مطلوب في `FEEDBACK_KEY`).
- لو الرابط مش متحدد، الآراء بتتخزن جوه التطبيق وبتتبعت أول ما الرابط يتفعّل.
