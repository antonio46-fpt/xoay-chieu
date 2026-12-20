(function(){var U=XCU,esc=U.esc,DS=window.XC_CHALLENGE||[];
var m=document.getElementById('noi-dung');var st={i:0,buoc:0,diem:0,ket:[]};
m.innerHTML='<div class="dau-trang"><div class="wrap">'+U.tieuDePH('challenge')+'<p>Trò chơi tình huống qua 5 thành tố. Mỗi tình huống: chọn cách giải quyết, nhận phản hồi, tiếp nhận dữ kiện mới và điều chỉnh phương án.</p>'+
 '<div class="hop-luu-y do" style="max-width:760px">⚠️ <b>Điểm hành trình trong trò chơi KHÔNG phải điểm thang đo nghiên cứu</b> và không dùng để đánh giá năng lực của học sinh. Trò chơi chỉ để luyện tập và gợi chuyện.</div></div></div>'+
'<section class="khoi" style="padding-top:24px"><div class="wrap" style="max-width:860px"><div class="the" id="choi"></div></div></section>'+
'<section class="khoi nen2" id="tro-choi"><div class="wrap"><div class="tieu-de-khoi"><span class="mu">Trò chơi tương tác</span><h2>Chơi thêm: Linh hoạt trong từng môn &amp; Bốn triết gia</h2><p>Hai bộ trò chơi ngắn, chơi được khi không có mạng: mỗi bộ gồm 4 màn nhỏ để luyện tập linh hoạt trong môn học và qua các triết gia.</p></div><div class="luoi c2"><a class="the lien" href="games/janus-mon-hoc/index.html" target="_blank" rel="noopener"><h3>🎓 Linh hoạt trong từng môn</h3><p class="mb0">Toán · Ngữ văn · Lịch sử · Khoa học — bốn môn, bốn cách xoay chiều.</p></a><a class="the lien" href="games/janus-triet-gia/index.html" target="_blank" rel="noopener"><h3>🏛️ Bốn triết gia Xoay Chiều</h3><p class="mb0">Socrates · Heraclitus · Trang Tử · Epictetus — bốn tuần, bốn lần xoay chiều.</p></a></div></div></section>';
var c=document.getElementById('choi');
function thanh(){return '<div style="display:flex;justify-content:space-between;font-size:.85rem;font-weight:700;margin-bottom:6px"><span>Tình huống '+Math.min(st.i+1,DS.length)+'/'+DS.length+'</span><span>⭐ Điểm hành trình: '+st.diem+'</span></div><div class="thanh-tien"><i style="width:'+(st.i/DS.length*100)+'%"></i></div>';}
function nutLC(ds,ten){return '<div class="lua-chon">'+ds.map(function(l,k){return '<button data-'+ten+'="'+k+'">'+String.fromCharCode(65+k)+'. '+esc(l.text)+'</button>';}).join('')+'</div>';}
function ve(){if(st.i>=DS.length)return ketThuc();var t=DS[st.i];
 c.innerHTML=thanh()+'<div class="mt">'+U.tagMat(t.mat)+'</div><h2 style="margin-top:6px">'+esc(t.tieuDe)+'</h2><p style="font-size:1.05rem">'+esc(t.tinhHuong)+'</p><p><b>Bước 1. Em chọn cách nào?</b></p>'+nutLC(t.luaChon,'a')+'<div id="sau1"></div>';
 U.$$('[data-a]',c).forEach(function(b){b.onclick=function(){var l=t.luaChon[+b.dataset.a];U.$$('[data-a]',c).forEach(function(x){x.disabled=true;});b.classList.add('chon');st.diem+=l.diem;var r={mat:t.mat,lan1:l.text,d1:l.diem};
  document.getElementById('sau1').innerHTML='<div class="phan-hoi"><b>Phản hồi:</b> '+esc(l.phanHoi)+'</div><div class="du-kien"><b>📨 '+esc(t.duKien)+'</b></div><p><b>Bước 2. Với dữ kiện mới, em điều chỉnh thế nào?</b></p>'+nutLC(t.dieuChinh,'b')+'<div id="sau2"></div>';
  U.$$('[data-b]',c).forEach(function(b2){b2.onclick=function(){var l2=t.dieuChinh[+b2.dataset.b];U.$$('[data-b]',c).forEach(function(x){x.disabled=true;});b2.classList.add('chon');st.diem+=l2.diem;r.lan2=l2.text;r.d2=l2.diem;st.ket.push(r);
   document.getElementById('sau2').innerHTML='<div class="phan-hoi"><b>Phản hồi:</b> '+esc(l2.phanHoi)+'</div><div class="the" style="background:#fffaf0;margin-top:12px"><b>💭 Phản tư:</b> '+esc(t.phanTu)+'<textarea class="o-nhap mt" data-khoa="xc-ch-'+st.i+'" placeholder="Viết vài dòng (lưu trên máy này)"></textarea></div><div class="hang-nut mt"><button class="nut chinh" id="tiep">'+(st.i<DS.length-1?'Tình huống tiếp →':'Xem tổng kết →')+'</button></div>';
   document.getElementById('tiep').onclick=function(){st.i++;ve();c.scrollIntoView({behavior:'smooth'});};
   document.getElementById('sau2').scrollIntoView({behavior:'smooth',block:'nearest'});};});
  document.getElementById('sau1').scrollIntoView({behavior:'smooth',block:'nearest'});};});}
function ketThuc(){var max=DS.length*6;
 c.innerHTML=thanh()+'<h2 class="mt">🎉 Hoàn thành hành trình!</h2><p>Em được <b>'+st.diem+'/'+max+'</b> điểm hành trình. Đây chỉ là điểm trò chơi, không phải điểm năng lực.</p>'+
 '<div class="cuon-ngang"><table><thead><tr><th>Thành tố</th><th>Lựa chọn đầu</th><th>Sau dữ kiện mới</th></tr></thead><tbody>'+st.ket.map(function(r){return '<tr><td>'+U.tagMat(r.mat)+'</td><td>'+esc(r.lan1)+'</td><td>'+esc(r.lan2)+(r.d2>r.d1?' <span class="tag t1">điều chỉnh tốt hơn</span>':'')+'</td></tr>';}).join('')+'</tbody></table></div>'+
 '<p class="mt">Điều quan trọng không phải chọn đúng ngay từ đầu, mà là <b>đổi cách khi có căn cứ, nhưng giữ mục tiêu học tập</b>.</p><div class="hang-nut"><button class="nut cam" id="lai">↺ Chơi lại</button>'+U.nutNhatKy('chinh','Ghi vào nhật ký phản tư')+'</div>';
 document.getElementById('lai').onclick=function(){st={i:0,buoc:0,diem:0,ket:[]};ve();};}
ve();
})();
