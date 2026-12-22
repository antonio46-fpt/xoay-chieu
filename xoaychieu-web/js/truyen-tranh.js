(function(){var U=XCU,XC=window.XC,esc=U.esc;
var m=document.getElementById('noi-dung');
var TT='truyen-tranh-tuong-tac/';
// Các bộ đã có bản tương tác: không lặp lại ở thư viện đọc theo trang (PDF vẫn giữ trong thẻ tương tác).
var DA_TUONG_TAC={'tam-cam':1,'cau-chuyen-vi-than':1,'cau-chuyen-dan-gian':1};
var PDF_TUONG_TAC={'cac-vi-than':'assets/pdf/truyen-cau-chuyen-cac-vi-than.pdf','nhan-vat-dan-gian':'assets/pdf/truyen-cau-chuyen-dan-gian.pdf','tam-cam':'assets/pdf/truyen-tam-cam-o-truong-nui.pdf'};
var catalog=(window.COMIC_CATALOG&&window.COMIC_CATALOG.sets)||[];
var bo={};XC.truyen.forEach(function(t){if(DA_TUONG_TAC[t.id])return;(bo[t.bo]=bo[t.bo]||[]).push(t);});

var h='<div class="dau-trang"><div class="wrap">'+U.tieuDePH('comics')+'<p>Đọc từng khung tranh, dừng lại ở các Điểm Xoay Chiều để tự chọn cách xử lý, xem điều gì xảy ra và thắp sáng đèn lồng cuối mỗi mẩu chuyện. Thư viện vẫn giữ các bộ đọc theo trang và album ảnh để thầy cô in hoặc chiếu trên lớp.</p></div></div>';

if(catalog.length){
 h+='<section class="khoi" id="truyen-tuong-tac"><div class="wrap">'+
  '<div class="tieu-de-khoi"><span class="mu">Agility Comics · Bản tương tác</span><h2>Truyện tranh tương tác</h2>'+
  '<p>Bốn bộ truyện rẽ nhánh: em tự chọn ở mỗi Điểm Xoay Chiều, xem phản hồi rồi đi tiếp. Tiến độ thắp đèn lồng và ghi chú phản tư được lưu ngay trên trình duyệt của máy đang đọc.</p></div>'+
  '<div class="hop-luu-y xanh tt-cua-so"><div><b>🏮 Đọc trọn bộ:</b> mở danh mục tương tác để theo dõi tiến độ thắp đèn qua cả 4 bộ truyện.</div>'+
  '<a class="nut chinh nho" href="'+TT+'index.html">Mở danh mục 4 bộ truyện tương tác →</a></div>'+
  '<div class="luoi c4">'+
  catalog.map(function(s){
   var href=TT+esc(s.href);var pdf=PDF_TUONG_TAC[s.id];
   return '<article class="the tt-the" id="tt-'+esc(s.id)+'">'+
    '<a class="anh-dau doc" href="'+href+'" aria-label="Đọc '+esc(s.title)+'"><img loading="lazy" src="'+TT+esc(s.cover)+'" alt="Bìa '+esc(s.title)+'"></a>'+
    '<span class="tag t4">'+esc(s.badge)+'</span>'+
    '<h3><a href="'+href+'">'+esc(s.title)+'</a></h3>'+
    '<p>'+esc(s.description)+'</p>'+
    '<p class="tt-meta"><b>📖 '+s.episodeIds.length+' '+esc(s.unitLabel||'mẩu chuyện')+'</b><br><b>✦ '+s.choiceCount+' Điểm Xoay Chiều</b></p>'+
    '<div class="tt-tags">'+s.steps.map(function(st){return '<span class="tag">'+esc(st)+'</span>';}).join('')+'</div>'+
    '<div class="hang-nut"><a class="nut chinh nho" href="'+href+'">Đọc &amp; tương tác →</a>'+(pdf?'<a class="nut nhe nho" href="'+esc(pdf)+'" download>⬇ PDF</a>':'')+'</div>'+
    '</article>';
  }).join('')+'</div></div></section>';
}

h+=Object.keys(bo).map(function(b,bi){return '<section class="khoi'+(bi%2?' nen2':'')+'"><div class="wrap"><div class="tieu-de-khoi"><span class="mu">Thư viện · Đọc theo trang &amp; album ảnh</span><h2>'+esc(b)+'</h2></div><div class="luoi c3">'+
  bo[b].map(function(t){return '<article class="the" id="'+esc(t.id)+'"><div class="anh-dau doc"><img loading="lazy" src="'+esc(t.bia)+'" alt="Bìa '+esc(t.tieuDe)+'"></div><h3>'+esc(t.tieuDe)+'</h3><p>'+esc(t.moTa)+'</p><div>'+(t.nangLuc||[]).map(U.tagMat).join('')+'</div>'+
   '<p style="font-size:.85rem;margin-top:8px">'+t.trang.length+' trang</p><div class="hang-nut">'+(t.trang.length?'<button class="nut chinh nho" data-doc="'+esc(t.id)+'">📖 Đọc truyện</button>':'<span class="tag">Chờ bổ sung trang</span>')+
   (t.pdf?'<a class="nut nhe nho" href="'+esc(t.pdf)+'" download>⬇ PDF</a>':'')+'</div></article>';}).join('')+'</div></div></section>';}).join('');

m.innerHTML=h;
function doc(id){var t=XC.truyen.filter(function(x){return x.id===id;})[0];if(!t||!t.trang.length)return;
 U.trinhXem({tieuDe:t.tieuDe,trang:t.trang,pdf:t.pdf,cuoi:t.cauHoi&&t.cauHoi.length?function(d){d.innerHTML='<h2>💭 Câu hỏi phản tư</h2><p>'+esc(t.tieuDe)+'</p>'+U.oPhanTu(t.id,t.cauHoi)+'<div class="hang-nut">'+U.nutNhatKy('chinh','Ghi vào nhật ký phản tư')+'</div>';}:null});}
U.$$('[data-doc]').forEach(function(b){b.onclick=function(){doc(b.dataset.doc);};});
if(location.hash){var e=document.getElementById(location.hash.slice(1));if(e){setTimeout(function(){e.scrollIntoView({block:'center'});e.style.boxShadow='0 0 0 4px var(--vang)';},200);}}
})();
