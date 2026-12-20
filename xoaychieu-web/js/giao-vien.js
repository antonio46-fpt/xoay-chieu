(function(){var U=XCU,XC=window.XC,esc=U.esc;
var m=document.getElementById('noi-dung');
m.innerHTML='<div class="dau-trang"><div class="wrap">'+U.tieuDePH('teacher')+'<p>Tài liệu hướng dẫn triển khai mô hình, kế hoạch 4 tuần, phiếu học tập, rubric, thẻ trạm và tài liệu tải về.</p></div></div>'+
'<section class="khoi" style="padding-top:24px"><div class="wrap"><div class="luoi c2"><div class="the"><h3>🧭 Triển khai trong 4 bước</h3><div class="cac-buoc">'+
 ['Đọc kế hoạch chu trình 4 tuần, chọn tiết học để lồng hoạt động (15 phút ở tuần 1, 2; 45 phút ở tuần 3, 4).','Cho học sinh tự tạo mã ẩn danh và mở nhật ký phản tư trên điện thoại; không có thiết bị thì dùng phiếu giấy.','Mỗi tuần dùng một truyện hoặc một tập phim làm “mồi”, rồi đi qua sáu bước của chu trình.','Tuần 3 tổ chức tranh biện đổi phe bằng Thẻ trạm; tuần 4 cho học sinh sửa sản phẩm bản 2 và trưng bày.'].map(function(t){return '<div class="buoc">'+t+'</div>';}).join('')+'</div></div>'+
 '<div class="the"><h3>🧑‍🏫 Vai trò của giáo viên</h3><p>Ứng dụng là “người tổ chức” chu trình chứ không phải “người chấm”: không chấm đúng sai, không xếp hạng, không tính điểm năng lực. Giáo viên chỉ xem tiến độ theo mã và theo tuần.</p>'+
 '<p class="mb0">Ghi nhận cụ thể khi học sinh đổi hoặc giữ ý kèm lí do: khen lí do, không khen kết quả.</p></div></div>'+
'<h2 class="mt" style="margin-top:36px">Tài liệu tải về</h2><div class="cuon-ngang"><table><thead><tr><th>Tài liệu</th><th>Loại</th><th>Mô tả</th><th></th></tr></thead><tbody>'+
 XC.giaoVien.map(function(g){return '<tr><td><b>'+esc(g.ten)+'</b></td><td><span class="tag">'+esc(g.loai)+'</span></td><td>'+esc(g.moTa)+'</td><td>'+(g.file?'<a class="nut chinh nho" href="'+esc(g.file)+'" download>⬇ Tải</a>':'<span class="tag t3">Chờ bổ sung</span>')+'</td></tr>';}).join('')+'</tbody></table></div>'+
'<div class="luoi c3 mt"><a class="the lien" href="https://xoaychieu.agility.ink/" target="_blank" rel="noopener"><h3>🧭 Hành trình 4 tuần (Agility Journal)</h3><p class="mb0">Mục tiêu, nhiệm vụ, học liệu từng tuần.</p></a><a class="the lien" href="the-tram.html"><h3>🃏 Agility Debate</h3><p class="mb0">Bốc thăm, đếm giờ, đổi phe ngay trên lớp.</p></a><a class="the lien" href="khao-sat.html"><h3>🧪 Agility Test</h3><p class="mb0">Cấu trúc thang đo và cách xuất dữ liệu.</p></a></div>'+
'</div></section>';
})();
