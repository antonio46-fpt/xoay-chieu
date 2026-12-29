/* Phần dùng chung: đầu trang, chân trang, chong chóng, trình xem ảnh, nhật ký. */
(function(){
'use strict';
// 1. Bản nháp từ trang Quản trị (chỉ trên máy đang dùng)
var banNhap=null;
try{var s=localStorage.getItem('xc-ban-nhap');if(s){banNhap=JSON.parse(s);}}catch(e){}
if(banNhap&&banNhap.caiDat){window.XC_GOC=window.XC;window.XC=banNhap;}
var XC=window.XC||{};
var CD=XC.caiDat||{};
// Song ngữ Việt / Anh cho phần khung (nếu trang có nạp js/ngon-ngu.js)
var NN=window.XC_NN||null;
function enNN(){return !!(NN&&NN.en());}
function T(k){return NN?NN.t(k):k;}
function enDL(){return (NN&&NN.enData)||{};}
function cd(k){return enNN()&&enDL().caiDat&&enDL().caiDat[k]!=null?enDL().caiDat[k]:(CD[k]||'');}
function enPH(p){return enNN()&&enDL().phanHe&&enDL().phanHe[p.id]||null;}
function phu(t){if(!enNN())return t[1];if(t[0]==='index.html')return T('home.sub');var p=PH.filter(function(x){return x.trang===t[0];})[0];var e=p&&enPH(p);return e?e.vi:t[1];}
function enHL(t){return enNN()&&enDL().hocLieu&&enDL().hocLieu[t[0]]||null;}

function laNgoai(u){return /^https?:\/\//i.test(String(u||''));}
function thuocTinhNgoai(u){return laNgoai(u)?' target="_blank" rel="noopener"':'';}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function $(q,r){return (r||document).querySelector(q);}
function $$(q,r){return Array.prototype.slice.call((r||document).querySelectorAll(q));}
function el(html){var d=document.createElement('div');d.innerHTML=html.trim();return d.firstChild;}
function thongBao(t){var b=$('.thong-bao-noi');if(!b){b=el('<div class="thong-bao-noi" role="status"></div>');document.body.appendChild(b);}b.textContent=t;b.classList.add('hien');clearTimeout(b._t);b._t=setTimeout(function(){b.classList.remove('hien');},2600);}
function taiFile(ten,noiDung,kieu){var blob=new Blob([noiDung],{type:kieu||'text/plain;charset=utf-8'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=ten;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);}
function csv(rows){return '\ufeff'+rows.map(function(r){return r.map(function(v){v=v==null?'':String(v);return /[",\n;]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(',');}).join('\r\n');}
var MAU_MAT={'Tự nhận thức':'t1','Linh hoạt tư duy':'t2','Linh hoạt con người':'t3','Linh hoạt thay đổi':'t4','Linh hoạt kết quả':'t5'};
function tagMat(m){return '<span class="tag '+(MAU_MAT[m]||'')+'">'+esc(m)+'</span>';}

// 2. Chong chóng SVG
function chongChong(opt){
  opt=opt||{};var nhan=opt.nhan!==false;var mau=['#13807f','#f2b531','#ea7333','#2f6db5'];
  var ten=[T('cc.ten.0'),T('cc.ten.1'),T('cc.ten.2'),T('cc.ten.3')];
  var canh='',chu='';
  for(var k=0;k<4;k++){
    canh+='<path class="canh" data-canh="'+k+'" transform="rotate('+(k*90)+')" d="M0 0 L0 -104 C46 -104 82 -70 82 -26 Q 40 -10 0 0Z" fill="'+mau[k]+'"/>'+
          '<path transform="rotate('+(k*90)+')" d="M0 0 L0 -104 C14 -80 18 -40 0 0Z" fill="rgba(0,0,0,.12)" pointer-events="none"/>';
    if(nhan){var a=(k*90-58)*Math.PI/180,r=62;var x=Math.cos(a)*r,y=Math.sin(a)*r;
      chu+='<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" font-weight="800" font-size="'+(ten[k].length>4?11.5:14)+'" fill="'+(k==1?'#1e2b45':'#fff')+'" pointer-events="none">'+ten[k]+'</text>';}
  }
  var tam='<circle r="24" fill="#fffdf8" stroke="#1e2b45" stroke-width="3"/>'+(nhan?'<text y="-3" text-anchor="middle" font-size="8.5" font-weight="800" fill="#1e2b45">'+T('cc.truc.1')+'</text><text y="8" text-anchor="middle" font-size="8.5" font-weight="800" fill="#1e2b45">'+T('cc.truc.2')+'</text>':'<circle r="6" fill="#1e2b45"/>');
  // nhãn có chữ: lắc nhẹ để chữ luôn đọc được; không nhãn: xoay tròn
  var cls=opt.xoay===false?'':(nhan?'canh-lac':'canh-xoay');
  return '<svg viewBox="-130 -130 260 '+(opt.can?380:260)+'" role="img" aria-label="'+esc(T('cc.aria'))+'">'+
    (opt.can?'<rect x="-5" y="20" width="10" height="225" rx="5" fill="#7a5a3a"/>':'')+
    '<g class="'+cls+'">'+canh+chu+'</g>'+tam+'</svg>';
}
// 3. Núi đá vôi xứ Lạng + hoa hồi
function nui(){return '<div class="nui" aria-hidden="true"><svg viewBox="0 0 1440 190" preserveAspectRatio="none">'+
 '<path fill="#cfe4dc" d="M0 120 C60 60 90 50 130 95 C160 40 200 20 240 80 C270 50 300 45 330 100 C380 30 420 10 470 85 C500 60 540 55 570 105 C620 40 670 25 720 90 C760 50 800 40 840 100 C890 35 940 20 990 85 C1030 55 1070 50 1100 100 C1150 45 1200 30 1250 90 C1290 60 1330 55 1370 100 C1400 80 1420 75 1440 90 L1440 190 L0 190Z"/>'+
 '<path fill="#9cc9bb" d="M0 150 C50 100 90 95 120 135 C160 90 210 70 250 128 C300 95 340 92 380 140 C430 85 480 70 520 130 C570 100 610 95 650 140 C700 90 750 80 790 135 C840 100 880 98 920 142 C970 92 1020 82 1060 136 C1110 105 1150 100 1190 145 C1240 95 1290 88 1330 138 C1380 110 1410 108 1440 125 L1440 190 L0 190Z"/>'+
 '<path fill="#5f9e8c" d="M0 172 C80 150 160 150 240 168 C320 150 420 148 520 170 C620 152 720 150 820 172 C920 154 1020 152 1120 170 C1220 156 1320 154 1440 168 L1440 190 L0 190Z"/></svg></div>';}
function hoaHoi(size,style){var p='';for(var i=0;i<8;i++){p+='<g transform="rotate('+(i*45)+')"><path d="M0 -6 C7 -14 8 -30 0 -40 C-8 -30 -7 -14 0 -6Z" fill="#a0552b"/><ellipse cx="0" cy="-26" rx="3.2" ry="5" fill="#e3a35d"/></g>';}
 return '<svg class="hoa-hoi xoay-nhe" style="'+(style||'')+'" width="'+size+'" height="'+size+'" viewBox="-44 -44 88 88" aria-hidden="true">'+p+'<circle r="6" fill="#6e3518"/></svg>';}

// 4. Đầu trang & menu (9 phân hệ lấy từ XC.phanHe)
var PH=XC.phanHe||[];
var TRANG=[['index.html','Trang chủ','🏠','Home']].concat(PH.map(function(p){return [p.trang,p.vi,p.bieu,p.en];}));
// Học liệu mở: các trang học liệu tương tác đặt trong thư mục website.
var HOC_LIEU=[
 ['ngu-lieu-tia-sang.html','📰','Ngữ liệu từ Tia Sáng','20 ngữ liệu nghị luận xã hội, lọc theo chủ đề, có gợi ý đề.'],
 ['ngu-lieu-goc-nhin.html','📰','Ngữ liệu từ Góc nhìn','20 ngữ liệu nghị luận xã hội từ mục Góc nhìn VnExpress.'],
 ['tram-tranh-bien-ngu-van.html','📖','Trạm tranh biện Ngữ văn','13 trạm tương tác: đọc ngữ liệu, chọn phe, viết lí lẽ, đổi phe.'],
 ['hoc-lieu-cao-khao.html','📝','Đọc đề Cao khảo Trung Quốc','Sáu buổi tự học về đề Ngữ văn Cao khảo, kho 44 đề Viết 2000–2026, 8 đề thử sức.'],
 ['doi-thoai-triet-gia.html','💬','Đối thoại với nhà tư tưởng','Bảy bàn tròn với ba nhà tư tưởng Đông – Tây – Việt Nam, gắn với đề Viết Cao khảo.'],
 ['doi-thoai-tac-pham-kinh-dien.html','📚','Đối thoại với tác phẩm kinh điển','15 phòng đối thoại: mỗi phòng một tác phẩm văn học hoặc bộ phim, ba nhân vật để hỏi, nghe và phản biện.'],
 ['xuong-chuyen-the-van-hoc.html','🎬','Xưởng chuyển thể văn học','Mười nhiệm vụ chuyển thể tác phẩm sang loại hình nghệ thuật khác hoặc viết kết thúc giả định; bài viết lưu trên máy.'],
 ['hoc-lieu-viet-thu-upu/index.html','✉️','Viết thư, xoay chiều','41 chủ đề viết thư quốc tế UPU: viết bản 1, đọc và góp ý thư đoạt giải cùng năm, làm nhiệm vụ xoay chiều rồi viết bản 2.'],
 ['phong-tranh-3d/index.html','🏛️','Phòng tranh 3D: Em nghĩ gì về tranh danh hoạ?','Tham quan phòng tranh 3D với 18 kiệt tác hội hoạ thế giới: đi lại trong phòng, mở tranh, viết cảm nhận và lưu bài.'],
 ['tranh-danh-hoa-tuong-tac/index.html','🖼️','Em nghĩ gì về tranh danh hoạ?','Phiếu tương tác với 18 kiệt tác hội hoạ thế giới: quan sát, viết cảm nhận, lưu bài.']
];
function dauTrang(){
  var ten=(location.pathname.split('/').pop()||'index.html');
  var lk=function(t){return '<a href="'+esc(t[0])+'" title="'+esc(t[1])+'"'+(!laNgoai(t[0])&&t[0]===ten?' class="dang" aria-current="page"':'')+thuocTinhNgoai(t[0])+'>'+esc(t[3].replace('Agility ',''))+'</a>';};
  var h='<header class="dau"><div class="wrap"><a class="thuonghieu" href="index.html"><img src="assets/img/logo.png" alt="Logo Xoay Chiều" width="40" height="40"><span><b>XOAY CHIỀU</b><small>AGILITY LAB</small></span></a>'+
   '<nav class="menu" aria-label="'+esc(T('nav.phanhe'))+'">'+TRANG.slice(1).map(lk).join('')+'</nav>'+
   '<button class="nut-tour" type="button" data-tour-bat>'+esc(T('nut.tour'))+'</button>'+
   '<button class="nut-nn" type="button" data-doi-ngon-ngu aria-label="'+esc(T('nn.aria'))+'">'+esc(T('nn.doi'))+'</button>'+
   '<button class="nut-menu" aria-expanded="false" aria-controls="bang-menu">'+esc(T('nut.menu'))+'</button></div></header>'+
   '<nav class="bang-menu" id="bang-menu" aria-label="Mục lục"><button class="nut-nn" type="button" data-doi-ngon-ngu>'+esc(T('nn.doiDay'))+'</button><p class="nhom-ten">'+esc(T('nav.hoclieu'))+'</p>'+HOC_LIEU.map(function(t){var e=enHL(t);return '<a href="'+esc(t[0])+'"'+(!laNgoai(t[0])&&t[0]===ten?' class="dang"':'')+thuocTinhNgoai(t[0])+'><span class="so">'+t[1]+'</span><span><b>'+esc(e?e.ten:t[2])+'</b><small>'+esc(e?e.moTa:t[3])+'</small></span></a>';}).join('')+
   '<p class="nhom-ten">'+esc(T('nav.phanhe'))+'</p>'+TRANG.map(function(t){return '<a href="'+esc(t[0])+'"'+(!laNgoai(t[0])&&t[0]===ten?' class="dang"':'')+thuocTinhNgoai(t[0])+'><span class="so">'+t[2]+'</span><span><b>'+esc(t[3])+'</b><small>'+esc(phu(t))+'</small></span></a>';}).join('')+
   '<a href="#" data-tour-bat><span class="so">▶</span><span><b>'+esc(T('nav.tour'))+'</b><small>'+esc(T('nav.tourSub'))+'</small></span></a></nav>';
  document.body.insertAdjacentHTML('afterbegin',h);
  var nm=$('.nut-menu');nm.onclick=function(){var b=$('#bang-menu');b.classList.toggle('mo');nm.setAttribute('aria-expanded',b.classList.contains('mo'));nm.textContent=b.classList.contains('mo')?T('nut.close'):T('nut.menu');};
  document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-doi-ngon-ngu]');if(!b||!NN)return;NN.dat(NN.en()?'vi':'en');location.reload();});
  if(banNhap){document.body.insertAdjacentHTML('afterbegin','<div class="thanh-bao">'+esc(T('nhap.dangXem'))+'<button id="bo-nhap">'+esc(T('nhap.bo'))+'</button></div>');
    $('#bo-nhap').onclick=function(){localStorage.removeItem('xc-ban-nhap');location.reload();};}
  function mang(){var c=$('.ngoai-tuyen');if(!navigator.onLine){if(!c)document.body.insertAdjacentHTML('afterbegin','<div class="thanh-bao ngoai-tuyen">'+esc(T('ngoaituyen'))+'</div>');}else if(c)c.remove();}
  window.addEventListener('online',mang);window.addEventListener('offline',mang);mang();
}
function chanTrang(){
  var h='<footer class="chan"><div class="wrap"><div class="luoi"><div><div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><img src="assets/img/logo.png" alt="" width="44" height="44" style="background:#fff;border-radius:12px;padding:3px"><b style="font-size:1.1rem">'+esc(CD.tenDayDu||'')+'</b></div>'+
   '<p style="color:#ffd77a;font-weight:700;margin-bottom:4px">'+esc(cd('dinhDanh'))+'</p><p style="color:#c9d0e2">'+esc(cd('slogan'))+'<br>'+esc(cd('thongDiep'))+'</p><small>'+esc(cd('dongChanTrang'))+'</small></div>'+
   '<div><b>'+esc(T('chan.phanhe'))+'</b><ul>'+TRANG.slice(1).map(function(t){return '<li><a href="'+esc(t[0])+'"'+thuocTinhNgoai(t[0])+'>'+esc(t[3])+'</a> <small>'+esc(phu(t))+'</small></li>';}).join('')+'</ul></div>'+
   '<div><b>'+esc(T('chan.hoclieu'))+'</b><ul>'+HOC_LIEU.map(function(t){var e=enHL(t);return '<li><a href="'+esc(t[0])+'"'+thuocTinhNgoai(t[0])+'>'+esc(e?e.ten:t[2])+'</a></li>';}).join('')+'</ul></div>'+
   '<div><b>'+esc(T('chan.duan'))+'</b><ul>'+TRANG.slice(6).map(function(t){return '<li><a href="'+esc(t[0])+'"'+thuocTinhNgoai(t[0])+'>'+esc(t[3])+'</a> <small>'+esc(phu(t))+'</small></li>';}).join('')+
   '<li><a href="index.html#lan-toa">'+esc(T('chan.lantoa'))+'</a></li>'+(CD.fanpageUrl?'<li><a href="'+esc(CD.fanpageUrl)+'" target="_blank" rel="noopener">'+esc(T('chan.fanpage'))+'</a></li>':'')+'</ul></div></div>'+
   '<p class="mt"><small>'+esc(T('chan.riengTu'))+'</small></p></div></footer>';
  document.body.insertAdjacentHTML('beforeend',h);
}
// 4b. Trải nghiệm ngay: tham quan có hướng dẫn qua các phân hệ
var TOUR=[{trang:'index.html',neo:'#cc-hero',noi:T('tour.chao')}]
 .concat(PH.filter(function(p){return !laNgoai(p.trang);}).map(function(p){var e=enPH(p);return {trang:p.trang,noi:enNN()&&e?p.en+': '+e.vi+'. '+e.moTa:p.en+' · '+p.vi+'. '+p.moTa};}))
 .concat([{trang:'index.html',neo:'#lan-toa',noi:T('tour.het')}]);
function tour(){var i=-1;try{i=+sessionStorage.getItem('xc-tour');if(sessionStorage.getItem('xc-tour')===null)i=-1;}catch(e){}
  if(i<0||i>=TOUR.length)return;var t=TOUR[i];var ten=(location.pathname.split('/').pop()||'index.html');
  if(t.trang!==ten){location.href=t.trang;return;}
  var b=el('<div class="thanh-tour" role="dialog" aria-label="'+esc(T('nav.tour'))+'"><div class="tt-so">'+(i+1)+'/'+TOUR.length+'</div><div class="tt-noi">'+esc(t.noi)+'</div><div class="tt-nut"><button data-l="lui"'+(i?'':' disabled')+'>'+esc(T('tour.truoc'))+'</button><button data-l="tiep" class="chinh">'+(i<TOUR.length-1?esc(T('tour.tiep')):esc(T('tour.ket')))+'</button><button data-l="thoat" aria-label="'+esc(T('tour.thoat'))+'">✕</button></div></div>');
  document.body.appendChild(b);
  if(t.neo){var n=$(t.neo);if(n)setTimeout(function(){n.scrollIntoView({behavior:'smooth',block:'center'});},300);}
  function den(k){if(k<0||k>=TOUR.length){try{sessionStorage.removeItem('xc-tour');}catch(e){}b.remove();return;}try{sessionStorage.setItem('xc-tour',k);}catch(e){}
    if(TOUR[k].trang===ten){b.remove();tour();}else location.href=TOUR[k].trang;}
  $('[data-l=lui]',b).onclick=function(){den(i-1);};$('[data-l=tiep]',b).onclick=function(){den(i+1);};$('[data-l=thoat]',b).onclick=function(){den(-1);};
}
function batTour(){try{sessionStorage.setItem('xc-tour','0');}catch(e){}var ten=(location.pathname.split('/').pop()||'index.html');if(ten==='index.html'){var o=$('.thanh-tour');if(o)o.remove();var bm=$('#bang-menu');if(bm)bm.classList.remove('mo');tour();}else location.href='index.html';}
// 5. Nhật ký phản tư: nút mở + chế độ nhúng
function moNhatKy(nhung){
  var url=CD.nhatKyUrl;if(!url){thongBao('Chưa có đường dẫn nhật ký');return;}
  if(!nhung||!CD.choPhepNhungNhatKy){window.open(url,'_blank','noopener');return;}
  var o=$('.nhung-nhat-ky');
  if(!o){o=el('<div class="nhung-nhat-ky" role="dialog" aria-label="'+esc(T('nk.aria'))+'"><div class="thanh"><b>'+esc(T('nk.tieuDe'))+'</b><a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(T('nk.tabMoi'))+'</a><button type="button">'+esc(T('nk.dong'))+'</button></div><iframe title="'+esc(T('nk.tieuDe'))+'" allow="clipboard-write" referrerpolicy="no-referrer-when-downgrade"></iframe></div>');
    document.body.appendChild(o);$('button',o).onclick=function(){o.classList.remove('mo');document.body.style.overflow='';};}
  var f=$('iframe',o);if(f.getAttribute('src')!==url)f.setAttribute('src',url);
  o.classList.add('mo');document.body.style.overflow='hidden';
}
function nutNhatKy(cl,nhan){
  return '<a class="nut '+(cl||'chinh')+'" href="'+esc(CD.nhatKyUrl||'#')+'" target="_blank" rel="noopener" data-nhat-ky>📔 '+esc(nhan||T('nk.mo'))+' ↗</a>';
}

// 6. Trình xem ảnh (truyện, lịch, ấn phẩm): phóng to, vuốt, phím mũi tên
function trinhXem(o){
  // o: {tieuDe, trang:[], batDau, pdf, cuoi: function(div){...} }
  var lp=$('#trinh-xem');
  if(!lp){lp=el('<div class="lop-phu" id="trinh-xem" role="dialog" aria-modal="true" aria-label="Trình đọc"><div class="thanh"><span class="tieu"></span><button data-l="thu">－</button><button data-l="phong">＋</button><button data-l="vua">'+esc(T('xem.vua'))+'</button><a data-l="pdf" target="_blank" rel="noopener">⬇ PDF</a><button data-l="dong">'+esc(T('xem.dong'))+'</button></div><div class="khung-doc"><button class="mui trai" aria-label="'+esc(T('xem.truoc'))+'">‹</button><img alt=""><div class="cuoi-tap" hidden></div><button class="mui phai" aria-label="'+esc(T('xem.sau'))+'">›</button></div><div class="so-trang"></div></div>');document.body.appendChild(lp);}
  var img=$('img',lp),khung=$('.khung-doc',lp),cuoi=$('.cuoi-tap',lp),st={i:o.batDau||0,z:1,x:0,y:0};
  var tong=o.trang.length+(o.cuoi?1:0);
  $('.tieu',lp).textContent=o.tieuDe||'';
  var pdf=$('[data-l=pdf]',lp);if(o.pdf){pdf.href=o.pdf;pdf.setAttribute('download','');pdf.hidden=false;}else pdf.hidden=true;
  function ap(){img.style.transform='translate('+st.x+'px,'+st.y+'px) scale('+st.z+')';khung.style.cursor=st.z>1?'grab':'default';}
  function ve(){st.z=1;st.x=st.y=0;ap();
    var laCuoi=o.cuoi&&st.i===o.trang.length;
    img.hidden=laCuoi;cuoi.hidden=!laCuoi;
    if(laCuoi){cuoi.innerHTML='';o.cuoi(cuoi);}else{img.src=o.trang[st.i];img.alt=(o.tieuDe||'')+' trang '+(st.i+1);
      if(o.trang[st.i+1]){var p=new Image();p.src=o.trang[st.i+1];}}
    $('.so-trang',lp).textContent=laCuoi?T('xem.hoi'):(enNN()?T('xem.trang')+(st.i+1)+' / '+o.trang.length+(o.cuoi?' (reflection questions at the end)':''):'Trang '+(st.i+1)+' / '+o.trang.length+(o.cuoi?' (cuối tập có câu hỏi phản tư)':''));
    $('.mui.trai',lp).disabled=st.i===0;$('.mui.phai',lp).disabled=st.i>=tong-1;}
  function di(d){var n=st.i+d;if(n<0||n>=tong)return;st.i=n;ve();}
  function zoom(f){st.z=Math.min(5,Math.max(1,st.z*f));if(st.z===1){st.x=st.y=0;}ap();}
  $('.mui.trai',lp).onclick=function(){di(-1);};$('.mui.phai',lp).onclick=function(){di(1);};
  $('[data-l=phong]',lp).onclick=function(){zoom(1.4);};$('[data-l=thu]',lp).onclick=function(){zoom(1/1.4);};
  $('[data-l=vua]',lp).onclick=function(){st.z=1;st.x=st.y=0;ap();};
  function dong(){lp.classList.remove('mo');document.body.style.overflow='';document.removeEventListener('keydown',phim);}
  $('[data-l=dong]',lp).onclick=dong;
  function phim(e){if(e.target.tagName==='TEXTAREA')return;if(e.key==='ArrowRight')di(1);else if(e.key==='ArrowLeft')di(-1);else if(e.key==='Escape')dong();else if(e.key==='+')zoom(1.4);else if(e.key==='-')zoom(1/1.4);}
  document.addEventListener('keydown',phim);
  // cảm ứng: vuốt, chụm 2 ngón, kéo khi phóng to
  var cham={};
  khung.onpointerdown=null;
  img.ondblclick=function(){st.z>1?(st.z=1,st.x=st.y=0,ap()):zoom(2.2);};
  khung.ontouchstart=function(e){if(e.target.closest('.cuoi-tap'))return;cham={x:e.touches[0].clientX,y:e.touches[0].clientY,ox:st.x,oy:st.y,t:Date.now()};
    if(e.touches.length===2){cham.d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);cham.z=st.z;}};
  khung.ontouchmove=function(e){if(e.target.closest('.cuoi-tap'))return;e.preventDefault();
    if(e.touches.length===2&&cham.d){var d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);st.z=Math.min(5,Math.max(1,cham.z*d/cham.d));ap();return;}
    if(st.z>1){st.x=cham.ox+(e.touches[0].clientX-cham.x);st.y=cham.oy+(e.touches[0].clientY-cham.y);ap();}};
  khung.ontouchend=function(e){if(e.target.closest('.cuoi-tap'))return;if(st.z>1||cham.d){if(!e.touches.length)cham.d=0;return;}
    var t=e.changedTouches[0],dx=t.clientX-cham.x,dy=t.clientY-cham.y;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3)di(dx<0?1:-1);};
  // chuột: kéo khi phóng to, lăn chuột để phóng
  var keo=null;
  img.onmousedown=function(e){if(st.z<=1)return;e.preventDefault();keo={x:e.clientX,y:e.clientY,ox:st.x,oy:st.y};};
  window.addEventListener('mousemove',function(e){if(!keo)return;st.x=keo.ox+e.clientX-keo.x;st.y=keo.oy+e.clientY-keo.y;ap();});
  window.addEventListener('mouseup',function(){keo=null;});
  khung.onwheel=function(e){if(e.target.closest('.cuoi-tap'))return;e.preventDefault();zoom(e.deltaY<0?1.15:1/1.15);};
  lp.classList.add('mo');document.body.style.overflow='hidden';ve();
}
// 7. Ô phản tư lưu trên máy (không gửi đi đâu)
function oPhanTu(khoa,cauHoi){
  var h='<div class="cac-buoc">';
  cauHoi.forEach(function(q,i){var k='xc-pt-'+khoa+'-'+i;var v='';try{v=localStorage.getItem(k)||'';}catch(e){}
    h+='<div class="buoc"><b>'+esc(q)+'</b><textarea class="o-nhap" data-khoa="'+k+'" placeholder="Viết suy nghĩ của em...">'+esc(v)+'</textarea></div>';});
  return h+'</div><p style="font-size:.85rem;color:var(--nhat)">Câu trả lời chỉ lưu trên trình duyệt của máy này, không gửi đi đâu. Muốn lưu lâu dài, hãy chép vào nhật ký phản tư.</p>';
}
document.addEventListener('input',function(e){var k=e.target.getAttribute&&e.target.getAttribute('data-khoa');if(k){try{localStorage.setItem(k,e.target.value);}catch(x){}}});

function tieuDePH(id){var i=-1;PH.forEach(function(p,k){if(p.id===id)i=k;});var p=PH[i]||{en:'',vi:''};return '<span class="mu">Agility Lab · Phân hệ '+(i+1)+'/'+PH.length+'</span><h1 class="tieu-ph"><span class="ph-bieu">'+(p.bieu||'')+'</span>'+esc(p.en)+'<small>'+esc(p.vi)+'</small></h1>';}
window.XCU={tieuDePH:tieuDePH,esc:esc,$:$,$$:$$,el:el,thongBao:thongBao,taiFile:taiFile,csv:csv,tagMat:tagMat,chongChong:chongChong,nui:nui,hoaHoi:hoaHoi,moNhatKy:moNhatKy,nutNhatKy:nutNhatKy,trinhXem:trinhXem,oPhanTu:oPhanTu,TRANG:TRANG,HOC_LIEU:HOC_LIEU,batTour:batTour,banNhap:!!banNhap};
document.addEventListener('DOMContentLoaded',function(){dauTrang();chanTrang();setTimeout(tour,50);
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-nhung-nhat-ky]');if(a){e.preventDefault();moNhatKy(true);}var t=e.target.closest&&e.target.closest('[data-tour-bat]');if(t){e.preventDefault();batTour();}});
  var dt=$('.dau-trang');if(dt&&!$('.trang-tri',dt))dt.insertAdjacentHTML('beforeend','<div class="trang-tri xoay-nhe" aria-hidden="true">'+chongChong({nhan:false,xoay:false})+'</div>');
});
})();
