(function(){var U=XCU,XC=window.XC,esc=U.esc;
var m=document.getElementById('noi-dung');
var bo={};XC.truyen.forEach(function(t){(bo[t.bo]=bo[t.bo]||[]).push(t);});
m.innerHTML='<div class="dau-trang"><div class="wrap">'+U.tieuDePH('comics')+'<p>Đọc từng trang, phóng to (nút ＋, lăn chuột, chụm hai ngón hoặc chạm đúp), vuốt hoặc dùng phím mũi tên để lật trang. Cuối mỗi tập có câu hỏi phản tư.</p></div></div>'+
 Object.keys(bo).map(function(b){return '<section class="khoi"><div class="wrap"><div class="tieu-de-khoi"><span class="mu">Bộ truyện</span><h2>'+esc(b)+'</h2></div><div class="luoi c3">'+
  bo[b].map(function(t){return '<article class="the" id="'+esc(t.id)+'"><div class="anh-dau doc"><img loading="lazy" src="'+esc(t.bia)+'" alt="Bìa '+esc(t.tieuDe)+'"></div><h3>'+esc(t.tieuDe)+'</h3><p>'+esc(t.moTa)+'</p><div>'+(t.nangLuc||[]).map(U.tagMat).join('')+'</div>'+
   '<p style="font-size:.85rem;margin-top:8px">'+t.trang.length+' trang</p><div class="hang-nut">'+(t.trang.length?'<button class="nut chinh nho" data-doc="'+esc(t.id)+'">📖 Đọc truyện</button>':'<span class="tag">Chờ bổ sung trang</span>')+
   (t.pdf?'<a class="nut nhe nho" href="'+esc(t.pdf)+'" download>⬇ PDF</a>':'')+'</div></article>';}).join('')+'</div></div></section>';}).join('');
function doc(id){var t=XC.truyen.filter(function(x){return x.id===id;})[0];if(!t||!t.trang.length)return;
 U.trinhXem({tieuDe:t.tieuDe,trang:t.trang,pdf:t.pdf,cuoi:t.cauHoi&&t.cauHoi.length?function(d){d.innerHTML='<h2>💭 Câu hỏi phản tư</h2><p>'+esc(t.tieuDe)+'</p>'+U.oPhanTu(t.id,t.cauHoi)+'<div class="hang-nut">'+U.nutNhatKy('chinh','Ghi vào nhật ký phản tư')+'</div>';}:null});}
U.$$('[data-doc]').forEach(function(b){b.onclick=function(){doc(b.dataset.doc);};});
if(location.hash){var e=document.getElementById(location.hash.slice(1));if(e){setTimeout(function(){e.scrollIntoView({block:'center'});e.style.boxShadow='0 0 0 4px var(--vang)';},200);}}
})();
