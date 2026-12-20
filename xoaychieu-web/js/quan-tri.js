(function(){var U=XCU,esc=U.esc;
var D=JSON.parse(JSON.stringify(window.XC));
var m=document.getElementById('noi-dung');
// kiểu ô: t=chữ ngắn, a=đoạn văn, l=danh sách mỗi dòng một mục, c=danh sách cách nhau dấu phẩy, n=số, b=có/không, nl=dãy số cách nhau dấu phẩy, p=cặp "A | B" mỗi dòng
var S={
 caiDat:[['tenDuAn','Tên dự án','t'],['dinhDanh','Định danh','t'],['slogan','Slogan','t'],['thongDiep','Thông điệp','t'],['moTaNgan','Mô tả ngắn','a'],
  ['nhatKyUrl','Link nhật ký phản tư (chính)','t','Nút “Mở nhật ký” ở mọi trang dùng link này.'],['nhatKyDuPhong','Link dự phòng','t'],['choPhepNhungNhatKy','Cho phép mở nhật ký toàn màn hình trong website','b'],['surveyFormUrl','Link Google Form khảo sát chính thức','t','Hiện nút mở phiếu khảo sát chính thức ở trang Agility Test.'],
  ['fanpageUrl','Link Fanpage Xoay Chiều','t','Dán link dạng https://www.facebook.com/...'],['emailLienHe','Email liên hệ (không bắt buộc)','t'],['dongChanTrang','Dòng chân trang','a']],
 phanHe:[['en','Tên tiếng Anh','t'],['vi','Tên tiếng Việt','t'],['bieu','Biểu tượng (emoji)','t'],['moTa','Mô tả','a'],['trang','Trang (không đổi)','t'],['mau','Màu nền biểu tượng','t']],
 truyen:[['id','Mã (không dấu, không cách)','t'],['bo','Bộ truyện','t'],['tieuDe','Tiêu đề','t'],['moTa','Giới thiệu','a'],['nangLuc','Thành tố liên quan (cách nhau dấu phẩy)','c'],['bia','Ảnh bìa','t','VD: assets/truyen/ten-tap/bia-nho.jpg'],['trang','Các trang (mỗi dòng một đường dẫn ảnh)','l'],['pdf','File PDF','t'],['cauHoi','Câu hỏi phản tư (mỗi dòng một câu)','l']],
 phim:[['id','Mã','t'],['tieuDe','Tiêu đề','t'],['thoiLuong','Thời lượng','t'],['moTa','Mô tả','a'],['anh','Ảnh đại diện','t'],['mp4','File MP4 trong website','t','VD: assets/video/ten-phim.mp4 (để trống nếu chỉ dùng YouTube)'],['youtube','Link YouTube','t','Dán link dạng https://youtu.be/... hoặc https://www.youtube.com/watch?v=...'],['doc','Video dọc','b'],['nangLuc','Thành tố liên quan (dấu phẩy)','c'],['cauHoi','Câu hỏi suy ngẫm (mỗi dòng một câu)','l'],['goiYGiaoVien','Gợi ý cho giáo viên','a']],
 kienNghi:[['id','Mã thẻ','t'],['vong','Vòng','t'],['kienNghi','Kiến nghị','a'],['vanDe','Vấn đề cốt lõi','a'],['ungHo','Gợi ý phe ủng hộ','a'],['phanDoi','Gợi ý phe phản đối','a'],['lienHe','Liên hệ','a']],
 tranh:[['so','Số trạm','n'],['nhom','Nhóm chủ đề','t'],['anh','Ảnh tranh','t'],['cauHoi','Câu hỏi (mỗi dòng một câu)','l']],
 hanhTrinh:[['tuan','Tuần','n'],['mat','Thành tố','t'],['chuDe','Chủ đề','t'],['triet','Điểm tựa triết học','t'],['thoiGian','Thời gian','t'],['khauHieu','Khẩu hiệu','t'],['mucTieu','Mục tiêu','a'],['nhiemVu','Nhiệm vụ (mỗi dòng một ý)','l'],['hocLieu','Học liệu: mỗi dòng “Tên | đường dẫn”','p','ten|url']],
 anPham:[['id','Mã','t'],['ten','Tên ấn phẩm','t'],['loai','Loại','t'],['moTa','Mô tả','a'],['anh','Ảnh đại diện','t'],['trang','Ảnh xem trước (mỗi dòng một ảnh)','l'],['pdf','File PDF','t'],['ghiChuPdf','Ghi chú PDF','t'],['qr','Ảnh mã QR (nếu có)','t']],
 giaoVien:[['ten','Tên tài liệu','t'],['loai','Loại','t'],['moTa','Mô tả','a'],['file','File tải về','t','VD: assets/pdf/ten-file.pdf (để trống = “chờ bổ sung”)']],
 hoatDong:[['tieuDe','Tiêu đề','t'],['ngay','Ngày','t'],['moTa','Mô tả','a'],['anh','Ảnh','t']],
 sanPhamHocSinh:[['tieuDe','Tên sản phẩm / đội (không ghi họ tên)','t'],['moTa','Mô tả','a'],['anh','Ảnh','t']],
 nghienCuu:[['coSoLieuThat','Đã có số liệu thật (bật lên để hiển thị)','b'],['capNhat','Ngày cập nhật','t'],['quyMo','Quy mô khảo sát (số phiếu thu về)','n'],['phieuHopLe','Số phiếu hợp lệ','n'],
  ['trungBinh5Mat.lan1','Điểm TB 5 thành tố, lần 1 (5 số, dấu phẩy, theo thứ tự Tự nhận thức → Linh hoạt kết quả)','nl'],['trungBinh5Mat.lan2','Điểm TB 5 thành tố, lần 2','nl'],['trungBinh5Mat.lan3','Điểm TB 5 thành tố, lần 3','nl'],
  ['nhomTN','Nhóm thực nghiệm (5 số)','nl'],['nhomDC','Nhóm đối chứng (5 số)','nl'],['tiLeHoanThanh','Tỉ lệ hoàn thành nhiệm vụ tuần 1 đến 4 (%)','nl'],['minhChungDinhTinh','Minh chứng định tính: mỗi dòng “Nội dung đã ẩn danh | Nguồn”','p','noiDung|nguon']]
};
function lay(o,k){return k.split('.').reduce(function(a,x){return a==null?undefined:a[x];},o);}
function dat(o,k,v){var ks=k.split('.');var last=ks.pop();var t=ks.reduce(function(a,x){if(a[x]==null)a[x]={};return a[x];},o);t[last]=v;}
function hien(v,kieu,f){if(kieu==='l')return (v||[]).join('\n');if(kieu==='c'||kieu==='nl')return (v||[]).map(function(x){return x==null?'':x;}).join(', ');
 if(kieu==='p'){var k=f.split('|');return (v||[]).map(function(o){return o[k[0]]+' | '+o[k[1]];}).join('\n');}return v==null?'':v;}
function doc(s,kieu,f){if(kieu==='l')return s.split('\n').map(function(x){return x.trim();}).filter(Boolean);if(kieu==='c')return s.split(',').map(function(x){return x.trim();}).filter(Boolean);
 if(kieu==='nl'){if(!s.trim())return null;return s.split(',').map(function(x){x=x.trim().replace(',','.');return x===''?null:+x;});}
 if(kieu==='n')return s.trim()===''?null:+s.replace(',','.');
 if(kieu==='p'){var k=f.split('|');return s.split('\n').filter(function(x){return x.trim();}).map(function(x){var p=x.split('|');var o={};o[k[0]]=(p[0]||'').trim();o[k[1]]=p.slice(1).join('|').trim();return o;});}return s;}
function oNhap(obj,f,duong){var k=f[0],kieu=f[2],v=lay(obj,k);var id='o'+Math.random().toString(36).slice(2);
 var h='<div class="qt-o"><label for="'+id+'">'+esc(f[1])+'</label>';
 if(kieu==='b')h+='<input type="checkbox" id="'+id+'" data-duong="'+duong+'" data-k="'+k+'" data-kieu="b"'+(v?' checked':'')+' style="width:auto">';
 else if(kieu==='a'||kieu==='l'||kieu==='p')h+='<textarea id="'+id+'" data-duong="'+duong+'" data-k="'+k+'" data-kieu="'+kieu+'" data-f="'+(f[3]&&kieu==='p'?f[3]:'')+'">'+esc(hien(v,kieu,f[3]))+'</textarea>';
 else h+='<input id="'+id+'" data-duong="'+duong+'" data-k="'+k+'" data-kieu="'+kieu+'" value="'+esc(hien(v,kieu))+'">';
 if(f[3]&&kieu!=='p')h+='<div class="goi-y">'+esc(f[3])+'</div>';return h+'</div>';}
function bang(duong,schema,ten,mau){var arr=lay(D,duong)||[];
 return arr.map(function(it,i){return '<details class="qt-muc-con"><summary>'+esc(it[ten]||('Mục '+(i+1)))+'</summary>'+schema.map(function(f){return oNhap(it,f,duong+'.'+i);}).join('')+
  '<div class="hang-nut"><button class="nut nhe nho" data-len="'+duong+'" data-i="'+i+'">↑ Lên</button><button class="nut nhe nho" data-xoa="'+duong+'" data-i="'+i+'">🗑 Xoá mục này</button></div></details>';}).join('')+
  '<button class="nut vang nho" data-them="'+duong+'" data-mau="'+esc(JSON.stringify(mau))+'">＋ Thêm mục</button>';}
function muc(tieu,ruot,mo){return '<details class="qt-muc"'+(mo?' open':'')+'><summary>'+tieu+'</summary><div class="qt-than">'+ruot+'</div></details>';}
function ve(){var trong=function(s){var o={};s.forEach(function(f){o[f[0]]=f[2]==='l'||f[2]==='c'||f[2]==='p'?[]:f[2]==='b'?false:'';});return o;};
 document.getElementById('bien-tap').innerHTML=
  muc('⚙️ Cài đặt chung (link nhật ký, Fanpage…)',S.caiDat.map(function(f){return oNhap(D.caiDat,f,'caiDat');}).join(''),true)+
  muc('🧭 Tên 9 phân hệ',bang('phanHe',S.phanHe,'en',trong(S.phanHe)))+
  muc('📚 Agility Comics: truyện tranh',bang('truyen',S.truyen,'tieuDe',trong(S.truyen)))+
  muc('🎬 Agility Cinema: phim',bang('phim',S.phim,'tieuDe',trong(S.phim)))+
  muc('🃏 Agility Debate: thẻ kiến nghị',bang('theTram.kienNghi',S.kienNghi,'kienNghi',trong(S.kienNghi)))+
  muc('🖼️ Agility Debate: trạm tranh',bang('theTram.tranh',S.tranh,'so',trong(S.tranh)))+
  muc('📔 Agility Journal: hành trình 4 tuần',bang('hanhTrinh',S.hanhTrinh,'chuDe',trong(S.hanhTrinh)))+
  muc('📅 Agility Everyday: ấn phẩm',bang('anPham',S.anPham,'ten',trong(S.anPham)))+
  muc('🧑‍🏫 Agility Teacher: tài liệu',bang('giaoVien',S.giaoVien,'ten',trong(S.giaoVien)))+
  muc('📣 Lan toả: hoạt động, cuộc thi',bang('lanToa.hoatDong',S.hoatDong,'tieuDe',trong(S.hoatDong))+'<h4 class="mt">Sản phẩm học sinh</h4>'+bang('lanToa.sanPhamHocSinh',S.sanPhamHocSinh,'tieuDe',trong(S.sanPhamHocSinh)))+
  muc('📊 Agility Research: số liệu THẬT',['<div class="hop-luu-y do" style="margin-bottom:10px">Chỉ nhập số liệu thật đã được nhóm phân tích. Không nhập giá trị p hay kết luận. Để trống nếu chưa có.</div>'].concat(S.nghienCuu.map(function(f){return oNhap(D.nghienCuu,f,'nghienCuu');})).join(''));
}
m.innerHTML='<div class="dau-trang"><div class="wrap"><span class="mu">Dành cho quản trị viên</span><h1>Quản trị nội dung</h1><p>Sửa nội dung bằng biểu mẫu, rồi bấm <b>Tải file noi-dung.js</b> và chép đè file đó vào thư mục <code>data/</code> của website (hướng dẫn ở cuối trang). Trang này chạy hoàn toàn trên máy, không gửi dữ liệu đi đâu, không cần mật khẩu.</p>'+
 '<div class="hang-nut"><button class="nut chinh" id="tai">⬇ Tải file noi-dung.js</button><button class="nut cam" id="xem-thu">👁 Xem thử trên máy này</button><label class="nut nhe" style="cursor:pointer">⬆ Mở file noi-dung.js đã có<input type="file" id="mo-file" accept=".js,.json" hidden></label><button class="nut nhe" id="bo">↺ Bỏ thay đổi</button></div></div></div>'+
'<section class="khoi" style="padding-top:24px"><div class="wrap"><div id="bien-tap"></div>'+
'<div class="the mt" id="huong-dan"><h2>Hướng dẫn thay file nội dung</h2><div class="cac-buoc">'+
 ['Sửa nội dung ở các mục trên. Ảnh, PDF, video mới: chép vào đúng thư mục trong <code>assets/</code> (ví dụ <code>assets/truyen/</code>, <code>assets/pdf/</code>, <code>assets/video/</code>), rồi gõ đường dẫn vào ô tương ứng.',
  'Bấm <b>Xem thử trên máy này</b> để mở các trang với nội dung mới (chỉ máy này thấy). Thanh màu xanh đậm trên cùng báo đang xem bản nháp.',
  'Ưng ý thì bấm <b>Tải file noi-dung.js</b>. Trình duyệt lưu file vào thư mục Tải về.',
  'Chép file vừa tải đè lên <code>data/noi-dung.js</code> trong thư mục website (đổi tên đúng <code>noi-dung.js</code> nếu máy tự thêm số như noi-dung (1).js).',
  'Chép file vừa tải lên máy chủ (hoặc commit/push lên GitHub rồi build lại Docker/Arcane). Sau đó bấm “Bỏ bản nháp” ở thanh trên cùng.'].map(function(t){return '<div class="buoc">'+t+'</div>';}).join('')+
 '</div><div class="hop-luu-y">🔐 <b>Phân quyền:</b> website tĩnh không có tài khoản. Ai cũng mở được trang này, nhưng chỉ người có quyền vào máy chủ/Docker (Arcane) hoặc kho GitHub của nhóm mới đưa được file mới lên mạng. Không ghi mật khẩu, khoá bí mật hay thông tin cá nhân của học sinh vào file nội dung. Câu hỏi khảo sát chính thức sửa trong <code>data/khao-sat.js</code>; tình huống trò chơi trong <code>data/challenge.js</code>.</div></div>'+
'</div></section>';
ve();
var nd=document.getElementById('bien-tap');
nd.addEventListener('input',function(e){var t=e.target,d=t.dataset.duong;if(!d)return;var obj=lay(D,d);var v=t.dataset.kieu==='b'?t.checked:doc(t.value,t.dataset.kieu,t.dataset.f);dat(obj,t.dataset.k,v);});
nd.addEventListener('change',function(e){var t=e.target;if(t.dataset.kieu==='b'){dat(lay(D,t.dataset.duong),t.dataset.k,t.checked);}});
nd.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
 var mo=U.$$('details[open]',nd).map(function(x){return x.querySelector('summary').textContent;});
 if(b.dataset.them){var a=lay(D,b.dataset.them);if(!a){dat(D,b.dataset.them,[]);a=lay(D,b.dataset.them);}a.push(JSON.parse(b.dataset.mau));}
 else if(b.dataset.xoa){if(!confirm('Xoá mục này?'))return;lay(D,b.dataset.xoa).splice(+b.dataset.i,1);}
 else if(b.dataset.len){var a2=lay(D,b.dataset.len),i=+b.dataset.i;if(i>0){var x=a2[i];a2[i]=a2[i-1];a2[i-1]=x;}}else return;
 ve();U.$$('details',nd).forEach(function(x){if(mo.indexOf(x.querySelector('summary').textContent)>=0)x.open=true;});
 if(b.dataset.them){var cs=U.$$('[data-them="'+b.dataset.them+'"]',nd)[0];var ds=cs.parentNode.querySelectorAll(':scope > details');if(ds.length)ds[ds.length-1].open=true;}});
function file(){return '/* Nội dung website Xoay Chiều – Agility Lab. Có thể sửa bằng trang Quản trị. */\nwindow.XC = '+JSON.stringify(D,null,1)+';\n';}
document.getElementById('tai').onclick=function(){U.taiFile('noi-dung.js',file(),'text/javascript;charset=utf-8');U.thongBao('Đã tải noi-dung.js');};
document.getElementById('xem-thu').onclick=function(){try{localStorage.setItem('xc-ban-nhap',JSON.stringify(D));U.thongBao('Đã lưu bản nháp. Mở các trang để xem.');setTimeout(function(){location.href='index.html';},800);}catch(e){U.thongBao('Không lưu được bản nháp');}};
document.getElementById('bo').onclick=function(){if(!confirm('Bỏ mọi thay đổi chưa tải về?'))return;localStorage.removeItem('xc-ban-nhap');D=JSON.parse(JSON.stringify(window.XC_GOC||window.XC));ve();};
document.getElementById('mo-file').onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var s=String(r.result);var j=s.slice(s.indexOf('{'),s.lastIndexOf('}')+1);var o=JSON.parse(j);if(!o.caiDat)throw 0;D=o;ve();U.thongBao('Đã mở file');}catch(e){U.thongBao('File không đúng định dạng');}};r.readAsText(f);this.value='';};
})();
