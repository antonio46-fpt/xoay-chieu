import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BaiTranhBienSchema,
  COT_CSV_TRA_LOI,
  baiTranhBienRong,
  chuanHoaBaiTranhBien
} from '../src/tramTranhBien.ts';

test('bài trạm tranh biện: chấp nhận dữ liệu hợp lệ và bỏ ô trống', () => {
  const daKiem = BaiTranhBienSchema.safeParse({
    loai: 'tram',
    classId: '11111111-1111-4111-8111-111111111111',
    maHocSinh: 'HS01',
    tramSo: '3',
    tramTen: 'Trạm 3',
    pheDau: 'co',
    ketThuc: 'Em đã đổi ý',
    maTuDat: ' hoa-sen-12 ',
    traLoi: { lile: '  Lí lẽ có căn cứ  ', dh1: '', dh2: '   ' }
  });
  assert.equal(daKiem.success, true);
  if (!daKiem.success) return;
  const bai = chuanHoaBaiTranhBien(daKiem.data);
  assert.equal(bai.maTuDat, 'hoa-sen-12');
  assert.deepEqual(bai.traLoi, { lile: 'Lí lẽ có căn cứ' });
  assert.equal(baiTranhBienRong(bai), false);
});

test('bài rỗng bị từ chối', () => {
  const daKiem = BaiTranhBienSchema.safeParse({ loai: 'tram', classId: '11111111-1111-4111-8111-111111111111', maHocSinh: 'HS01', tramSo: '3', traLoi: { lile: '   ' } });
  assert.equal(daKiem.success, true);
  if (!daKiem.success) return;
  assert.equal(baiTranhBienRong(chuanHoaBaiTranhBien(daKiem.data)), true);
});

test('mã trạm sai định dạng hoặc quá dài bị từ chối', () => {
  assert.equal(BaiTranhBienSchema.safeParse({ classId: '11111111-1111-4111-8111-111111111111', maHocSinh: 'HS01', tramSo: '../etc', traLoi: { a: 'x' } }).success, false);
  assert.equal(BaiTranhBienSchema.safeParse({ classId: '11111111-1111-4111-8111-111111111111', maHocSinh: 'HS01', tramSo: '', traLoi: { a: 'x' } }).success, false);
  assert.equal(BaiTranhBienSchema.safeParse({ classId: '11111111-1111-4111-8111-111111111111', maHocSinh: 'HS01', tramSo: '1', traLoi: { a: 'x'.repeat(6001) } }).success, false);
  assert.equal(BaiTranhBienSchema.safeParse({ loai: 'khac', classId: '11111111-1111-4111-8111-111111111111', maHocSinh: 'HS01', tramSo: '1', traLoi: { a: 'x' } }).success, false);
});

test('phiếu đổi/giữ ý (the) và bộ cột CSV không trùng khóa', () => {
  const daKiem = BaiTranhBienSchema.safeParse({
    loai: 'the',
    classId: '11111111-1111-4111-8111-111111111111',
    maHocSinh: 'HS01',
    tramSo: 'phieu-doi-giu-y',
    tramTen: 'Phiếu đổi/giữ ý',
    ketThuc: 'Giữ quan điểm',
    traLoi: { luan_diem: 'Luận điểm', so_lan_doi_phe: '2', kien_nghi: 'Kiến nghị #1' }
  });
  assert.equal(daKiem.success, true);
  const khoa = COT_CSV_TRA_LOI.map(c => c.khoa);
  assert.equal(new Set(khoa).size, khoa.length);
  for (const k of ['luan_diem', 'so_lan_doi_phe', 'kien_nghi', 'lile', 'dh1']) {
    assert.ok(khoa.includes(k), `thiếu cột ${k}`);
  }
});
