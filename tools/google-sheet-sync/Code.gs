/**
 * Xoay Chiều — Apps Script nhận từng dòng bài nộp từ máy chủ và append vào
 * Google Sheet.
 *
 * Cách dùng (chi tiết trong README.md cùng thư mục):
 *   1. Tạo một Google Sheet mới (hoặc dùng Sheet đã có, nên là tab trống).
 *   2. script.google.com → dự án mới → dán tệp này vào Code.gs.
 *   3. Cài đặt dự án → Thuộc tính script, thêm:
 *        SYNC_SECRET = <một chuỗi bí mật dài>
 *        SHEET_ID    = <id của Google Sheet>
 *        SHEET_NAME  = BaiNop   (tuỳ chọn, mặc định BaiNop)
 *   4. Triển khai → Triển khai mới → Loại: Ứng dụng web
 *        Thực thi với tư cách: Tôi
 *        Ai có quyền truy cập: Bất kỳ ai
 *   5. Đặt URL /exec vào SHEET_SYNC_URL và SYNC_SECRET vào SHEET_SYNC_SECRET
 *      trong biến môi trường của máy chủ.
 *
 * Mỗi lần gọi chỉ thêm MỘT dòng. LockService bảo đảm nhiều học sinh nộp cùng
 * lúc không ghi đè nhau; cột "ID nộp" (hoặc "ID bài làm" của Module Test) ở
 * cột cuối bảo đảm thử lại không ghi trùng. Không có cột họ tên.
 *
 * Phân tab: thân yêu cầu có thể gửi `tab: "BaiTest"` để ghi vào tab riêng.
 * Không gửi `tab` thì dùng SHEET_NAME như cũ (mặc định BaiNop), nên luồng
 * Nhật ký 4 tuần đang chạy không bị ảnh hưởng. Mỗi tab tự tạo hàng tiêu đề
 * theo đúng bộ cột gửi kèm; nếu tiêu đề tab khác bộ cột sẽ báo lỗi để tránh
 * ghi lệch cột.
 */

function doPost(e) {
  try {
    const props = PropertiesService.getScriptProperties();
    const secret = props.getProperty('SYNC_SECRET') || '';
    if (!secret) return tra({ ok: false, loi: 'Chưa đặt SYNC_SECRET trong Thuộc tính script.' });

    let body = {};
    try {
      body = JSON.parse(e.postData && e.postData.contents ? e.postData.contents : '{}');
    } catch (err) {
      return tra({ ok: false, loi: 'Thân yêu cầu không phải JSON.' });
    }

    if (String(body.secret || '') !== secret) return tra({ ok: false, loi: 'Sai chữ ký chia sẻ.' });

    const id = String(body.id || '');
    const tieuDe = Array.isArray(body.tieuDe) ? body.tieuDe.map(String) : [];
    const dong = Array.isArray(body.dong) ? body.dong.map(String) : [];
    if (!id || tieuDe.length === 0 || dong.length !== tieuDe.length) {
      return tra({ ok: false, loi: 'Dữ liệu dòng không hợp lệ.' });
    }

    // Chặn chèn công thức: ô bắt đầu bằng = + - @ được ghi thành văn bản thuần.
    const dongAnToan = dong.map(v => (/^[=+\-@]/.test(v) ? "'" + v : v));

    const sheetId = props.getProperty('SHEET_ID') || '';
    const ss = sheetId ? SpreadsheetApp.openById(sheetId) : SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return tra({ ok: false, loi: 'Chưa đặt SHEET_ID trong Thuộc tính script.' });

    const tenTab =
      (body.tab ? String(body.tab) : props.getProperty('SHEET_NAME') || 'BaiNop')
        .replace(/[\\/?*\[\]:]/g, '')
        .trim()
        .slice(0, 60) || 'BaiNop';

    // Khoá toàn script: các yêu cầu đến đồng thời xếp hàng, chỉ một lượt ghi.
    const lock = LockService.getScriptLock();
    lock.waitLock(25000);
    try {
      let sheet = ss.getSheetByName(tenTab);
      if (!sheet) sheet = ss.insertSheet(tenTab);

      if (sheet.getLastRow() === 0) {
        sheet.getRange(1, 1, 1, tieuDe.length).setValues([tieuDe]);
        sheet.getRange(1, 1, 1, tieuDe.length).setFontWeight('bold');
        sheet.setFrozenRows(1);
      } else {
        const hangTieuDe = sheet.getRange(1, 1, 1, tieuDe.length).getValues()[0].map(String);
        if (hangTieuDe.join('\u0001') !== tieuDe.join('\u0001')) {
          return tra({
            ok: false,
            loi: 'Hàng tiêu đề của tab không khớp. Hãy tạo tab trống mới hoặc kiểm tra lại tên tab.'
          });
        }
      }

      // Chống ghi trùng: tìm cột "ID nộp" (Nhật ký) hoặc "ID bài làm" (Test).
      const tieuDeDayDu = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
      const cotId = tieuDeDayDu.findIndex(h => h === 'ID nộp' || h === 'ID bài làm') + 1;
      if (cotId > 0 && sheet.getLastRow() > 1) {
        const ids = sheet.getRange(2, cotId, sheet.getLastRow() - 1, 1).getValues().map(r => String(r[0]));
        if (ids.indexOf(id) !== -1) return tra({ ok: true, boQua: 'da_co' });
      }

      sheet.appendRow(dongAnToan);
      return tra({ ok: true, dong: sheet.getLastRow() });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return tra({ ok: false, loi: String(err) });
  }
}

function tra(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
