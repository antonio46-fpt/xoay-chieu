import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BaiHocLieuSchema,
  DU_LIEU_HOC_LIEU_NHAT_KY,
  hienThiTraLoi,
  kiemTraBaiHocLieu,
  layThongTinHocLieu,
  luaChonDoiY,
  nhanDiemMucHocLieu,
  nhanTrangThaiHocLieu,
  tenBoDayDu,
  tenDayDuHocLieu
} from '../src/hocLieuNhatKy.ts';
import { quaHanNopMoi } from '../src/hocLieuHan.ts';

test('gói Học liệu Nhật ký: đủ 32 trạm, 11 đối thoại, lời mở đầu và 13 phiếu buổi', () => {
  const d = DU_LIEU_HOC_LIEU_NHAT_KY;
  assert.equal(d['32-tram'].length, 32);
  assert.equal(d['doi-thoai-co-tich'].length, 11);
  assert.equal(d.buoi.length, 13);
  assert.equal(d.buoi.filter(b => b.buoi === 5).length, 7);
  assert.equal(d.buoi.filter(b => b.buoi === 6).length, 6);
  assert.equal(d['doi-thoai-loi-mo-dau'].cauHoiDinhHuong?.cauHoi?.length, 4);
  assert.equal(d['doi-thoai-loi-mo-dau'].id, 'doi-thoai-00-loi-mo-dau');

  const ids = new Set<string>();
  let soCau = 0;
  for (const key of ['32-tram', 'doi-thoai-co-tich'] as const) {
    for (const it of d[key]) {
      assert.equal(ids.has(it.id), false, `trùng id ${it.id}`);
      ids.add(it.id);
      const tt = layThongTinHocLieu(it.id);
      assert.ok(tt, `không tìm thấy ${it.id}`);
      assert.equal(tt.cauHoiTheoSo.size, it.cauHoi.length);
      for (const q of it.cauHoi) {
        assert.equal(tt.cauHoiTheoSo.has(q.so), true);
        soCau++;
      }
    }
  }
  for (const b of d.buoi) {
    assert.equal(ids.has(b.id), false, `trùng id ${b.id}`);
    ids.add(b.id);
    const tt = layThongTinHocLieu(b.id);
    assert.ok(tt);
    assert.equal(tt.buoi, b.buoi);
    for (const q of b.cauHoi) {
      assert.equal(tt.cauHoiTheoSo.has(q.so), true);
      soCau++;
    }
  }
  assert.equal(soCau, 209);
  assert.equal(d['doi-thoai-co-tich'].every(x => x.phim?.dongHienThi && x.truyenGoc?.dongHienThi && x.truyenGocKe && x.phimDaDoi), true);
});

test('kiểm tra bài học liệu: câu tự luận, chọn một, chọn nhiều và dữ liệu sai', () => {
  const ok1 = kiemTraBaiHocLieu('tram-01', [
    { soCau: 1, noiDungTraLoi: '  Nghịch lí giữa tiện lợi và trưởng thành.  ', luaChon: [] },
    { soCau: 2, noiDungTraLoi: 'Dòng 1\r\nDòng 2', luaChon: [] }
  ]);
  assert.equal(ok1.ok, true);
  if (ok1.ok) {
    assert.equal(ok1.cau[0].noiDungTraLoi, 'Nghịch lí giữa tiện lợi và trưởng thành.');
    assert.equal(ok1.cau[1].noiDungTraLoi, 'Dòng 1\nDòng 2');
  }

  // Câu chọn 1 mức (Buổi 6, câu 1) chỉ được chọn 1.
  const chonMot = kiemTraBaiHocLieu('buoi-06-doc-sau-1', [
    { soCau: 1, noiDungTraLoi: 'Đề hỏi về việc hỏi.', luaChon: ['hiểu ngay'] }
  ]);
  assert.equal(chonMot.ok, true);
  const chonHai = kiemTraBaiHocLieu('buoi-06-doc-sau-1', [
    { soCau: 1, noiDungTraLoi: '', luaChon: ['hiểu ngay', 'hơi bí'] }
  ]);
  assert.equal(chonHai.ok, false);

  // Câu chọn nhiều (Buổi 5, câu 4) được chọn nhiều ý.
  const chonNhieu = kiemTraBaiHocLieu('buoi-05-ban-tron-1', [
    {
      soCau: 4,
      noiDungTraLoi: '',
      luaChon: ['Mình nêu được lí do mạnh nhất của họ, không chỉ lí do yếu nhất.', 'Mình không dùng từ chê bai hay giễu cợt.']
    }
  ]);
  assert.equal(chonNhieu.ok, true);

  // Lựa chọn không nằm trong danh sách, câu không tồn tại, học liệu lạ, trùng câu, bài rỗng.
  assert.equal(kiemTraBaiHocLieu('buoi-06-doc-sau-1', [{ soCau: 1, noiDungTraLoi: '', luaChon: ['giữ ý ban đầu'] }]).ok, false);
  assert.equal(kiemTraBaiHocLieu('tram-01', [{ soCau: 3, noiDungTraLoi: 'x', luaChon: [] }]).ok, false);
  assert.equal(kiemTraBaiHocLieu('khong-ton-tai', [{ soCau: 1, noiDungTraLoi: 'x', luaChon: [] }]).ok, false);
  assert.equal(
    kiemTraBaiHocLieu('tram-01', [
      { soCau: 1, noiDungTraLoi: 'a', luaChon: [] },
      { soCau: 1, noiDungTraLoi: 'b', luaChon: [] }
    ]).ok,
    false
  );
  assert.equal(kiemTraBaiHocLieu('tram-01', [{ soCau: 1, noiDungTraLoi: '   ', luaChon: [] }]).ok, false);
});

test('schema bài học liệu: trạng thái và giới hạn dữ liệu', () => {
  const hopLe = BaiHocLieuSchema.safeParse({
    idHocLieu: 'tram-01',
    trangThai: 'nhap',
    cauTraLoi: [{ soCau: 1, noiDungTraLoi: 'x', luaChon: [] }]
  });
  assert.equal(hopLe.success, true);
  assert.equal(BaiHocLieuSchema.safeParse({ idHocLieu: 'tram-01', trangThai: 'khac', cauTraLoi: [{ soCau: 1, noiDungTraLoi: 'x', luaChon: [] }] }).success, false);
  assert.equal(BaiHocLieuSchema.safeParse({ idHocLieu: 'tram-01', trangThai: 'nop', cauTraLoi: [] }).success, false);
  assert.equal(
    BaiHocLieuSchema.safeParse({ idHocLieu: 'tram-01', trangThai: 'nop', cauTraLoi: [{ soCau: 1, noiDungTraLoi: 'x'.repeat(30001), luaChon: [] }] }).success,
    false
  );
});

test('hiển thị bài học liệu cho hành trình / CSV', () => {
  const tram = layThongTinHocLieu('tram-01');
  const buoi = layThongTinHocLieu('buoi-05-ban-tron-1');
  const dt = layThongTinHocLieu('doi-thoai-01');
  assert.ok(tram && buoi && dt);
  assert.equal(tenDayDuHocLieu(tram), 'Trạm 1: Cây bút tự viết');
  assert.equal(tenDayDuHocLieu(dt), 'Đối thoại 1: Tiên hắc ám (Maleficent)');
  assert.match(tenDayDuHocLieu(buoi), /Khi máy trả lời được mọi thứ/);
  assert.equal(tenBoDayDu(buoi), 'Học liệu các buổi học · Buổi 5');

  assert.equal(hienThiTraLoi('Em nghĩ vậy.', ['đổi một phần']), 'Đã chọn: đổi một phần\nEm nghĩ vậy.');
  assert.equal(hienThiTraLoi('', ['đổi hẳn']), 'Đã chọn: đổi hẳn');
  assert.equal(hienThiTraLoi('  chỉ có chữ  ', []), 'chỉ có chữ');

  assert.equal(luaChonDoiY(['giữ ý ban đầu']), false);
  assert.equal(luaChonDoiY(['vẫn giữ']), false);
  assert.equal(luaChonDoiY(['đổi một phần']), true);
  assert.equal(luaChonDoiY(['đổi hẳn']), true);
  assert.equal(luaChonDoiY(null), false);

  assert.equal(nhanTrangThaiHocLieu('nop'), 'Đã nộp');
  assert.equal(nhanTrangThaiHocLieu('nhap'), 'Bản nháp');
  assert.equal(nhanDiemMucHocLieu(null), 'Chưa chấm');
  assert.match(nhanDiemMucHocLieu(1), /Mức 1/);
  assert.match(nhanDiemMucHocLieu(2), /Mức 2/);
  assert.match(nhanDiemMucHocLieu(3), /Mức 3/);
});

test('hạn nộp mới: mặc định 09/01/2027, bỏ qua khóa khi NODE_ENV=test không đặt biến', () => {
  assert.equal(quaHanNopMoi({ NODE_ENV: 'test' }), false);
  assert.equal(quaHanNopMoi({ NODE_ENV: 'test', HAN_NOP_MOI: '2020-01-01T00:00:00+07:00' }), true);
  assert.equal(quaHanNopMoi({ NODE_ENV: 'production', HAN_NOP_MOI: '2999-01-01T00:00:00+07:00' }), false);
  assert.equal(quaHanNopMoi({ NODE_ENV: 'production', HAN_NOP_MOI: '2020-01-01T00:00:00+07:00' }), true);
});
