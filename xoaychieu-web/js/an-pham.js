(function(){var U=XCU,XC=window.XC,esc=U.esc;
var m=document.getElementById('noi-dung');
var lich=XC.anPham.filter(function(a){return a.id==='lich-2027';})[0];
function qr(a){return a.qr?'<img class="ma-qr" src="'+esc(a.qr)+'" alt="Mã QR '+esc(a.ten)+'" style="object-fit:contain">':'';}
m.innerHTML='<div class="dau-trang"><div class="wrap">'+U.tieuDePH('everyday')+'<p>Xem trước, phóng to, tải bản PDF. Ấn phẩm chưa có file sẽ ghi rõ “chờ bổ sung”.</p></div></div>'+
(lich?'<section class="khoi" id="lich-2027" style="padding-top:24px"><div class="wrap"><div class="ban-the"><div><span class="tag t2">'+esc(lich.loai)+'</span><h2>'+esc(lich.ten)+'</h2><p>'+esc(lich.moTa)+'</p>'+
 '<div class="hang-nut"><button class="nut chinh" data-xem="lich-2027">🔍 Xem từng trang</button>'+(lich.pdf?'<a class="nut nhe" href="'+esc(lich.pdf)+'" download>⬇ Tải PDF</a>':'')+'</div>'+(lich.ghiChuPdf?'<p style="font-size:.85rem;color:var(--nhat);margin-top:8px">'+esc(lich.ghiChuPdf)+'</p>':'')+qr(lich)+'</div>'+
 '<button class="the lien" style="padding:10px;cursor:zoom-in" data-xem="lich-2027"><img src="'+esc(lich.trang[0])+'" alt="Bìa lịch để bàn 2027" style="border-radius:10px"></button></div>'+
 '<div class="luoi-anh mt">'+lich.trang.map(function(p,i){return '<button data-xem="lich-2027" data-trang="'+i+'"><img loading="lazy" src="'+esc(p.replace('assets/lich/','assets/lich/nho/'))+'" alt="Lịch trang '+(i+1)+'"></button>';}).join('')+'</div></div></section>':'')+
'<section class="khoi nen2"><div class="wrap"><h2>Các ấn phẩm khác</h2><div class="luoi c3">'+
 XC.anPham.filter(function(a){return a!==lich;}).map(function(a){var co=a.trang&&a.trang.length;
  return '<article class="the" id="'+esc(a.id)+'" style="scroll-margin-top:90px">'+(a.anh?'<div class="anh-dau"><img loading="lazy" src="'+esc(a.anh)+'" alt="'+esc(a.ten)+'"></div>':'<div class="anh-dau" style="display:grid;place-items:center;font-size:3rem">🔑</div>')+
  '<span class="tag">'+esc(a.loai)+'</span><h3>'+esc(a.ten)+'</h3><p>'+esc(a.moTa)+'</p><div class="hang-nut">'+(a.lienKet?'<a class="nut cam nho" href="'+esc(a.lienKet)+'">🖼 Mở phiếu tương tác</a>':'')+(co?'<button class="nut chinh nho" data-xem="'+esc(a.id)+'">🔍 Xem</button>':'')+
  (a.pdf?'<a class="nut nhe nho" href="'+esc(a.pdf)+'" download>⬇ PDF</a>':'')+(!co&&!a.pdf?'<span class="tag t3">Chờ bổ sung</span>':'')+'</div>'+qr(a)+'</article>';}).join('')+'</div></div></section>';
U.$$('[data-xem]').forEach(function(b){b.onclick=function(){var a=XC.anPham.filter(function(x){return x.id===b.dataset.xem;})[0];U.trinhXem({tieuDe:a.ten,trang:a.trang,pdf:a.pdf,batDau:+(b.dataset.trang||0)});};});
if(location.hash){var e=document.getElementById(location.hash.slice(1));if(e)setTimeout(function(){e.scrollIntoView();},150);}
})();
