import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  kiemTraBaiNangCao,
  mucGoiYToiDa,
  type BaiNangCao
} from '../src/nangCao.ts';
import { TIEU_DE_COT_SHEET, dinhDangGioVietNam, taoDongSheet, type HangNopSheet } from '../src/sheet/columns.ts';
import { kiemKyTaiLieu, kyTaiLieu } from '../src/security/media.ts';

function baiTuan(tuan: number): BaiNangCao {
  return {
    tuan,
    thu_lam: 'Em đã thử kể lại bằng lời của mình cho bạn nghe',
    goi_y_muc: 0,
    truc_muc_tieu: 'Kể lại bài học bằng lời của mình',
    truc_tro_ngai: 'Hay quên ý giữa chừng',
    truc_ke_hoach: 'Nếu bí quá năm phút, thì em sẽ vẽ sơ đồ',
    doi_cach_lam: false,
    nghi_vap: 'Em quên mất bước ở giữa',
    nghi_vi_sao: 'Chưa hiểu',
    nghi_lan_sau: 'Nếu gặp lại, thì em sẽ chia nhỏ từng bước',
    cau_hoi_tu_dat: tuan >= 3 ? 'Làm sao để nhớ lâu hơn?' : null,
    noi_giong_nhau: 'Giống cách em kể chuyện cho em nghe',
    noi_nguyen_li: 'Hiểu là giải thích lại được',
    noi_dung_khac: 'Dùng khi thuyết trình môn khác',
    chia_se_hoi: 'Bạn có hiểu phần này không?',
    chia_se_nhan: 'Bạn góp ý phần mở đầu còn rối',
    chia_se_sua: 'Em sửa lại phần mở đầu cho gọn'
  };
}

test('giới hạn mức gợi ý theo tuần', () => {
  assert.equal(mucGoiYToiDa(1), 2);
  assert.equal(mucGoiYToiDa(2), 2);
  assert.equal(mucGoiYToiDa(3), 3);
  assert.equal(mucGoiYToiDa(4), 3);
});

test('bài chế độ N hợp lệ qua các tuần', () => {
  for (const tuan of [1, 2, 3, 4]) {
    const bai = baiTuan(tuan);
    if (tuan === 4) {
      bai.ban_1_van_ban = 'Bản nháp đầu tiên';
      bai.ban_2_van_ban = 'Bản đã sửa sau góp ý';
    }
    assert.deepEqual(kiemTraBaiNangCao(bai), [], `tuần ${tuan} phải hợp lệ`);
  }
});

test('gợi ý tuần 1–2 không quá Mức 2, tuần 3–4 không quá Mức 3', () => {
  const tuan2 = { ...baiTuan(2), goi_y_muc: 3 };
  assert.ok(kiemTraBaiNangCao(tuan2).some(l => l.includes('Mức gợi ý')));
  const tuan3 = { ...baiTuan(3), goi_y_muc: 3 };
  assert.deepEqual(kiemTraBaiNangCao(tuan3), []);
  const tuan4 = { ...baiTuan(4), goi_y_muc: 3, ban_1_van_ban: 'a', ban_2_van_ban: 'b' };
  assert.deepEqual(kiemTraBaiNangCao(tuan4), []);
});

test('chưa đủ nội dung ô Thử thì không mở được gợi ý', () => {
  const bai = { ...baiTuan(1), thu_lam: 'ngắn quá', goi_y_muc: 1 };
  const loi = kiemTraBaiNangCao(bai);
  assert.ok(loi.some(l => l.includes('Em đã thử gì')));
  assert.ok(loi.some(l => l.includes('Chưa thể ghi nhận gợi ý')));
});

test('tuần 3–4 bắt buộc có câu hỏi tự đặt', () => {
  const bai = { ...baiTuan(3), cau_hoi_tu_dat: '' };
  assert.ok(kiemTraBaiNangCao(bai).some(l => l.includes('Em tự đặt một câu hỏi')));
});

test('Đổi cách làm phải trả lời và nêu lý do', () => {
  const bai = { ...baiTuan(1), doi_cach_lam: true, doi_cach_tra_loi: '', doi_cach_ly_do: '' };
  const loi = kiemTraBaiNangCao(bai);
  assert.equal(loi.filter(l => l.startsWith('Đổi cách làm')).length, 2);

  const du = {
    ...baiTuan(1),
    doi_cach_lam: true,
    doi_cach_tra_loi: 'Có',
    doi_cach_ly_do: 'Vì bạn nghe dễ hiểu hơn'
  };
  assert.deepEqual(kiemTraBaiNangCao(du), []);
});

test('tuần 4 cần Bản 1 và Bản 2 (văn bản hoặc ảnh)', () => {
  const thieu = baiTuan(4);
  const loi = kiemTraBaiNangCao(thieu);
  assert.equal(loi.filter(l => l.includes('Bản')).length, 2);

  const coAnh = {
    ...baiTuan(4),
    ban_1_anh: '11111111-1111-4111-8111-111111111111',
    ban_2_van_ban: 'Bản hai'
  };
  assert.deepEqual(kiemTraBaiNangCao(coAnh), []);
});

test('bài tuần 1 không đòi câu hỏi tự đặt nhưng bỏ trống thì vẫn ổn', () => {
  const bai = { ...baiTuan(1), cau_hoi_tu_dat: null };
  assert.deepEqual(kiemTraBaiNangCao(bai), []);
});

test('danh sách cột Sheet có đủ cột bắt buộc và không có cột họ tên', () => {
  const batBuoc = [
    'Mã tự tạo',
    'Lớp',
    'Chế độ',
    'Tuần',
    'Buổi',
    'Thời gian (giờ Việt Nam)',
    'Thẻ trục - Mục tiêu',
    'Thẻ trục - Trở ngại',
    'Thẻ trục - Kế hoạch Nếu... thì em sẽ...',
    'Thử - Em đã thử gì?',
    'Nghĩ - Vấp ở đâu',
    'Nghĩ - Vì sao',
    'Nghĩ - Lần sau Nếu... thì em sẽ...',
    'Em tự đặt một câu hỏi',
    'Nói - Giống nhau ở đâu?',
    'Nói - Nguyên lí là gì?',
    'Nói - Dùng được ở đâu khác?',
    'Chia sẻ - Câu em hỏi bạn',
    'Chia sẻ - Góp ý em nhận được',
    'Chia sẻ - Em đã sửa chỗ nào',
    'Bản 1 - Nội dung',
    'Bản 1 - Link ảnh',
    'Bản 2 - Nội dung',
    'Bản 2 - Link ảnh',
    'Mức gợi ý đã mở',
    'ID nộp'
  ];
  for (const cot of batBuoc) assert.ok(TIEU_DE_COT_SHEET.includes(cot), `thiếu cột ${cot}`);
  assert.ok(!TIEU_DE_COT_SHEET.some(c => c.toLowerCase().includes('họ tên')));
  assert.equal(new Set(TIEU_DE_COT_SHEET).size, TIEU_DE_COT_SHEET.length, 'tên cột không trùng');
});

function hangMau(): HangNopSheet {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    che_do: 'N',
    tuan: 4,
    buoi: '4',
    nhan_luc: new Date('2026-12-14T03:15:30Z'),
    ma_hoc_sinh: 'HS-TU-TAO-01',
    ma_lop: 'N-10A1',
    thu_lam: 'Em đã thử kể lại cho bạn nghe',
    goi_y_muc: 3,
    truc_muc_tieu: 'Mục tiêu',
    truc_tro_ngai: 'Trở ngại',
    truc_ke_hoach: 'Nếu... thì...',
    doi_cach_lam: true,
    doi_cach_tra_loi: 'Có',
    doi_cach_ly_do: 'Vì rõ hơn',
    nghi_vap: 'Vấp ở giữa',
    nghi_vi_sao: 'Khác',
    nghi_vi_sao_khac: 'Do mất tập trung',
    nghi_lan_sau: 'Lần sau sẽ vẽ sơ đồ',
    cau_hoi_tu_dat: 'Làm sao nhớ lâu?',
    noi_giong_nhau: 'Giống nhau',
    noi_nguyen_li: 'Nguyên lí',
    noi_dung_khac: 'Đâu khác',
    chia_se_hoi: 'Hỏi bạn',
    chia_se_nhan: 'Nhận góp ý',
    chia_se_sua: 'Đã sửa',
    ban_1_van_ban: 'Bản 1',
    ban_1_anh_id: null,
    ban_2_van_ban: null,
    ban_2_anh_id: '44444444-4444-4444-8444-444444444444',
    nghi_1: null,
    nghi_2: null,
    nghi_3: null,
    noi: null,
    dang_san_pham: null,
    san_pham: null,
    chia_se: null,
    tu_danh_gia: null,
    phe: null,
    doi_hay_giu: null,
    kiem_soat: null,
    ngoai_kiem_soat: null,
    bat_dau: null,
    thoi_luong_giay: null
  };
}

test('dòng Sheet đúng thứ tự cột và chứa giá trị chế độ N', () => {
  const dong = taoDongSheet(hangMau(), 'https://xoaychieu.ducdz.top', 'bi-mat-test');
  assert.equal(dong.length, TIEU_DE_COT_SHEET.length);

  const lay = (ten: string): string => dong[TIEU_DE_COT_SHEET.indexOf(ten)];
  assert.equal(lay('Mã tự tạo'), 'HS-TU-TAO-01');
  assert.equal(lay('Lớp'), 'N-10A1');
  assert.equal(lay('Chế độ'), 'N');
  assert.equal(lay('Tuần'), '4');
  assert.equal(lay('Buổi'), '4');
  assert.equal(lay('Thời gian (giờ Việt Nam)'), '14/12/2026 10:15:30');
  assert.equal(lay('Mức gợi ý đã mở'), '3');
  assert.equal(lay('Đổi cách làm'), 'Có');
  assert.equal(lay('Nghĩ - Vì sao'), 'Khác');
  assert.equal(lay('ID nộp'), '33333333-3333-4333-8333-333333333333');
  assert.equal(lay('Bản 1 - Nội dung'), 'Bản 1');

  // Link ảnh có chữ ký đúng, không lộ id trần.
  const link = lay('Bản 2 - Link ảnh');
  assert.ok(link.startsWith('https://xoaychieu.ducdz.top/api/tai-lieu/44444444-4444-4444-8444-444444444444?k='));
  assert.equal(lay('Bản 1 - Link ảnh'), '');
});

test('bài chế độ G để trống các cột nâng cấp', () => {
  const hang: HangNopSheet = {
    ...hangMau(),
    che_do: 'G',
    goi_y_muc: 0,
    truc_muc_tieu: null,
    truc_tro_ngai: null,
    truc_ke_hoach: null,
    doi_cach_lam: false,
    doi_cach_tra_loi: null,
    doi_cach_ly_do: null,
    nghi_vap: null,
    nghi_vi_sao: null,
    nghi_vi_sao_khac: null,
    nghi_lan_sau: null,
    cau_hoi_tu_dat: null,
    noi_giong_nhau: null,
    noi_nguyen_li: null,
    noi_dung_khac: null,
    chia_se_hoi: null,
    chia_se_nhan: null,
    chia_se_sua: null,
    ban_1_van_ban: null,
    ban_1_anh_id: null,
    ban_2_van_ban: null,
    ban_2_anh_id: null,
    nghi_1: 'Câu trả lời 1',
    noi: 'Liên hệ',
    san_pham: 'Sản phẩm',
    chia_se: 'Chia sẻ',
    thu_lam: 'Đã thử'
  };
  const dong = taoDongSheet(hang, 'https://xoaychieu.ducdz.top', 'bi-mat-test');
  const lay = (ten: string): string => dong[TIEU_DE_COT_SHEET.indexOf(ten)];
  assert.equal(lay('Chế độ'), 'G');
  assert.equal(lay('Thử - Em đã thử gì?'), 'Đã thử');
  assert.equal(lay('Đổi cách làm'), '');
  assert.equal(lay('Nghĩ - Vấp ở đâu'), '');
  assert.equal(lay('Mức gợi ý đã mở'), '0');
  assert.equal(lay('G - Nghi 1'), 'Câu trả lời 1');
  assert.equal(lay('G - Sản phẩm'), 'Sản phẩm');
});

test('định dạng giờ Việt Nam qua mốc nửa đêm', () => {
  assert.equal(dinhDangGioVietNam(new Date('2026-12-31T17:00:05Z')), '01/01/2027 00:00:05');
});

test('chữ ký link ảnh chỉ đúng với đúng id và bí mật', () => {
  const id = '44444444-4444-4444-8444-444444444444';
  const ky = kyTaiLieu(id, 'bi-mat-test');
  assert.equal(kiemKyTaiLieu(id, ky, 'bi-mat-test'), true);
  assert.equal(kiemKyTaiLieu(id, ky, 'bi-mat-khac'), false);
  assert.equal(kiemKyTaiLieu(id, ky.slice(0, -1), 'bi-mat-test'), false);
  assert.equal(kiemKyTaiLieu(id, undefined, 'bi-mat-test'), false);
});
