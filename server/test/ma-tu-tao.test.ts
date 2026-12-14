import assert from 'node:assert/strict';
import { test } from 'node:test';
import { maTuTaoKhop } from '../src/maTuTao.ts';

test('Mã tự tạo khớp không phân biệt hoa thường và khoảng trắng hai đầu', () => {
  assert.equal(maTuTaoKhop('  hs-tu-tao-01 ', 'HS-TU-TAO-01'), true);
  assert.equal(maTuTaoKhop('HS-TU-TAO-01', 'hs-tu-tao-01'), true);
});

test('Mã khác hoặc rỗng bị từ chối', () => {
  assert.equal(maTuTaoKhop('HS-01', 'HS-02'), false);
  assert.equal(maTuTaoKhop('', 'HS-01'), false);
  assert.equal(maTuTaoKhop('   ', 'HS-01'), false);
  assert.equal(maTuTaoKhop('HS-01', ''), false);
});
