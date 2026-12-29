(function(){var U=XCU,XC=window.XC,esc=U.esc,TT=XC.theTram;
var m=document.getElementById('noi-dung');
var st={the:null,lat:false,phe:null,doi:0,giay:120,con:120,chay:null};
m.innerHTML='<div class="dau-trang"><div class="wrap">'+U.tieuDePH('debate')+'<p>Luyện tư duy đa chiều, phản biện và thay đổi lập trường có lí do. Bộ thẻ lấy từ bộ kiến nghị cuộc thi tranh biện đổi phe và 20 trạm tranh nghị luận xã hội của dự án.</p>'+
 '<div class="hang-nut" style="margin-bottom:14px"><a class="nut chinh nho" href="ngu-lieu-tia-sang.html">📰 Ngữ liệu từ Tia Sáng</a><a class="nut nhe nho" href="ngu-lieu-goc-nhin.html">📰 Ngữ liệu từ Góc nhìn VnExpress</a><a class="nut nhe nho" href="hoc-lieu-cao-khao.html">📖 Đọc đề Cao khảo</a><a class="nut nhe nho" href="doi-thoai-triet-gia.html">💬 Đối thoại với nhà tư tưởng</a><a class="nut nhe nho" href="doi-thoai-tac-pham-kinh-dien.html">📚 Đối thoại với tác phẩm kinh điển</a><a class="nut nhe nho" href="xuong-chuyen-the-van-hoc.html">🎬 Xưởng chuyển thể văn học</a><a class="nut nhe nho" href="hoc-lieu-viet-thu-upu/index.html">✉️ Viết thư, xoay chiều</a><a class="nut nhe nho" href="phong-tranh-3d/index.html">🏛️ Phòng tranh 3D</a></div>'+
 '<div class="tab" role="tablist"><button class="dang" data-tab="doi-phe">🃏 Tranh biện đổi phe ('+TT.kienNghi.length+' kiến nghị)</button><button data-tab="tranh">🖼️ Trạm tranh ('+TT.tranh.length+' trạm)</button><button data-tab="cuoc-thi">🏆 Cuộc thi tranh biện đổi phe</button></div></div></div>'+
'<section class="khoi" id="doi-phe" style="padding-top:28px"><div class="wrap">'+
 '<div class="the" style="margin-bottom:18px"><div class="hang-nut" style="align-items:center"><label>Bộ thẻ: <select class="o-nhap" id="vong" style="width:auto;display:inline-block;padding:8px">'+
  '<option value="">Tất cả</option><option>Vòng loại</option><option>Bán kết</option><option>Chung kết</option></select></label>'+
  '<label>Đội A: <input class="o-nhap" id="doi-a" value="Đội A" style="width:130px;display:inline-block;padding:8px"></label><label>Đội B: <input class="o-nhap" id="doi-b" value="Đội B" style="width:130px;display:inline-block;padding:8px"></label>'+
  '<button class="nut cam" id="boc">🎲 1. Bốc thăm chủ đề</button></div></div>'+
 '<div class="ban-the"><div><div class="the-lat" id="the-lat" tabindex="0" role="button" aria-label="Lật thẻ"><div class="ruot"><div class="mat truoc" id="mat-truoc"><div style="font-size:3.5rem">🃏</div><div class="chu-lon">Bấm “Bốc thăm chủ đề”</div><p style="opacity:.9">rồi chạm vào thẻ để lật</p></div><div class="mat sau" id="mat-sau"></div></div></div></div>'+
 '<div><div class="the"><h3>2. Phân vai</h3><div class="phe" id="phe"><div class="o ung">ỦNG HỘ<small>chưa phân</small></div><div class="o phan">PHẢN ĐỐI<small>chưa phân</small></div></div>'+
  '<div class="hang-nut mt"><button class="nut chinh nho" id="phan-vai">🎲 Phân phe ngẫu nhiên</button><button class="nut vang nho" id="doi-phe-nut">🔄 5. Đổi phe</button></div><p id="so-lan-doi" style="font-size:.85rem;margin:8px 0 0;color:var(--nhat)"></p></div>'+
 '<div class="the mt"><h3>3. Đếm ngược</h3><div class="dong-ho" id="dong-ho" aria-live="off">02:00</div><div class="hang-nut" style="justify-content:center;margin:8px 0">'+
  [1,2,3,5].map(function(p){return '<button class="nut nhe nho" data-phut="'+p+'">'+p+' phút</button>';}).join('')+'</div>'+
  '<div class="hang-nut" style="justify-content:center"><button class="nut chinh" id="chay">▶ Bắt đầu</button><button class="nut nhe" id="dat-lai">↺ Đặt lại</button></div></div></div></div>'+
 '<div class="luoi c2 mt"><div class="the"><h3>6. Xây dựng lập luận đối lập</h3><p>Sau khi đổi phe: mở đầu bằng luận điểm mạnh nhất của phía bên kia, rồi phát triển nó.</p>'+
  '<label class="nhan-o">Luận điểm mạnh nhất phía bên kia vừa nêu</label><textarea class="o-nhap" data-khoa="xc-tb-1"></textarea>'+
  '<label class="nhan-o">Em phát triển luận điểm ấy thế nào?</label><textarea class="o-nhap" data-khoa="xc-tb-2"></textarea>'+
  '<label class="nhan-o">Bằng chứng, ví dụ, liên hệ văn học</label><textarea class="o-nhap" data-khoa="xc-tb-3"></textarea>'+
  '<label class="nhan-o">Giới hạn của lập luận này là… / Tôi sẽ điều chỉnh nếu…</label><textarea class="o-nhap" data-khoa="xc-tb-4"></textarea></div>'+
 '<div class="the"><h3>7. Phản tư sau tranh biện</h3><label class="nhan-o">Sau trận, em giữ hay đổi quan điểm?</label><div class="hang-nut" id="giu-doi">'+
  ['Giữ quan điểm','Đổi quan điểm','Điều chỉnh một phần'].map(function(t){return '<label class="tag" style="padding:8px 12px;cursor:pointer"><input type="radio" name="giu-doi" value="'+t+'"> '+t+'</label>';}).join('')+'</div>'+
  '<label class="nhan-o">Vì sao? Lí lẽ nào khiến em giữ hoặc đổi ý?</label><textarea class="o-nhap" data-khoa="xc-tb-5"></textarea>'+
  '<label class="nhan-o">Điều em học được từ phía bên kia</label><textarea class="o-nhap" data-khoa="xc-tb-6"></textarea>'+
  '<label class="nhan-o">Lần sau em sẽ…</label><textarea class="o-nhap" data-khoa="xc-tb-7"></textarea>'+
  '<div class="hang-nut mt"><button class="nut chinh nho" id="tai-phieu">⬇ Tải phiếu đổi/giữ ý (.txt)</button><button class="nut nhe nho" id="xoa-phieu">Xoá nội dung</button>'+U.nutNhatKy('nhe nho','Ghi vào nhật ký')+'</div></div></div>'+
'</div></section>'+
'<section class="khoi" id="tranh" hidden style="padding-top:28px"><div class="wrap">'+
 '<div class="the" style="margin-bottom:20px;border-left:6px solid var(--cam)"><span class="tag t3">Mới · Ngữ văn</span><h2 style="font-size:1.35rem;margin:8px 0 6px">📖 Trạm tranh biện Ngữ văn</h2><p style="margin-bottom:12px">13 trạm tương tác từ các tác phẩm văn học: đọc ngữ liệu, chọn phe, viết lí lẽ, xem gợi ý hai phe, đổi phe và liên hệ đời sống. Trước ngày 14/01/2027, các trạm mở bằng đường dẫn riêng do thầy cô gửi.</p><div class="hang-nut"><a class="nut cam" href="tram-tranh-bien-ngu-van.html">Vào Trạm tranh biện Ngữ văn →</a></div></div>'+
 '<div class="the" style="margin-bottom:20px;border-left:6px solid var(--teal)"><span class="tag t1">Mới · Học liệu Ngữ văn</span><h2 style="font-size:1.35rem;margin:8px 0 6px">📖 Đọc đề Cao khảo Trung Quốc</h2><p style="margin-bottom:12px">Sáu buổi tự học ngắn đọc đề Ngữ văn Cao khảo: tìm hiểu kì thi, cấu trúc đề, dạo kho 44 đề Viết 2000–2026, tập nhìn một đề từ hai phía, đặt câu hỏi tiếp và viết bản 1 – bản 2. Có tám đề thử sức lập dàn ý. Trước ngày 21/01/2027, trang mở bằng đường dẫn riêng do thầy cô gửi.</p><div class="hang-nut"><a class="nut chinh" href="hoc-lieu-cao-khao.html">Vào Đọc đề Cao khảo →</a></div></div>'+
 '<div class="the" style="margin-bottom:20px;border-left:6px solid var(--tim)"><span class="tag t5">Mới · Học liệu Ngữ văn</span><h2 style="font-size:1.35rem;margin:8px 0 6px">💬 Đối thoại với triết gia và các nhà tư tưởng</h2><p style="margin-bottom:12px">Bảy bàn tròn, mỗi bàn một câu hỏi lấy từ đề Viết Cao khảo và ba nhà tư tưởng phương Đông, phương Tây, Việt Nam. Học sinh viết trước, nghe lời đáp diễn giải có ghi rõ nguồn gốc, rồi phản biện; có thêm phần “Trích cho đúng” và “Tự lập bàn tròn”. Trước ngày 21/01/2027, trang mở bằng đường dẫn riêng do thầy cô gửi.</p><div class="hang-nut"><a class="nut chinh" href="doi-thoai-triet-gia.html">Vào Đối thoại với nhà tư tưởng →</a></div></div>'+
 '<div class="the" style="margin-bottom:20px;border-left:6px solid var(--xanh)"><span class="tag t4">Mới · Học liệu Ngữ văn</span><h2 style="font-size:1.35rem;margin:8px 0 6px">📚 Đối thoại với tác phẩm kinh điển</h2><p style="margin-bottom:12px">15 phòng đối thoại: mỗi phòng một tác phẩm văn học hoặc bộ phim, ba nhân vật để học sinh hỏi, nghe và phản biện. Có nút lọc Văn học / Phim, phần “Trích cho đúng” và liên kết chéo sang bàn tròn của các nhà tư tưởng. Trước ngày 21/01/2027, trang mở bằng đường dẫn riêng do thầy cô gửi.</p><div class="hang-nut"><a class="nut chinh" href="doi-thoai-tac-pham-kinh-dien.html">Vào Đối thoại với tác phẩm kinh điển →</a></div></div>'+
 '<div class="the" style="margin-bottom:20px;border-left:6px solid var(--tim)"><span class="tag t5">Mới · Học liệu Ngữ văn</span><h2 style="font-size:1.35rem;margin:8px 0 6px">🏛️ Phòng tranh 3D: Em nghĩ gì về tranh danh hoạ?</h2><p style="margin-bottom:12px">Tham quan phòng tranh 3D với 18 kiệt tác hội hoạ thế giới: đi lại trong phòng, mở tranh để xem lớn, viết cảm nhận và lưu bài. Có tham quan tự động và danh sách tranh 2D cho máy không bật được WebGL.</p><div class="hang-nut"><a class="nut chinh" href="phong-tranh-3d/index.html">Vào phòng tranh 3D →</a></div></div>'+
 '<div class="the" style="margin-bottom:20px;border-left:6px solid var(--vang)"><span class="tag t2">Mới · Học liệu Ngữ văn</span><h2 style="font-size:1.35rem;margin:8px 0 6px">✉️ Viết thư, xoay chiều</h2><p style="margin-bottom:12px">Luyện viết thư qua 41 chủ đề viết thư quốc tế UPU: viết bản 1, đọc và góp ý thư đoạt giải cùng năm, làm nhiệm vụ xoay chiều rồi viết bản 2. Có gợi ý chung về viết thư và gợi ý cho giáo viên.</p><div class="hang-nut"><a class="nut chinh" href="hoc-lieu-viet-thu-upu/index.html">Mở học liệu: Viết thư, xoay chiều →</a><a class="nut nhe" href="hoc-lieu-viet-thu-upu/index.html#/thu-giai">Đọc và góp ý thư đoạt giải</a></div></div>'+
 '<div class="the" style="margin-bottom:20px;border-left:6px solid var(--cam)"><span class="tag t2">Mới · Học liệu Ngữ văn</span><h2 style="font-size:1.35rem;margin:8px 0 6px">🎬 Xưởng chuyển thể văn học</h2><p style="margin-bottom:12px">Mười thẻ nhiệm vụ: chuyển thể tác phẩm sang loại hình nghệ thuật khác hoặc viết kết thúc giả định. Học sinh làm bản 1, mở mật lệnh sau khi đã viết và tự nhìn lại, làm bản 2, rồi xuất nhật ký Thử – Nghĩ – Nối – Chia sẻ – Giữ trục.</p><div class="hang-nut"><a class="nut chinh" href="xuong-chuyen-the-van-hoc.html">Vào Xưởng chuyển thể văn học →</a></div></div>'+
 '<div class="hang-nut" style="margin-bottom:16px"><button class="nut cam" id="boc-tranh">🎲 Bốc thăm một trạm</button><span style="align-self:center;color:var(--nhat)">Tranh không ghi tên vấn đề để em tự diễn giải. Câu 3 ở mọi trạm: phản biện hoặc bổ sung ý kiến của bạn viết trước.</span></div>'+
 '<div id="tram-mo"></div>'+
 ['Xã hội','Tuổi trẻ','Triết học','Môi trường sống','Hiện sinh'].map(function(n){var ds=TT.tranh.filter(function(t){return t.nhom===n;});if(!ds.length)return '';
  return '<h3 class="mt">'+n+'</h3><div class="luoi-anh">'+ds.map(function(t){return '<button data-tram="'+t.so+'" aria-label="Trạm số '+t.so+'"><img loading="lazy" src="'+esc(t.anh)+'" alt="Tranh trạm số '+t.so+'"><div style="padding:6px;font-weight:700;font-size:.85rem;background:#fff">Trạm '+t.so+'</div></button>';}).join('')+'</div>';}).join('')+
'</div></section>';
var CT=((XC.lanToa||{}).hoatDong||[]).filter(function(h){return /tranh biện|bán kết|bốc thăm|yêu thích|trạm/i.test(h.tieuDe);});
m.insertAdjacentHTML('beforeend','<section class="khoi" id="cuoc-thi" hidden style="padding-top:28px"><div class="wrap"><p>Cuộc thi tranh biện đổi phe của dự án: vòng loại online (nộp video), bán kết đổi phe, chung kết. Thể lệ và phiếu chấm ở <a href="giao-vien.html">Agility Teacher</a>.</p><div class="luoi c4">'+CT.map(function(h,i){return '<button class="the lien" style="text-align:left;cursor:zoom-in" data-ct="'+i+'"><div class="anh-dau doc" style="aspect-ratio:4/5"><img loading="lazy" src="'+esc(h.anh)+'" alt="'+esc(h.tieuDe)+'"></div>'+(h.ngay?'<span class="tag t1">'+esc(h.ngay)+'</span>':'')+'<b style="display:block">'+esc(h.tieuDe)+'</b><span style="font-size:.88rem;color:var(--nhat)">'+esc(h.moTa)+'</span></button>';}).join('')+'</div></div></section>');
U.$$('[data-ct]').forEach(function(b){b.onclick=function(){U.trinhXem({tieuDe:'Cuộc thi tranh biện đổi phe',trang:CT.map(function(h){return h.anh;}),batDau:+b.dataset.ct});};});
// tab
U.$$('[data-tab]').forEach(function(b){b.onclick=function(){U.$$('[data-tab]').forEach(function(x){x.classList.toggle('dang',x===b);});['doi-phe','tranh','cuoc-thi'].forEach(function(id){document.getElementById(id).hidden=b.dataset.tab!==id;});};});
if(location.hash==='#tranh'||location.hash==='#cuoc-thi')U.$('[data-tab='+location.hash.slice(1)+']').click();
// textareas restore
U.$$('textarea[data-khoa]').forEach(function(t){try{t.value=localStorage.getItem(t.dataset.khoa)||'';}catch(e){}});
// bốc thăm
var theLat=document.getElementById('the-lat');
function veThe(){var t=st.the;if(!t)return;
 document.getElementById('mat-truoc').innerHTML='<div style="font-size:.85rem;letter-spacing:.12em;font-weight:800;opacity:.85">'+esc(t.vong.toUpperCase())+'</div><div style="font-size:4rem;font-weight:800">'+esc(t.id.replace('kn','#'))+'</div><div class="chu-lon">Chạm để lật thẻ</div>';
 document.getElementById('mat-sau').innerHTML='<span class="tag t4">'+esc(t.vong)+'</span><h2 style="font-size:1.3rem;margin-top:8px">'+esc(t.kienNghi)+'</h2><p><b>Vấn đề cốt lõi:</b> '+esc(t.vanDe)+'</p>'+
  '<details><summary style="cursor:pointer;font-weight:700">💡 Gợi ý hướng lập luận (mở khi cần)</summary><p style="margin-top:8px"><b style="color:var(--teal2)">Ủng hộ:</b> '+esc(t.ungHo)+'</p><p><b style="color:#9a3f0f">Phản đối:</b> '+esc(t.phanDoi)+'</p></details>'+
  (t.lienHe?'<p style="font-size:.9rem;margin-top:8px"><b>Liên hệ:</b> '+esc(t.lienHe)+'</p>':'')+'<p style="font-size:.8rem;color:var(--nhat)">Chạm lần nữa để úp thẻ.</p>';}
document.getElementById('boc').onclick=function(){var v=document.getElementById('vong').value;var ds=TT.kienNghi.filter(function(k){return !v||k.vong===v;});
 if(!ds.length){U.thongBao('Bộ thẻ trống');return;}var t;do{t=ds[Math.floor(Math.random()*ds.length)];}while(ds.length>1&&st.the&&t.id===st.the.id);
 st.the=t;theLat.classList.remove('lat');theLat.animate([{transform:'rotate(-3deg) scale(.96)'},{transform:'rotate(2deg) scale(1.02)'},{transform:'none'}],{duration:450});veThe();U.thongBao('Đã bốc thẻ '+t.id.replace('kn','#')+'. Chạm để lật.');};
function lat(){if(!st.the){U.thongBao('Hãy bốc thăm trước');return;}theLat.classList.toggle('lat');}
theLat.onclick=function(e){if(e.target.closest('details'))return;lat();};theLat.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();lat();}};
// phân vai
function vePhe(){var a=document.getElementById('doi-a').value||'Đội A',b=document.getElementById('doi-b').value||'Đội B';
 if(!st.phe)return;var ung=st.phe==='A'?a:b,phan=st.phe==='A'?b:a;
 document.getElementById('phe').innerHTML='<div class="o ung">ỦNG HỘ<small>'+esc(ung)+'</small></div><div class="o phan">PHẢN ĐỐI<small>'+esc(phan)+'</small></div>';
 document.getElementById('so-lan-doi').textContent=st.doi?'Đã đổi phe '+st.doi+' lần. Nhớ mở đầu bằng luận điểm mạnh nhất của đối phương.':'';}
document.getElementById('phan-vai').onclick=function(){st.phe=Math.random()<.5?'A':'B';st.doi=0;vePhe();U.$('#phe').animate([{opacity:.2},{opacity:1}],{duration:400});};
document.getElementById('doi-phe-nut').onclick=function(){if(!st.phe){U.thongBao('Hãy phân phe trước');return;}st.phe=st.phe==='A'?'B':'A';st.doi++;vePhe();U.$('#phe').animate([{transform:'rotateY(90deg)'},{transform:'none'}],{duration:450});U.thongBao('🔄 Đổi phe! Hai phút hội ý.');datGio(2);};
['doi-a','doi-b'].forEach(function(i){document.getElementById(i).oninput=vePhe;});
// đồng hồ
var dh=document.getElementById('dong-ho'),nutChay=document.getElementById('chay');
function veGio(){var s=Math.max(0,st.con);dh.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');dh.classList.toggle('gap',s<=15);}
function dung(){clearInterval(st.chay);st.chay=null;nutChay.textContent='▶ Bắt đầu';}
function datGio(p){dung();st.giay=st.con=p*60;veGio();}
function bip(){try{var c=new (window.AudioContext||window.webkitAudioContext)();[0,.35,.7].forEach(function(t){var o=c.createOscillator(),g=c.createGain();o.frequency.value=880;o.connect(g);g.connect(c.destination);g.gain.setValueAtTime(.2,c.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t+.3);o.start(c.currentTime+t);o.stop(c.currentTime+t+.3);});}catch(e){}}
nutChay.onclick=function(){if(st.chay){dung();return;}if(st.con<=0)st.con=st.giay;nutChay.textContent='⏸ Tạm dừng';
 st.chay=setInterval(function(){st.con--;veGio();if(st.con<=0){dung();bip();U.thongBao('⏰ Hết giờ!');dh.animate([{transform:'scale(1.15)'},{transform:'none'}],{duration:500,iterations:3});}},1000);};
document.getElementById('dat-lai').onclick=function(){dung();st.con=st.giay;veGio();};
U.$$('[data-phut]').forEach(function(b){b.onclick=function(){datGio(+b.dataset.phut);};});
// phiếu
U.$$('input[name=giu-doi]').forEach(function(r){try{if(localStorage.getItem('xc-tb-gd')===r.value)r.checked=true;}catch(e){}r.onchange=function(){try{localStorage.setItem('xc-tb-gd',r.value);}catch(e){}};});
document.getElementById('tai-phieu').onclick=function(){var g=U.$('input[name=giu-doi]:checked');var nh=['Luận điểm mạnh nhất phía bên kia','Phát triển luận điểm','Bằng chứng, ví dụ','Giới hạn / điều chỉnh','Vì sao giữ hay đổi ý','Điều học được từ phía bên kia','Lần sau em sẽ'];
 var t='PHIẾU ĐỔI/GIỮ Ý – THẺ TRẠM NGHỊ LUẬN XOAY CHIỀU\n(Không ghi họ tên; dùng mã ẩn danh nếu cần)\n\nKiến nghị: '+(st.the?st.the.kienNghi:'(chưa bốc thăm)')+'\nSố lần đổi phe: '+st.doi+'\nQuyết định: '+(g?g.value:'')+'\n\n';
 for(var i=1;i<=7;i++){t+=nh[i-1]+':\n'+(U.$('[data-khoa="xc-tb-'+i+'"]').value||'')+'\n\n';}
 U.taiFile('phieu-doi-giu-y.txt',t);};
document.getElementById('xoa-phieu').onclick=function(){if(!confirm('Xoá nội dung đã viết trên máy này?'))return;U.$$('textarea[data-khoa^="xc-tb"]').forEach(function(t){t.value='';try{localStorage.removeItem(t.dataset.khoa);}catch(e){}});};
// trạm tranh
function moTram(so){var t=TT.tranh.filter(function(x){return x.so===so;})[0];var d=document.getElementById('tram-mo');
 d.innerHTML='<div class="the" style="margin-bottom:22px"><div class="ban-the"><button style="border:0;padding:0;background:none;cursor:zoom-in" id="phong-tram"><img src="'+esc(t.anh)+'" alt="Tranh trạm số '+t.so+'" style="border-radius:14px;width:100%"></button><div><span class="tag t2">'+esc(t.nhom)+'</span><h2>Trạm số '+t.so+'</h2>'+U.oPhanTu('tram-'+t.so,t.cauHoi)+'</div></div></div>';
 document.getElementById('phong-tram').onclick=function(){U.trinhXem({tieuDe:'Trạm số '+t.so,trang:[t.anh]});};d.scrollIntoView({behavior:'smooth',block:'start'});}
U.$$('[data-tram]').forEach(function(b){b.onclick=function(){moTram(+b.dataset.tram);};});
document.getElementById('boc-tranh').onclick=function(){moTram(TT.tranh[Math.floor(Math.random()*TT.tranh.length)].so);};
})();
