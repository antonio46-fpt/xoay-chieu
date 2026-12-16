import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  kiemTraBaiNangCao,
  mucGoiYToiDa,
  type BaiNangCao
} from '../src/nangCao.ts';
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
