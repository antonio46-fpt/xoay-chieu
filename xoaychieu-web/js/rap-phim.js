(function(){var U=XCU,XC=window.XC,esc=U.esc;
var m=document.getElementById('noi-dung');
function ytId(u){if(!u)return '';var r=String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);return r?r[1]:(/^[\w-]{11}$/.test(u)?u:'');}
m.innerHTML='<div class="dau-trang"><div class="wrap">'+U.tieuDePH('cinema')+'<p>Phim hoạt hình do nhóm thực hiện. Phim MP4 nằm sẵn trong website nên xem được khi mất mạng; bản YouTube cần Internet.</p></div></div>'+
'<section class="khoi" style="padding-top:28px"><div class="wrap"><div class="ban-phim"><div><div id="man-hinh"></div></div><div class="the" id="thong-tin"></div></div>'+
'<div class="the mt" id="suy-ngam"></div>'+
'<h2 class="mt" style="margin-top:36px">Danh sách phim</h2><div class="luoi c3" id="ds-phim">'+
 XC.phim.map(function(p){return '<button class="the lien" style="text-align:left;cursor:pointer" data-phim="'+esc(p.id)+'" id="'+esc(p.id)+'"><div class="anh-dau"><img loading="lazy" src="'+esc(p.anh)+'" alt=""></div><h3>'+esc(p.tieuDe)+'</h3><p class="mb0">⏱ '+esc(p.thoiLuong||'')+(p.mp4?' · MP4':'')+(ytId(p.youtube)?' · YouTube':'')+'</p></button>';}).join('')+'</div></div></section>';
function chieu(id,nguon){var p=XC.phim.filter(function(x){return x.id===id;})[0]||XC.phim[0];var yt=ytId(p.youtube);
 nguon=nguon||(p.mp4?'mp4':'yt');
 var mh=document.getElementById('man-hinh');
 var tab=(p.mp4&&yt)?'<div class="tab"><button data-nguon="mp4" class="'+(nguon==='mp4'?'dang':'')+'">Phim trong máy (MP4)</button><button data-nguon="yt" class="'+(nguon==='yt'?'dang':'')+'">YouTube</button></div>':'';
 var khung;
 if(nguon==='mp4'&&p.mp4)khung='<div class="khung-video'+(p.doc?' doc':'')+'"><video controls preload="metadata" playsinline poster="'+esc(p.anh)+'" src="'+esc(p.mp4)+'"></video></div>';
 else if(yt)khung='<div class="khung-video'+(p.doc?' doc':'')+'">'+(navigator.onLine?'<iframe src="https://www.youtube-nocookie.com/embed/'+yt+'?rel=0" title="'+esc(p.tieuDe)+'" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>':'<div class="trong">Đang ngoại tuyến nên không phát được YouTube.</div>')+'</div>';
 else khung='<div class="khung-video"><div class="trong">🎞️ Chưa có video cho tập này.<br>Quản trị viên thêm file MP4 hoặc link YouTube trong trang Quản trị.</div></div>';
 mh.innerHTML=tab+khung;
 var v=mh.querySelector('video');if(v)v.onerror=function(){mh.querySelector('.khung-video').innerHTML='<div class="trong">Không tìm thấy file video '+esc(p.mp4)+'.'+(yt?' Hãy chọn tab YouTube.':'')+'</div>';};
 U.$$('[data-nguon]',mh).forEach(function(b){b.onclick=function(){chieu(p.id,b.dataset.nguon);};});
 document.getElementById('thong-tin').innerHTML='<span class="mu" style="font-size:.78rem;font-weight:800;color:var(--cam)">ĐANG CHIẾU</span><h2 style="font-size:1.35rem">'+esc(p.tieuDe)+'</h2><p>'+esc(p.moTa)+'</p>'+
  (p.nangLuc&&p.nangLuc.length?'<b style="font-size:.9rem">Năng lực liên quan</b><div style="margin-top:6px">'+p.nangLuc.map(U.tagMat).join('')+'</div>':'')+
  (p.goiYGiaoVien?'<div class="hop-luu-y xanh mt" style="font-size:.88rem">🧑‍🏫 '+esc(p.goiYGiaoVien)+'</div>':'');
 document.getElementById('suy-ngam').innerHTML='<h2 style="font-size:1.3rem">💭 Câu hỏi suy ngẫm</h2>'+U.oPhanTu(p.id,p.cauHoi||[])+'<div class="hang-nut">'+U.nutNhatKy('chinh','Ghi vào nhật ký phản tư')+'</div>';
 U.$$('[data-phim]').forEach(function(b){b.style.outline=b.dataset.phim===p.id?'3px solid var(--teal)':'';});
}
U.$$('[data-phim]').forEach(function(b){b.onclick=function(){chieu(b.dataset.phim);history.replaceState(null,'','#'+b.dataset.phim);window.scrollTo({top:document.getElementById('man-hinh').getBoundingClientRect().top+scrollY-90,behavior:'smooth'});};});
chieu(location.hash?location.hash.slice(1):XC.phim[0].id);
})();
