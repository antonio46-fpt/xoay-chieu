/*
 * Gửi phiếu đổi/giữ ý (Agility Debate — Thẻ trạm nghị luận) về máy chủ Xoay Chiều.
 *
 * Nháp vẫn tự lưu trong localStorage (xc-tb-1..7, xc-tb-gd). Khi học sinh bấm
 * "Gửi phiếu cho cô", phiếu được POST tới API của hệ thống Xoay Chiều và lưu
 * trong cơ sở dữ liệu PostgreSQL; giáo viên xem ở mục "Bài gửi tranh biện"
 * trong trang quản trị xoaychieu.agility.ink. Không dùng Netlify.
 */
(function () {
  var API_TRANH_BIEN = 'https://xoaychieu.agility.ink/api/hoc-lieu/tram-tranh-bien';
  var KHOA_PHIEU = ['luan_diem', 'phat_trien', 'bang_chung', 'gioi_han', 'vi_sao', 'hoc_duoc', 'lan_sau'];
  var KHOA_MA = 'xc-tb-the-ma';

  var nutTai = document.getElementById('tai-phieu');
  if (!nutTai) return;
  var hang = nutTai.parentNode;

  var hop = document.createElement('div');
  hop.className = 'o-viet';
  hop.style.marginTop = '14px';
  hop.innerHTML =
    '<label for="ma-the-tram" class="nhan-o">Mã tự đặt (không bắt buộc)</label>' +
    '<input id="ma-the-tram" class="o-nhap" maxlength="30" autocomplete="off" ' +
    'placeholder="Ví dụ: hoa-sen-12. Em đừng ghi họ tên, lớp hay số điện thoại.">' +
    '<p style="display:none" aria-hidden="true"><label>Bỏ trống ô này <input id="bot-the-tram" tabindex="-1" autocomplete="off"></label></p>' +
    '<div class="hang-nut" style="margin-top:10px"><button class="nut chinh nho" type="button" id="gui-the-tram">Gửi phiếu cho cô</button></div>' +
    '<p class="nho" id="bao-the-tram" aria-live="polite" style="margin-top:8px">Nháp tự lưu trên trình duyệt của máy này. Khi bấm gửi, phiếu được lưu trong cơ sở dữ liệu của hệ thống Xoay Chiều (máy chủ xoaychieu.agility.ink); cô xem được ở trang quản trị.</p>';
  hang.parentNode.insertBefore(hop, hang.nextSibling);

  var oMa = document.getElementById('ma-the-tram');
  var nutGui = document.getElementById('gui-the-tram');
  var bao = document.getElementById('bao-the-tram');
  try { oMa.value = localStorage.getItem(KHOA_MA) || ''; } catch (e) {}
  oMa.addEventListener('input', function () {
    try { localStorage.setItem(KHOA_MA, oMa.value); } catch (e) {}
  });

  function giaTri(khoa) {
    var t = document.querySelector('textarea[data-khoa="' + khoa + '"]');
    return t ? t.value.trim() : '';
  }

  function themNeuCo(dich, khoa, gt) {
    if (gt) dich[khoa] = gt;
  }

  function datBao(loai, text) {
    bao.className = loai === 'loi' ? 'bao loi' : 'bao tot';
    bao.textContent = text;
  }

  nutGui.onclick = function () {
    var traLoi = {};
    for (var i = 0; i < KHOA_PHIEU.length; i++) {
      themNeuCo(traLoi, KHOA_PHIEU[i], giaTri('xc-tb-' + (i + 1)));
    }

    // Thẻ đã bốc (nếu có): đọc tiêu đề kiến nghị đang hiện trên mặt sau thẻ.
    var matSau = document.getElementById('mat-sau');
    var tieuDeThe = matSau ? matSau.querySelector('h2') : null;
    if (tieuDeThe) themNeuCo(traLoi, 'kien_nghi', (tieuDeThe.textContent || '').trim());

    // Số lần đổi phe đang hiện ở khu phân vai.
    var soLan = document.getElementById('so-lan-doi');
    if (soLan) {
      var m = (soLan.textContent || '').match(/\d+/);
      if (m) themNeuCo(traLoi, 'so_lan_doi_phe', m[0]);
    }

    var chon = document.querySelector('input[name="giu-doi"]:checked');
    var ketThuc = chon ? chon.value : '';
    var coTraLoi = Object.keys(traLoi).length > 0;

    if (!coTraLoi && !ketThuc) {
      datBao('loi', 'Phiếu còn trống. Em viết ít nhất một ô hoặc chọn giữ/đổi quan điểm rồi hãy gửi nhé.');
      return;
    }

    var du = {
      loai: 'the',
      tramSo: 'phieu-doi-giu-y',
      tramTen: 'Phiếu đổi/giữ ý – Thẻ trạm nghị luận',
      pheDau: '',
      ketThuc: ketThuc,
      maTuDat: oMa.value.trim(),
      traLoi: traLoi,
      botField: (document.getElementById('bot-the-tram') || {}).value || ''
    };

    nutGui.disabled = true;
    bao.className = 'nho';
    bao.textContent = 'Đang gửi…';
    fetch(API_TRANH_BIEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(du)
    })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        datBao('tot', 'Phiếu của em đã được lưu trên máy chủ Xoay Chiều. Cảm ơn em đã tranh biện hết mình.');
      })
      .catch(function () {
        datBao(
          'loi',
          'Chưa gửi được, có thể do mạng chập chờn. Những gì em viết vẫn còn trên máy, em thử gửi lại sau ít phút nhé.'
        );
      })
      .then(function () {
        nutGui.disabled = false;
      });
  };
})();
