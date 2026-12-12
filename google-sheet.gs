/*
  ربط فورم تأكيد الحضور بـ Google Sheets
  ----------------------------------------
  1) افتح Google Sheet جديد (sheets.new) وسمّه مثلاً "حضور حنة سلمى".
  2) من القائمة: Extensions (الإضافات) ← Apps Script.
  3) امسح الكود الموجود والصق هذا الملف كاملاً، ثم احفظ (Ctrl+S).
  4) Deploy (نشر) ← New deployment (نشر جديد) ← اختر النوع: Web app
       - Execute as (التنفيذ باسم):  Me (أنا)
       - Who has access (من يمكنه الوصول):  Anyone (أي شخص)
     اضغط Deploy ووافق على الصلاحيات (Advanced ← Go to project ← Allow).
  5) انسخ رابط Web app (ينتهي بـ /exec) والصقه في index.html هنا:
       var SHEET_URL = 'https://script.google.com/macros/s/XXXX/exec';

  ملاحظات:
  - الردود تنزل في ورقة اسمها "الردود" (تنشأ تلقائياً).
  - الأمنيات المعروضة بالصفحة تُقرأ من نفس الورقة. لإخفاء أمنية: اكتب "لا" في عمود "عرض".
  - إذا عدّلت الكود لاحقاً: Deploy ← Manage deployments ← ✏️ ← Version: New version ← Deploy
    (حتى يبقى نفس الرابط).
*/

var SHEET_NAME = 'الردود';
var HEADERS = ['التاريخ', 'الاسم', 'الحضور', 'عدد المرافقين', 'الرسالة', 'عرض'];

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setRightToLeft(true);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#1f4a37').setFontColor('#ecd49a');
  }
  return sh;
}

function clean_(v, max) {
  v = String(v == null ? '' : v).trim().slice(0, max);
  // stop a value from being read as a formula by the sheet
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

// يستقبل الرد من الفورم
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var p = e.parameter || {};
    var name = clean_(p.name, 60);
    if (!name) return json_({ ok: false });
    var guests = Math.max(0, Math.min(10, parseInt(p.guests, 10) || 0));
    sheet_().appendRow([new Date(), name, clean_(p.attendance, 20), guests, clean_(p.message, 300), 'نعم']);
    return json_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// يرجّع الأمنيات (الأحدث أولاً) لعرضها بالصفحة
function doGet() {
  var rows = sheet_().getDataRange().getValues().slice(1);
  var out = rows
    .filter(function (r) { return r[4] && String(r[5]).trim() !== 'لا'; })
    .map(function (r) { return { name: String(r[1]).replace(/^'/, ''), message: String(r[4]).replace(/^'/, '') }; })
    .reverse()
    .slice(0, 50);
  return json_(out);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
