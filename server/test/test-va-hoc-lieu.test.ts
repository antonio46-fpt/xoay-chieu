import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cauChuaTraLoi,
  cauHoiChoHocSinh,
  chamBaiTest,
  chuanHoaCauHoi,
  kiemTraDanhSachCauHoi,
  type CauHoiBaiTest
} from '../src/testLogic.ts';
import { duongDanAnToan, kiemTraHocLieu, kieuTepTheoChuKy } from '../src/hocLieu.ts';
import { TIEU_DE_COT_TEST_SHEET, taoDongTestSheet } from '../src/sheet/testColumns.ts';

function cauHoiMau(): CauHoiBaiTest[] {
  return [
    {
      id: 'c1',
      noiDung: 'Câu một',
      luaChon: [
        { khoa: 'A', nhan: 'Đáp án A' },
        { khoa: 'B', nhan: 'Đáp án B' }
      ],
      dapAnDung: 'A',
      giaiThich: 'Vì A đúng'
    },
    {
      id: 'c2',
      noiDung: 'Câu hai',
      luaChon: [
        { khoa: 'A', nhan: 'Lựa chọn A' },
        { khoa: 'B', nhan: 'Lựa chọn B' },
        { khoa: 'C', nhan: 'Lựa chọn C' }
      ],
      dapAnDung: 'C',
      giaiThich: ''
    }
  ];
}

test('kiểm tra câu hỏi phát hiện lỗi thường gặp', () => {
  assert.deepEqual(
    kiemTraDanhSachCauHoi([{ noiDung: 'Hợp lệ', luaChon: [{ khoa: 'A', nhan: 'a' }, { khoa: 'B', nhan: 'b' }], dapAnDung: 'B' }]),
    []
  );
  const trung = kiemTraDanhSachCauHoi([
    { noiDung: 'x', luaChon: [{ khoa: 'A', nhan: 'a' }, { khoa: 'a', nhan: 'b' }], dapAnDung: 'A' }
  ]);
  assert.ok(trung.some(l => l.includes('trùng')));
  const saiDapAn = kiemTraDanhSachCauHoi([
    { noiDung: 'x', luaChon: [{ khoa: 'A', nhan: 'a' }, { khoa: 'B', nhan: 'b' }], dapAnDung: 'C' }
  ]);
  assert.ok(saiDapAn.some(l => l.includes('đáp án đúng')));
  const thieuLuaChon = kiemTraDanhSachCauHoi([
    { noiDung: 'x', luaChon: [{ khoa: 'A', nhan: 'a' }], dapAnDung: 'A' }
  ]);
  assert.ok(thieuLuaChon.some(l => l.includes('ít nhất 2')));
});

test('chuẩn hoá câu hỏi sinh id, viết hoa khoá và đáp án', () => {
  const kq = chuanHoaCauHoi([
    { noiDung: '  Câu hỏi  ', luaChon: [{ khoa: 'a', nhan: ' Một ' }, { khoa: ' b ', nhan: 'Hai' }], dapAnDung: 'b', giaiThich: '  Vì vậy  ' }
  ]);
  assert.equal(kq.length, 1);
  assert.ok(typeof kq[0].id === 'string' && kq[0].id.length > 0);
  assert.equal(kq[0].noiDung, 'Câu hỏi');
  assert.deepEqual(kq[0].luaChon, [{ khoa: 'A', nhan: 'Một' }, { khoa: 'B', nhan: 'Hai' }]);
  assert.equal(kq[0].dapAnDung, 'B');
  assert.equal(kq[0].giaiThich, 'Vì vậy');

  const giuId = chuanHoaCauHoi([
    { id: '11111111-1111-4111-8111-111111111111', noiDung: 'x', luaChon: [{ khoa: 'A', nhan: 'a' }, { khoa: 'B', nhan: 'b' }], dapAnDung: 'A' }
  ]);
  assert.equal(giuId[0].id, '11111111-1111-4111-8111-111111111111');
});

test('phát hiện câu chưa trả lời hoặc chọn lựa chọn không tồn tại', () => {
  const cauHoi = cauHoiMau();
  assert.deepEqual(cauChuaTraLoi(cauHoi, { c1: 'A', c2: 'C' }), []);
  assert.deepEqual(cauChuaTraLoi(cauHoi, { c1: 'A' }), [2]);
  assert.deepEqual(cauChuaTraLoi(cauHoi, { c1: 'Z', c2: 'b' }), [1]);
});

test('chấm bài: đúng 1 điểm, trả chi tiết và không làm mất đáp án đã chọn', () => {
  const kq = chamBaiTest(cauHoiMau(), { c1: 'A', c2: 'b' });
  assert.equal(kq.diem, 1);
  assert.equal(kq.diemToiDa, 2);
  assert.equal(kq.soCauDung, 1);
  assert.equal(kq.tongSoCau, 2);
  assert.equal(kq.chiTiet[0].dung, true);
  assert.equal(kq.chiTiet[0].daChon, 'A');
  assert.equal(kq.chiTiet[0].dapAnDung, 'A');
  assert.equal(kq.chiTiet[0].giaiThich, 'Vì A đúng');
  assert.equal(kq.chiTiet[1].dung, false);
  assert.equal(kq.chiTiet[1].daChon, 'B');
  assert.equal(kq.chiTiet[1].dapAnDung, 'C');

  const khongChon = chamBaiTest(cauHoiMau(), {});
  assert.equal(khongChon.diem, 0);
  assert.equal(khongChon.chiTiet[1].daChon, null);
});

test('câu hỏi gửi học sinh không chứa đáp án đúng hay giải thích', () => {
  const choHs = cauHoiChoHocSinh(cauHoiMau());
  assert.equal(choHs[0].soThuTu, 1);
  assert.equal(choHs[0].luaChon.length, 2);
  assert.equal('dapAnDung' in choHs[0], false);
  assert.equal('giaiThich' in choHs[0], false);
  assert.equal(JSON.stringify(choHs).includes('Vì A đúng'), false);
});

test('đường dẫn học liệu chỉ nhận http(s) hoặc tệp nội bộ', () => {
  assert.equal(duongDanAnToan('https://drive.google.com/file/d/abc/view'), true);
  assert.equal(duongDanAnToan('http://example.com/a.pdf'), true);
  assert.equal(duongDanAnToan('/api/hoc-lieu/tep/11111111-1111-4111-8111-111111111111'), true);
  assert.equal(duongDanAnToan(''), true);
  assert.equal(duongDanAnToan('javascript:alert(1)'), false);
  assert.equal(duongDanAnToan('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(duongDanAnToan('//evil.example/x'), false);
  assert.equal(duongDanAnToan('/khac'), false);
});

test('kiểm tra nội dung học liệu theo danh mục', () => {
  const coBan = { tieuDe: 'T', moTa: '', anhBia: '', thuTu: 0, congKhai: true };
  assert.deepEqual(
    kiemTraHocLieu({ ...coBan, danhMuc: 'hoat_hinh', urlChinh: 'https://youtu.be/abc', noiDung: { trang: [] } }),
    []
  );
  assert.ok(kiemTraHocLieu({ ...coBan, danhMuc: 'hoat_hinh', urlChinh: '', noiDung: { trang: [] } }).length > 0);
  assert.ok(kiemTraHocLieu({ ...coBan, danhMuc: 'truyen_tranh', urlChinh: '', noiDung: { trang: [] } }).length > 0);
  assert.deepEqual(
    kiemTraHocLieu({
      ...coBan,
      danhMuc: 'truyen_tranh',
      urlChinh: '',
      noiDung: { trang: ['https://example.com/1.jpg'] }
    }),
    []
  );
  assert.deepEqual(
    kiemTraHocLieu({ ...coBan, danhMuc: 'so_tay', urlChinh: 'https://example.com/a.pdf', noiDung: { trang: [] } }),
    []
  );
  assert.deepEqual(
    kiemTraHocLieu({ ...coBan, danhMuc: 'game', urlChinh: 'https://game.example/x', noiDung: { trang: [] } }),
    []
  );
  const xau = kiemTraHocLieu({
    ...coBan,
    danhMuc: 'so_tay',
    urlChinh: 'javascript:alert(1)',
    noiDung: { trang: ['data:image/png;base64,abc'] }
  });
  assert.equal(xau.length, 2);
});

test('nhận diện tệp học liệu bằng chữ ký nhị phân', () => {
  assert.equal(kieuTepTheoChuKy(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
  assert.equal(kieuTepTheoChuKy(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])), 'image/png');
  assert.equal(kieuTepTheoChuKy(Buffer.from('RIFF0000WEBP', 'ascii')), 'image/webp');
  assert.equal(kieuTepTheoChuKy(Buffer.from('GIF89a', 'ascii')), 'image/gif');
  assert.equal(kieuTepTheoChuKy(Buffer.from('%PDF-1.7', 'ascii')), 'application/pdf');
  assert.equal(kieuTepTheoChuKy(Buffer.from('hello world', 'ascii')), null);
});

test('cột Sheet của Module Test đầy đủ và không có họ tên', () => {
  const batBuoc = ['Mã tự tạo', 'Lớp', 'Tên bài test', 'Điểm số', 'Thời gian nộp (giờ Việt Nam)', 'ID bài làm'];
  for (const cot of batBuoc) assert.ok(TIEU_DE_COT_TEST_SHEET.includes(cot), `thiếu cột ${cot}`);
  assert.ok(!TIEU_DE_COT_TEST_SHEET.some(c => c.toLowerCase().includes('họ tên')));
  assert.equal(new Set(TIEU_DE_COT_TEST_SHEET).size, TIEU_DE_COT_TEST_SHEET.length);
});

test('tạo dòng Sheet kết quả test đúng thứ tự và định dạng giờ Việt Nam', () => {
  const dong = taoDongTestSheet({
    id: '22222222-2222-4222-8222-222222222222',
    ma_hoc_sinh: 'HS-01',
    lop: '10A1',
    ten_bai_test: 'Kiểm tra tuần 1',
    diem: '3.00',
    diem_toi_da: 4,
    so_cau_dung: 3,
    tong_so_cau: 4,
    thoi_gian_nop: new Date('2026-12-14T03:15:30Z'),
    thoi_gian_lam_giay: 420
  });
  assert.equal(dong.length, TIEU_DE_COT_TEST_SHEET.length);
  const lay = (ten: string): string => dong[TIEU_DE_COT_TEST_SHEET.indexOf(ten)];
  assert.equal(lay('Mã tự tạo'), 'HS-01');
  assert.equal(lay('Lớp'), '10A1');
  assert.equal(lay('Tên bài test'), 'Kiểm tra tuần 1');
  assert.equal(lay('Điểm số'), '3/4');
  assert.equal(lay('Thời gian nộp (giờ Việt Nam)'), '14/12/2026 10:15:30');
  assert.equal(lay('Thời gian làm (giây)'), '420');
  assert.equal(lay('ID bài làm'), '22222222-2222-4222-8222-222222222222');
});
