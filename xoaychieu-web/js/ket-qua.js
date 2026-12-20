(function(){var U=XCU,XC=window.XC,esc=U.esc,K=window.XC_KHAO_SAT,NC=XC.nghienCuu||{};
var MAT=K.thanhTo.map(function(t){return t.ten;});var MAU=['#13807f','#f2b531','#ea7333','#2f6db5','#7d58b3'];
var m=document.getElementById('noi-dung');var nguon=NC.coSoLieuThat?'that':'minh-hoa';
m.innerHTML='<div class="dau-trang"><div class="wrap">'+U.tieuDePH('research')+'<p>Trang tách hai phần: <b>A. Kết quả nghiên cứu của chương trình can thiệp 4 tuần</b> (trong Agility Journal) và <b>B. Minh chứng hoạt động của hệ sinh thái Agility Lab</b>. Phần B không phải đánh giá hiệu quả. Dashboard chỉ hiển thị số liệu do nhóm cung cấp. Trang không tính giá trị p và không đưa ra kết luận thống kê. Kết quả khảo sát được đọc theo hướng liên hệ, dự báo, không khẳng định tác động.</p>'+
 '<div class="tab"><button data-nguon="that">Số liệu thật của nhóm</button><button data-nguon="minh-hoa">Dữ liệu minh hoạ</button><button data-nguon="may">Phiếu trên máy này</button></div></div></div>'+
'<section class="khoi" style="padding-top:20px"><div class="wrap"><h2>A. Chương trình can thiệp 4 tuần</h2><p style="color:var(--nhat)">Khảo sát trước, sau can thiệp; nhóm thực nghiệm và đối chứng. Kết quả chỉ nói về chương trình 4 tuần này.</p><div id="bang"></div></div></section>'+
'<section class="khoi nen2"><div class="wrap"><h2>B. Hệ sinh thái Agility Lab: minh chứng hoạt động</h2><div class="hop-luu-y" style="margin-bottom:16px">Các con số dưới đây chỉ đếm học liệu hiện có trên website. Dự án <b>chưa đánh giá hiệu quả</b> của toàn bộ hệ sinh thái; không suy kết quả của chương trình 4 tuần ra cho các phân hệ khác.</div><div class="luoi c4">'+
 [[XC.truyen.length,'tập truyện tranh','truyen-tranh.html'],[XC.truyen.reduce(function(a,t){return a+t.trang.length;},0),'trang truyện đọc được','truyen-tranh.html'],[XC.phim.length,'video, phim hoạt hình','rap-phim.html'],[XC.theTram.kienNghi.length+XC.theTram.tranh.length,'thẻ kiến nghị và trạm tranh','the-tram.html'],[(window.XC_CHALLENGE||[]).length,'tình huống Agility Challenge','challenge.html'],[XC.anPham.length,'ấn phẩm Everyday','an-pham.html'],[XC.giaoVien.filter(function(g){return g.file;}).length,'tài liệu giáo viên tải được','giao-vien.html'],[((XC.lanToa||{}).hoatDong||[]).length,'hoạt động lan toả','index.html#lan-toa']].map(function(x){return '<a class="the lien" href="'+x[2]+'"><div class="chi-so">'+x[0]+'</div><p class="mb0">'+x[1]+'</p></a>';}).join('')+'</div></div></section>';
function tuMay(){var d=[];try{d=JSON.parse(localStorage.getItem('xc-khao-sat-phieu')||'[]');}catch(e){}
 function tb(ds,t){var s=0,n=0;ds.forEach(function(p){var ok=true,a=0;t.cau.forEach(function(c){if(!p['c'+c])ok=false;a+=+p['c'+c]||0;});if(ok){s+=a/t.cau.length;n++;}});return n?+(s/n).toFixed(2):null;}
 var r={quyMo:d.length,phieuHopLe:null,trungBinh5Mat:{},nhomTN:null,nhomDC:null,tiLeHoanThanh:null,minhChungDinhTinh:[],tuMay:true,thu:d.some(function(p){return p.thuCauTruc;})};
 [1,2,3].forEach(function(l){var ds=d.filter(function(p){return p.lan===l;});r.trungBinh5Mat['lan'+l]=ds.length?K.thanhTo.map(function(t){return tb(ds,t);}):null;});
 var lmax=Math.max.apply(null,[0].concat(d.map(function(p){return p.lan;})));
 ['TN','DC'].forEach(function(g){var ds=d.filter(function(p){return p.nhom===g&&p.lan===lmax;});r['nhom'+g]=ds.length?K.thanhTo.map(function(t){return tb(ds,t);}):null;});return r;}
function cot(nhom,ten,mau,max,min){// grouped bars
 var W=640,H=280,L=36,B=40,cw=(W-L-10)/MAT.length,nb=nhom.length,bw=Math.min(26,(cw-16)/nb);
 var s='<svg viewBox="0 0 '+W+' '+H+'" role="img">';
 for(var v=min;v<=max;v+=(max-min)/4){var y=H-B-(v-min)/(max-min)*(H-B-14);s+='<line x1="'+L+'" x2="'+W+'" y1="'+y+'" y2="'+y+'" stroke="#e6dcc8"/><text x="'+(L-6)+'" y="'+(y+4)+'" font-size="11" text-anchor="end" fill="#5d6577">'+(+v.toFixed(1))+'</text>';}
 MAT.forEach(function(mt,i){var x0=L+i*cw+(cw-nb*bw)/2;nhom.forEach(function(g,j){var v=g[i];if(v==null)return;var h=(v-min)/(max-min)*(H-B-14);
  s+='<rect x="'+(x0+j*bw)+'" y="'+(H-B-h)+'" width="'+(bw-3)+'" height="'+h+'" rx="4" fill="'+mau[j]+'"><title>'+esc(ten[j])+': '+v+'</title></rect><text x="'+(x0+j*bw+bw/2-1.5)+'" y="'+(H-B-h-4)+'" font-size="9.5" text-anchor="middle" fill="#1e2b45">'+v+'</text>';});
  s+='<text x="'+(L+i*cw+cw/2)+'" y="'+(H-B+16)+'" font-size="11" text-anchor="middle" fill="#1e2b45">'+esc(mt.replace('Linh hoạt ','LH '))+'</text>';});
 return s+'</svg><div class="chu-giai">'+ten.map(function(t,j){return '<span><i style="background:'+mau[j]+'"></i>'+esc(t)+'</span>';}).join('')+'</div>';}
function ve(){var D=nguon==='that'?NC:nguon==='minh-hoa'?window.XC_MINH_HOA:tuMay();
 U.$$('[data-nguon]').forEach(function(b){b.classList.toggle('dang',b.dataset.nguon===nguon);});
 var b=document.getElementById('bang');
 if(nguon==='that'&&!NC.coSoLieuThat){b.innerHTML='<div class="the giua" style="padding:40px"><div style="font-size:3rem">📭</div><h2>Chưa có số liệu thật</h2><p>Nhóm điền số liệu đã phân tích vào mục “Kết quả nghiên cứu” ở trang Quản trị. Trong lúc chờ, có thể xem tab “Dữ liệu minh hoạ”.</p><a class="nut chinh" href="quan-tri.html">Mở trang Quản trị</a></div>';return;}
 var nhan=nguon==='minh-hoa'?'<div class="hop-luu-y do" style="margin-bottom:18px"><span class="nhan-minh-hoa">DỮ LIỆU MINH HOẠ</span> Toàn bộ số trên trang này là số giả định để trình diễn giao diện, <b>không phải kết quả nghiên cứu</b> của dự án.</div>':
  nguon==='may'?'<div class="hop-luu-y" style="margin-bottom:18px">Tính từ '+D.quyMo+' phiếu lưu trên máy này (thống kê mô tả).'+(D.thu?' <span class="nhan-minh-hoa">DỮ LIỆU THỬ CẤU TRÚC</span> Phiếu chưa có nguyên văn câu hỏi nên không phải số liệu nghiên cứu.':'')+'</div>':
  '<div class="hop-luu-y xanh" style="margin-bottom:18px">Số liệu do nhóm nghiên cứu cung cấp'+(NC.capNhat?', cập nhật '+esc(NC.capNhat):'')+'.</div>';
 var tm=D.trungBinh5Mat||{};var lan=[1,2,3].filter(function(l){return tm['lan'+l];});
 var tl=D.tiLeHoanThanh;
 b.innerHTML=nhan+'<div class="luoi c3"><div class="the"><p class="mb0">Quy mô khảo sát</p><div class="chi-so">'+(D.quyMo!=null?D.quyMo:'–')+'</div><small>phiếu thu về</small></div>'+
  '<div class="the"><p class="mb0">Số phiếu hợp lệ</p><div class="chi-so">'+(D.phieuHopLe!=null?D.phieuHopLe:'–')+'</div><small>'+(D.phieuHopLe!=null&&D.quyMo?Math.round(D.phieuHopLe/D.quyMo*100)+'% sau làm sạch':'chưa áp dụng quy tắc làm sạch')+'</small></div>'+
  '<div class="the"><p class="mb0">Tỉ lệ hoàn thành nhiệm vụ</p><div class="chi-so">'+(tl&&tl.length?Math.round(tl.reduce(function(a,b){return a+b;},0)/tl.length)+'%':'–')+'</div><small>trung bình 4 tuần</small></div></div>'+
  '<div class="luoi c2 mt"><div class="the bieu-do"><h3>Năm thành tố qua các lần đo</h3>'+(lan.length?cot(lan.map(function(l){return tm['lan'+l];}),lan.map(function(l){return 'Lần '+l;}),['#9cc9bb','#13807f','#2f6db5'].slice(0,lan.length),5,1):'<p>Chưa có số liệu.</p>')+'</div>'+
  '<div class="the bieu-do"><h3>Nhóm thực nghiệm và đối chứng</h3>'+(D.nhomTN&&D.nhomDC?cot([D.nhomTN,D.nhomDC],['Thực nghiệm (TN)','Đối chứng (ĐC)'],['#ea7333','#9aa3b5'],5,1):'<p>Chưa có số liệu.</p>')+'<p style="font-size:.8rem;color:var(--nhat)">So sánh mô tả; trang không thực hiện kiểm định.</p></div></div>'+
  '<div class="luoi c2 mt"><div class="the"><h3>Tỉ lệ hoàn thành nhiệm vụ theo tuần</h3>'+(tl&&tl.length?tl.map(function(v,i){return '<div style="margin:10px 0"><div style="display:flex;justify-content:space-between;font-size:.9rem"><span>Tuần '+(i+1)+'</span><b>'+v+'%</b></div><div class="thanh-tien"><i style="width:'+v+'%"></i></div></div>';}).join(''):'<p>Chưa có số liệu.</p>')+'</div>'+
  '<div class="the"><h3>Minh chứng định tính</h3>'+((D.minhChungDinhTinh||[]).length?D.minhChungDinhTinh.map(function(q){return '<blockquote style="margin:0 0 12px;padding:10px 14px;border-left:4px solid var(--vang);background:#fffaf0;border-radius:0 10px 10px 0">'+esc(q.noiDung)+'<br><small style="color:var(--nhat)">'+esc(q.nguon||'')+'</small></blockquote>';}).join(''):'<p>Chưa có minh chứng.</p>')+'</div></div>'+
  '<div class="hang-nut mt"><button class="nut chinh" id="xuat-csv">⬇ Xuất dữ liệu đang xem (CSV)</button></div>';
 var x=document.getElementById('xuat-csv');if(x)x.onclick=function(){var r=[['Nguồn',nguon==='minh-hoa'?'DỮ LIỆU MINH HOẠ (không phải kết quả nghiên cứu)':nguon==='may'?'Phiếu trên máy':'Số liệu nhóm cung cấp'],['Quy mô',D.quyMo],['Phiếu hợp lệ',D.phieuHopLe],[],['Thành tố'].concat(lan.map(function(l){return 'Lần '+l;})).concat(['TN','ĐC'])];
  MAT.forEach(function(mt,i){r.push([mt].concat(lan.map(function(l){return tm['lan'+l][i];})).concat([D.nhomTN?D.nhomTN[i]:'',D.nhomDC?D.nhomDC[i]:'']));});
  r.push([]);r.push(['Tuần','Tỉ lệ hoàn thành (%)']);(tl||[]).forEach(function(v,i){r.push(['Tuần '+(i+1),v]);});
  U.taiFile('ket-qua-xoay-chieu-'+nguon+'.csv',U.csv(r),'text/csv;charset=utf-8');};}
U.$$('[data-nguon]').forEach(function(b){b.onclick=function(){nguon=b.dataset.nguon;ve();};});
ve();
})();
