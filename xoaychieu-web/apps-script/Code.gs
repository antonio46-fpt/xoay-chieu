/**
 * XOAY CHIỀU – Máy nhận phiếu khảo sát (Google Apps Script)
 * ------------------------------------------------------------------
 * ĐÂY LÀ DỰ ÁN APPS SCRIPT MỚI, TÁCH RIÊNG – KHÔNG đụng tới ứng dụng
 * Nhật ký phản tư đang chạy và cơ sở dữ liệu của nhật ký.
 *
 * Cách dùng (xem chi tiết trong HUONG-DAN-TRIEN-KHAI.md, Bước 6):
 *  1. Tạo một Google Sheet mới tên "Xoay Chieu - Khao sat".
 *  2. Tiện ích mở rộng → Apps Script → dán toàn bộ tệp này → Lưu.
 *  3. Triển khai → Tùy chọn triển khai mới → Ứng dụng web
 *     - Thực thi dưới dạng: Tôi
 *     - Người có quyền truy cập: Bất kỳ ai
 *  4. Sao chép URL /exec, dán vào surveyEndpoint trong data/config.js.
 *
 * Phân quyền: học sinh CHỈ GỬI được phiếu (thêm dòng). Không ai đọc được
 * dữ liệu qua địa chỉ này. Chỉ chủ Google Sheet mới xem / tải dữ liệu.
 * Không có mật khẩu hay khóa bí mật nào nằm trong mã nguồn website.
 */
var SHEET_NAME = 'Phieu';
var HEADERS = ['ts_server', 'ts_client', 'code', 'round', 'group', 'cls', 'mode']
  .concat(Array.from({ length: 16 }, function (_, i) { return 'q' + (i + 1); }));

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var d = JSON.parse(e.postData.contents);
    // Kiểm tra dữ liệu đầu vào
    var code = String(d.code || '').toUpperCase().replace(/[^A-Z0-9._-]/g, '').slice(0, 24);
    var round = /^L[123]$/.test(d.round) ? d.round : '';
    var group = /^(TN|DC)$/.test(d.group) ? d.group : '';
    var a = Array.isArray(d.a) ? d.a.slice(0, 16).map(function (v) { v = Number(v); return v >= 1 && v <= 5 ? v : ''; }) : [];
    if (!code || !round || !group || a.length !== 16) return out({ ok: false, error: 'invalid' });
    if (d.mode !== 'official') return out({ ok: false, error: 'demo-not-stored' });
    var sh = sheet();
    sh.appendRow([new Date(), String(d.ts || '').slice(0, 30), code, round, group, String(d.cls || '').slice(0, 10), 'official'].concat(a));
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: 'server' });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return out({ ok: true, service: 'Xoay Chieu survey receiver' });
}

function sheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) sh.appendRow(HEADERS);
  return sh;
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
