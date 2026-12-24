(function(){var U=XCU,XC=window.XC,CD=XC.caiDat,GT=XC.gioiThieu,PH=XC.phanHe,esc=U.esc,L=XC.lanToa||{hoatDong:[]};
var m=document.getElementById('noi-dung');
var mau=['#13807f','#f2b531','#ea7333','#2f6db5'];
var quy=PH.map(function(p,i){var a=(-90+i*360/PH.length)*Math.PI/180;return '<a class="hanh-tinh" href="'+esc(p.trang)+'"'+(/^https?:/i.test(p.trang)?' target="_blank" rel="noopener"':'')+' style="--x:'+(50+Math.cos(a)*41).toFixed(2)+'%;--y:'+(50+Math.sin(a)*41).toFixed(2)+'%;--nen:'+esc(p.mau)+'"><span class="ht-bieu">'+p.bieu+'</span><b>'+esc(p.en)+'</b><small>'+esc(p.vi)+'</small></a>';}).join('');
m.innerHTML=
'<section class="hero hero-lab">'+U.hoaHoi(70,'left:4%;top:24px')+U.hoaHoi(46,'right:6%;top:42%')+'<div class="wrap giua" style="display:block">'+
 '<span class="nhan">🌿 Dự án KHKT · Học sinh THPT Lạng Sơn</span>'+
 '<h1 style="margin-top:14px">XOAY CHIỀU <span>– AGILITY LAB</span></h1>'+
 '<p class="dinh-danh">'+esc(CD.dinhDanh)+'</p><p class="slogan">'+esc(CD.slogan).split(' – ').map(function(x){return '<span>'+esc(x)+'</span>';}).join('<i>•</i>')+'</p>'+
 '<div class="hang-nut" style="justify-content:center;margin:18px 0 8px"><button class="nut cam" data-tour-bat>▶ Trải nghiệm ngay</button>'+U.nutNhatKy('chinh','Mở Agility Journal')+'<a class="nut nhe" href="#mo-hinh">Mô hình chong chóng</a></div>'+
 '<p style="font-size:.85rem;color:var(--nhat)">Dành cho khách tham quan và Ban giám khảo: “Trải nghiệm ngay” dẫn đi nhanh qua 9 phân hệ.</p>'+
 '<div class="quy-dao"><div class="chong-chong-lon tam-quy-dao" id="cc-hero" title="Bấm vào cánh để xem, bấm tâm để quay">'+U.chongChong({})+'<div class="o-canh" id="o-canh" aria-live="polite"></div></div>'+quy+'</div>'+
 '</div>'+U.nui()+'</section>'+

'<section class="khoi"><div class="wrap luoi c2" style="align-items:center">'+
 '<div><div class="tieu-de-khoi"><span class="mu">Phòng thí nghiệm học tập linh hoạt</span><h2>Một hệ sinh thái giáo dục mở</h2></div><p>'+esc(CD.moTaNgan)+'.</p><p>'+esc(GT.vanDe)+'</p>'+
 '<div class="hop-luu-y xanh"><b>Năng lực linh hoạt trong học tập</b><br>'+esc(GT.khaiNiem)+'</div></div>'+
 '<div class="the"><h3>🎯 Mục tiêu</h3><div class="cac-buoc">'+GT.mucTieu.map(function(t){return '<div class="buoc">'+esc(t)+'</div>';}).join('')+'</div></div>'+
'</div></section>'+

'<section class="khoi nen2" id="mo-hinh"><div class="wrap"><div class="tieu-de-khoi"><span class="mu">Nền tảng khoa học</span><h2>Bốn cánh để đổi cách, một trục để giữ mục tiêu</h2><p>'+esc(CD.thongDiep)+'</p></div>'+
 '<div class="luoi" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">'+GT.canh.map(function(c,i){return '<div class="the" style="border-top:6px solid '+mau[i]+'"><h3>'+esc(c.ten)+'</h3><p class="mb0">'+esc(c.moTa)+'</p></div>';}).join('')+
 '<div class="the" style="border-top:6px solid #1e2b45"><h3>'+esc(GT.truc.ten)+'</h3><p class="mb0">'+esc(GT.truc.moTa)+'</p></div></div>'+
 '<h3 style="margin-top:32px">Năm thành tố của năng lực linh hoạt</h3><div class="luoi" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr))">'+
 GT.namMat.map(function(n,i){return '<div class="the"><span class="tag t'+(i+1)+'">Thành tố '+(i+1)+'</span><h3 style="margin-top:6px">'+esc(n.ten)+'</h3><p class="mb0">'+esc(n.moTa)+'</p></div>';}).join('')+'</div></div></section>'+

'<section class="khoi"><div class="wrap"><div class="tieu-de-khoi"><span class="mu">Hai lớp của Agility Lab</span><h2>Khám phá tự do, và một chương trình can thiệp 4 tuần riêng</h2></div><div class="luoi c2">'+
 '<div class="the" style="border-left:6px solid var(--teal)"><h3>🧭 Không gian khám phá mở</h3><p>Agility Test, Challenge, Comics, Cinema, Debate, Everyday và Teacher mở tự do: không bắt buộc làm theo tuần, không khoá học liệu theo tiến độ. Học sinh, thầy cô và khách tham quan chọn bất kì phân hệ nào để bắt đầu.</p></div>'+
 '<div class="the" style="border-left:6px solid var(--cam)"><h3>📔 Chương trình can thiệp 4 tuần</h3><p>Chỉ nằm trong <a href="https://xoaychieu.agility.ink/" target="_blank" rel="noopener">Agility Journal</a>: bốn tuần, mỗi tuần một thành tố, lồng vào tiết học, ghi nhật ký bằng mã ẩn danh. Số liệu nghiên cứu ở <a href="ket-qua.html">Agility Research</a> là của chương trình này, không phải đánh giá hiệu quả của toàn bộ hệ sinh thái.</p></div></div></div></section>'+

'<section class="khoi" id="hoc-lieu"><div class="wrap"><div class="tieu-de-khoi"><span class="mu">Học liệu mở</span><h2>Học liệu tương tác cho lớp học Ngữ văn</h2><p>Sáu bộ học liệu tương tác: đọc ngữ liệu, đọc đề Cao khảo Trung Quốc, tranh biện, đối thoại với nhà tư tưởng và ngắm tranh danh hoạ. Học sinh làm trực tiếp trên trình duyệt, bài viết lưu trên máy; một số học liệu mở bằng đường dẫn riêng trong thời gian thực nghiệm.</p></div><div class="luoi c3">'+
 U.HOC_LIEU.map(function(t){return '<a class="the lien" href="'+esc(t[0])+'"><div style="font-size:1.9rem;line-height:1.2">'+t[1]+'</div><h3 style="margin:8px 0 6px">'+esc(t[2])+'</h3><p class="mb0">'+esc(t[3])+'</p></a>';}).join('')+'</div></div></section>'+

'<section class="khoi nen2" id="lan-toa"><div class="wrap"><div class="tieu-de-khoi"><span class="mu">Lan toả</span><h2>Fanpage, cuộc thi và hoạt động</h2></div>'+
 '<div class="the" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin-bottom:18px"><div style="font-size:2.4rem">📣</div><div style="flex:1;min-width:220px"><b>Fanpage Xoay Chiều</b><p class="mb0">Phim, truyện, cuộc thi tranh biện đổi phe và các hoạt động mới.</p></div>'+
 (CD.fanpageUrl?'<a class="nut chinh" href="'+esc(CD.fanpageUrl)+'" target="_blank" rel="noopener">Mở Fanpage ↗</a>':'<span class="tag t3">Chờ cập nhật đường dẫn Fanpage</span>')+'</div>'+
 '<div class="luoi c4">'+L.hoatDong.map(function(h,i){return '<button class="the lien" style="text-align:left;cursor:zoom-in" data-lt="'+i+'">'+(h.anh?'<div class="anh-dau doc" style="aspect-ratio:4/5"><img loading="lazy" src="'+esc(h.anh)+'" alt="'+esc(h.tieuDe)+'"></div>':'')+(h.ngay?'<span class="tag t1">'+esc(h.ngay)+'</span>':'')+'<b style="display:block">'+esc(h.tieuDe)+'</b></button>';}).join('')+'</div></div></section>'+

'<section class="khoi"><div class="wrap the" style="display:flex;gap:24px;align-items:center;flex-wrap:wrap;background:linear-gradient(120deg,#e0f1ef,#fdf0d0)"><div style="flex:1;min-width:260px"><h2>Sẵn sàng xoay chiều?</h2><p class="mb0">'+esc(CD.slogan)+'</p></div><div class="hang-nut"><button class="nut cam" data-tour-bat>▶ Trải nghiệm ngay</button><a class="nut vien" href="challenge.html">🎯 Agility Challenge</a></div></div></section>';
function chon(i){var c=i<4?GT.canh[i]:GT.truc;var o=document.getElementById('o-canh');o.innerHTML='<b style="color:'+(mau[i]||'#1e2b45')+'">'+esc(c.ten)+'</b> '+esc(c.moTa);o.classList.add('hien');
 U.$$('#cc-hero .canh').forEach(function(p){p.classList.toggle('chon',+p.dataset.canh===i);});}
U.$$('#cc-hero .canh').forEach(function(p){p.addEventListener('click',function(e){e.stopPropagation();chon(+p.dataset.canh);});});
var h=document.getElementById('cc-hero');h.querySelector('svg').addEventListener('click',function(e){if(e.target.closest('.canh'))return;chon(4);h.classList.remove('quay');void h.offsetWidth;h.classList.add('quay');setTimeout(function(){h.classList.remove('quay');},1700);});
U.$$('[data-lt]').forEach(function(b){b.onclick=function(){var ds=L.hoatDong.filter(function(x){return x.anh;});U.trinhXem({tieuDe:'Lan toả: hoạt động và cuộc thi',trang:ds.map(function(x){return x.anh;}),batDau:ds.indexOf(L.hoatDong[+b.dataset.lt])});};});
})();
