import * as fb from './firebase.js?v=2026-12-24.7';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ST={late:'Trễ hạn',due:'Đến hạn hôm nay',soon:'Sắp đến hạn',doing:'Đang thực hiện',done:'Hoàn thành'},ORD=Object.keys(ST);
const T0=['NVCB','ĐA06','NNĐTKD có điều kiện','VKVLN'];let TP=T0.map(name=>({name,lead:''}));
let P=[],PN={};const idx=()=>PN=Object.fromEntries(P.map(p=>[p.id,p.name]));idx();
const CAP='CAP-Chưa phân cán bộ phụ trách',nm=i=>!i?CAP:PN[i]||'Đã xóa';const RN={admin:'Admin',manager:'Quản lý',member:'Cán bộ'},fix=id=>id===mid||/@/.test(P.find(p=>p.id===id)?.login||'');// fix: chính mình và Admin chính, không đổi quyền hay xóa được
const act=()=>P.filter(p=>!p.off).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)},vn=s=>String(s||'').split('-').reverse().join('/');
const now=()=>iso(new Date());
// ---- Việc nhắc định kỳ
const THU=['Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy','Chủ nhật'],RP=t=>{const m=/^([wm])(\d+)\|(.*)$/.exec(t.due||'');return m?{k:m[1],n:+m[2],s:m[3]}:{k:'d',n:0,s:''}};
const mkR=c=>c==='d'?'':`${c}|${now()}`,cod=t=>{const r=RP(t);return r.k==='d'?'d':r.k+r.n};
const plus=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return iso(new Date(y,m-1,d+n))};
const hits=(r,s)=>{const[y,m,d]=s.split('-').map(Number);return r.k==='d'||(r.k==='w'?(new Date(y,m-1,d).getDay()||7)===r.n:d===Math.min(r.n,new Date(y,m,0).getDate()))};
const seek=(r,s,d)=>{for(let i=0;i<62&&!hits(r,s);i++)s=plus(s,d);return s};
// Kỳ đang tính: ngày nhắc gần nhất đã đến; nếu chưa đến kỳ đầu tiên thì là ngày nhắc sắp tới
const kc=new Map(),kyOf=t=>{const d=now(),i=d+t.due;let v=kc.get(i);if(!v){const r=RP(t),o=seek(r,d,-1);kc.set(i,v=o<r.s?seek(r,d,1):o)}return v},nxt=t=>seek(RP(t),plus(now(),1),1);
const K=t=>t.daily?kyOf(t):t.due||now(),rep=t=>{const r=RP(t);return r.k==='d'?'Hàng ngày':r.k==='w'?THU[r.n-1]+' hàng tuần':`Ngày ${r.n} hàng tháng`},hn=t=>t.daily?rep(t)+(t.rh?`, ${t.rh}`:''):vn(t.due);
// Đến kỳ mới thì tự về chưa làm
const norm=t=>t.daily&&kyOf(t)<=now()&&(t.day||'')<kyOf(t)?{...t,done:false,pct:0}:t;
// Số kỳ bỏ sót trước kỳ này, tính từ lần hoàn thành gần nhất hoặc từ ngày giao
const miss=t=>{const L=t.log||[],r=RP(t),d=L.findLast(l=>/^Hoàn thành|iến độ 100%/.test(l.text)),b=L.findLast(l=>/hàng (ngày|tuần|tháng)/i.test(l.text)&&!/bỏ nhắc/i.test(l.text))||L[0];if(!b)return 0;let s=iso(new Date(b.at));if(r.s>s)s=r.s;if(d&&d.at>=b.at){const x=plus(iso(new Date(d.at)),1);if(x>s)s=x}let n=0;for(let i=0,e=K(t);i<400&&s<e;i++,s=plus(s,1))if(hits(r,s))n++;return n};
const left=t=>{const a=K(t).split('-').map(Number),n=new Date();return Math.round((Date.UTC(a[0],a[1]-1,a[2])-Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()))/864e5)};
const stat=t=>{if(t.done)return'done';const l=left(t);return l<0?'late':l===0?'due':!t.daily&&l<=(t.remind??3)?'soon':'doing'};
const when=t=>{if(t.daily){const w=RP(t).k!=='d',l=left(t);if(t.done)return w?`Kỳ này đã xong, lần tới ${vn(nxt(t))}`:'Hôm nay đã xong';if(l>0)return`Lần tới ${vn(K(t))}`;const m=miss(t);return(l<0?`Trễ ${-l} ngày, từ ${vn(K(t))}`:w?'Đến kỳ hôm nay, chưa xong':'Hôm nay chưa xong')+(m?`, bỏ sót ${m} ${w?'kỳ':'ngày'}`:'')}if(t.done)return'Đã xong';const l=left(t);return l<0?`Trễ ${-l} ngày`:l===0?'Hết hạn hôm nay':`Còn ${l} ngày`};
let T=[],col=null,cfg=null,ready=false,pick=false,picks=new Set(),okP=false,okT=false,isA=false,isF=false,mid=null,my=null,fl='',tab='jobs',cur=null,sel=new Set(),ac=null,last=0,busy=false;
const say=(m,undo)=>{const b=$('msg').lastElementChild;$('msg').firstElementChild.textContent=m;b.hidden=!undo;b.onclick=()=>{$('msg').hidden=true;undo()};$('msg').hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>$('msg').hidden=true,undo?12000:3500)};
const names=t=>[t.lead,...(t.team||[])].map(nm);
const has=(t,p)=>p==='cap'?!t.lead:t.lead===p||(t.team||[]).includes(p),alive=()=>tab==='mine'?T.filter(t=>has(t,mid)):T.filter(t=>tab!=='jobs'||!$('who').value||has(t,$('who').value));
const J=()=>tab==='jobs'||tab==='mine';
const view=()=>{const q=$('q').value.trim().toLowerCase(),tp=$('topic').value;return alive().filter(t=>(!fl||stat(t)===fl)&&(!tp||t.topic===tp)&&(!q||[t.title,t.unit,t.topic,...names(t)].join(' ').toLowerCase().includes(q))).sort((a,b)=>(!!a.done-!!b.done)||K(a).localeCompare(K(b)))};
const opts=(el,first,list)=>{const v=el.value,h=`<option value="">${first}</option>`+list.map(([k,n])=>`<option value="${esc(k)}">${esc(n)}</option>`).join('');if(el._h!==h){el.innerHTML=el._h=h;el.value=v;if(el.selectedIndex<0)el.value=''}};
const topics=()=>[...new Set([...TP.map(t=>t.name),...T.map(t=>t.topic)])].filter(Boolean).map(x=>[x,x]);
const box=(id,n)=>pick&&!fix(id)?`<label class="pk"><input type="checkbox" data-p="${esc(id)}" ${picks.has(id)?'checked':''}>${esc(n)}</label>`:'';
// Trạng thái đăng nhập, hoạt động. PR: bản ghi của từng người, u là mã tài khoản lúc ghi
let PR=null,PRs=false,lo=false;const TT={act:['done','Đang hoạt động'],idle:['soon','Đăng nhập, chưa thao tác'],out:['','Đã đăng xuất'],none:['','Chưa ghi nhận lần nào'],no:['','Chưa có tài khoản']},TO=Object.keys(TT);
const pst=p=>{const r=PR?.[p.id];return!p.uid?'no':!r||r.u!==p.uid?'none':!r.on?'out':Date.now()-r.at<6e5?'act':'idle'};
const ago=n=>{const m=Math.floor((Date.now()-n)/6e4);return m<1?'vừa xong':m<60?`${m} phút trước`:new Date(n).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'})};
const onTile=()=>{const L=act().map(pst),a=L.filter(s=>s==='act').length,n=a+L.filter(s=>s==='idle').length;return`<button class="tile done" id="onT" aria-expanded="${lo}"><b>${PR?a:'…'}</b>Đang hoạt động${PR?`, ${n} đang đăng nhập`:''}</button>`};
const onList=()=>{if(!PR){$('onb').innerHTML='<p style="margin:0">Đang tải…</p>';return}const L=act().map(p=>({p,s:pst(p),r:PR[p.id]})).sort((a,b)=>TO.indexOf(a.s)-TO.indexOf(b.s)||(b.r?.at||0)-(a.r?.at||0)),h=L.map(({p,s,r})=>`<div class="pr"><div><b>${esc(p.name)}</b><small>${esc(p.unit||'')}${p.unit?' · ':''}${RN[p.role]||RN.member}</small></div><div class="${TT[s][0]}"><span class="${TT[s][0]?'st':'st0'}">${TT[s][1]}</span>${['act','idle','out'].includes(s)?`<small>Lần cuối: ${ago(r.at)}, ${esc(r.dev)}</small>`:''}</div><div class="row">${isF?`<button class="k" data-l="${esc(p.id)}">Lịch sử</button>`:''}</div></div>`).join('');if($('onb')._h!==h||!$('onb').innerHTML){$('onb').innerHTML=h;$('onb')._h=h}};
// Bảng số liệu của thẻ Tổng quan. Cán bộ chỉ có số liệu chung, không thấy nội dung việc của người khác
const ovt=B=>{if(!isA&&!S)return'<div class="card"><p style="margin:0">Số liệu chung sẽ hiện sau khi Admin hoặc Quản lý mở trang này lần đầu.</p></div>';
 const tb=(h,first,rows)=>`<section class="card"><h2>${h}</h2>${rows.length?`<div class="ovt"><table><thead><tr><th>${first}</th><th>Tổng</th><th>Trễ hạn</th><th>Đến hạn</th><th>Sắp đến</th><th>Đang làm</th><th>Xong</th><th>Tiến độ</th></tr></thead><tbody>`+rows.map(([k,L])=>`<tr><td>${esc(k)}</td><td>${L.length}</td>`+ORD.map(s=>{const c=L.filter(t=>stat(t)===s).length;return`<td class="${c?s+' on':''}">${c}</td>`}).join('')+`<td>${Math.round(L.reduce((s,t)=>s+(t.done?100:+t.pct||0),0)/L.length)}%</td></tr>`).join('')+'</tbody></table></div>':'<p style="margin:0">Chưa có công việc nào.</p>'}</section>`;
 const by=f=>{const m=new Map();for(const t of B)for(const k of f(t))m.set(k,[...(m.get(k)||[]),t]);return[...m]},late=L=>L.filter(t=>stat(t)==='late').length;
 return tb('THEO CHUYÊN ĐỀ','Chuyên đề',by(t=>[t.topic||'Chưa có chuyên đề']).sort((a,b)=>b[1].length-a[1].length))+(isA?tb('THEO CÁN BỘ','Cán bộ',by(t=>[...new Set([t.lead||'',...(t.team||[])])]).sort((a,b)=>late(b[1])-late(a[1])||b[1].length-a[1].length).map(([k,L])=>[nm(k),L])):'')};
function draw(){
 opts($('who'),'Mọi cán bộ',[['cap',CAP],...act().map(p=>[p.id,p.name])]);opts($('topic'),'Mọi chuyên đề',topics());
 const OV=tab==='ov',B=OV&&!isA?Object.values(S||{}).map(v=>norm({due:v.d,remind:v.r,done:v.x,pct:v.p,topic:v.c,...(v.n===undefined?{}:{daily:true,day:v.n})})):alive(),n=Object.fromEntries(ORD.map(k=>[k,B.filter(t=>stat(t)===k).length]));
 $('sum').innerHTML=[['doing',B.length,'Tổng số việc'],...(isA?[['due',B.filter(t=>!t.lead&&!t.done).length,'Chưa phân cán bộ']]:[]),['done',(B.length?Math.round(B.reduce((s,t)=>s+(t.done?100:+t.pct||0),0)/B.length):0)+'%','Tiến độ trung bình']].map(([k,x,l])=>`<div class="tile ${k}"><b>${x}</b>${l}</div>`).join('')+(OV&&isA?onTile():'');$('onl').hidden=!(OV&&isA&&lo);if(OV&&isA){watch();if(lo)onList()}
 $('sth').textContent=OV?'TÌNH TRẠNG CÔNG VIỆC CHUNG':tab==='mine'?'TÌNH TRẠNG VIỆC CỦA BẠN':'TÌNH TRẠNG CÔNG VIỆC';$('atth').textContent=isA?'VIỆC CẦN CHÚ Ý':'VIỆC CẦN CHÚ Ý CỦA BẠN';const hot=T.filter(t=>['late','due','soon'].includes(stat(t))).sort((a,b)=>K(a).localeCompare(K(b)));$('att').innerHTML=hot.slice(0,30).map(t=>`<button class="${stat(t)}" data-id="${esc(t.id)}"><b>${esc(t.title)}</b><span>${when(t)}</span><small>${esc(nm(t.lead))}</small><small>${esc(hn(t))}</small></button>`).join('')||'<p>Không có việc trễ hạn hoặc sắp đến hạn.</p>';
 $('dy').textContent=['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'][new Date().getDay()]+', '+vn(iso(new Date()));$('wt').textContent={jobs:'DANH SÁCH CÔNG VIỆC',mine:'VIỆC ĐƯỢC GIAO CHO BẠN',ppl:`DANH SÁCH CÁN BỘ (${$('ps').value.trim()?found().length+'/':''}${act().length})`,top:`CHUYÊN ĐỀ (${TP.length})`}[tab];
 $('stats').innerHTML=ORD.map(k=>`<button class="${k} ${n[k]?'':'zero'}" data-k="${k}" ${OV&&!isA?'disabled':`aria-pressed="${fl===k}"`}><b>${n[k]}</b>${ST[k]}</button>`).join('');
 for(const [i,k] of [['tOv','ov'],['tJobs','jobs'],['tMine','mine'],['tPpl','ppl'],['tTop','top']])$(i).setAttribute('aria-pressed',tab===k);
 const W={jobs:['Thêm công việc từ danh sách','Chọn nhiều để Xem, Sửa'+(isF?', Xóa':'')],ppl:['Thêm cán bộ theo danh sách','Xóa cán bộ theo danh sách'],top:['Thêm chuyên đề theo danh sách','Xóa chuyên đề theo danh sách']}[tab]||['',''];
 $('addL').textContent=W[0];$('delL').textContent=W[1];$('delL').className=tab==='jobs'?'v':'red';const un=T.filter(t=>!t.lead&&!t.done).length;$('add').hidden=$('copy').hidden=tab!=='jobs';$('edP').hidden=$('lgB').hidden=$('acL').hidden=$('rsA').hidden=tab!=='ppl'||!isF;$('addL').hidden=$('delL').hidden=tab!=='jobs'&&!isF;$('asg').hidden=tab!=='jobs'||!un;$('asg').textContent=`Phân công cán bộ (${un} việc chưa giao)`;$('acts').hidden=pick||OV||tab==='mine';bar();
 $('list').hidden=$('fil').hidden=!J();$('who').hidden=tab!=='jobs';$('dash').hidden=!J()&&!OV;$('dash').classList.toggle('one',!OV);$('mainc').hidden=OV;$('ovw').hidden=!OV;if(OV)$('ovw').innerHTML=ovt(B);$('ppl').hidden=tab!=='ppl';$('top').hidden=tab!=='top';
 const a=$('alert'),h=n.late+n.due;a.hidden=!h||!J();a.textContent=h?[n.late&&`${n.late} việc trễ hạn`,n.due&&`${n.due} việc hết hạn hôm nay`].filter(Boolean).join(', ')+'. Cần xử lý ngay.':'';
 $('pf').hidden=$('tf').hidden=pick;
 if(!ready)return;
 if(tab==='ppl'){const A=found(),qy=$('ps').value.trim(),no=act().filter(p=>!p.uid).length;$('mkA').hidden=!no||pick;$('mkA').textContent=`Tạo tài khoản cho ${no} người chưa có`;$('pl').innerHTML=(un&&!pick&&!qy?`<div class="pr late"><b class="cap">${CAP}</b><div>${un} việc đang chờ phân công</div><div class="row"><button class="v" data-g="">Phân công</button></div></div>`:'')+A.map(p=>{const w=T.filter(t=>has(t,p.id)&&!t.done),l=w.filter(t=>['late','due'].includes(stat(t))).length,av=w.length?Math.round(w.reduce((s,t)=>s+(+t.pct||0),0)/w.length):0;return`<div class="pr ${l?'late':'doing'} ${picks.has(p.id)?'sel':''}"><div>${box(p.id,p.name)||`<b>${esc(p.name)}</b>`}<small>${esc(p.unit)}${p.role&&p.role!=='member'?` · <b>${RN[p.role]}</b>`:''}${!isF?'':p.login?` · ${esc(p.login)}`:' · chưa có tài khoản'}</small></div><div>${w.length?`${w.length} việc đang làm, tiến độ ${av}%${l?`<small><b>${l} việc trễ hoặc đến hạn</b></small>`:''}<div class="bar"><i style="width:${av}%"></i></div>`:'<small>Chưa có việc</small>'}</div><div class="row" ${pick?'hidden':''}>${w.length?`<button class="k" data-m="${esc(p.id)}">Sao chép tin nhắc</button>`:''}<button class="b" data-e="${esc(p.id)}" title="Sửa" aria-label="Sửa"><i class="ic pen"></i></button></div></div>`}).join('')+(A.length?'':`<p>${qy?'Không tìm thấy cán bộ nào.':'Chưa có cán bộ nào.'}</p>`);return}
 if(tab==='top'){$('tl').innerHTML=TP.map((t,i)=>`<div class="pr ${picks.has(t.name)?'sel':''}">${box(t.name,t.name)||`<b>${esc(t.name)}</b>`}<select id="tl${i}" data-i="${i}" aria-label="Cán bộ chuyên đề ${esc(t.name)}" ${isF?'':'disabled'}><option value="">Chưa chọn cán bộ</option>${act().map(p=>`<option value="${esc(p.id)}" ${p.id===t.lead?'selected':''}>${esc(p.name)}</option>`).join('')}</select><div class="row" ${pick?'hidden':''}><button class="k" data-w="${i}" title="Xem" aria-label="Xem"><i class="ic eye"></i></button><button class="b" data-r="${i}" title="Sửa" aria-label="Sửa"><i class="ic pen"></i></button><button class="red" data-x="${i}" title="Xóa" aria-label="Xóa"><i class="ic bin"></i></button></div></div>`).join('')||'<p>Chưa có chuyên đề nào.</p>';return}
 const v=view();
 if(!T.length||tab==='mine'&&!B.length){$('list').innerHTML='<div class="empty"><h2>Chưa có công việc nào</h2>'+(isA&&tab!=='mine'?'<p>Bấm “Giao việc mới” hoặc “Thêm công việc từ danh sách” để bắt đầu.</p>':'<p>Bạn chưa được giao việc nào.</p>')+'</div>';return}
 if(!v.length){$('list').innerHTML='<div class="empty">Không có công việc nào khớp với lựa chọn này.</div>';return}
 const H=['STT','Nội dung báo cáo','Đơn vị nhận','Cán bộ phụ trách','Chuyên đề','Thời hạn','Tiến độ','Kết quả','Ghi chú',...(pick?[]:['Thao tác'])];
 $('list').innerHTML='<table class="jobs"><thead><tr>'+H.map(h=>`<th>${h}</th>`).join('')+'</tr></thead><tbody>'+v.map((t,i)=>{const s=stat(t),p=Math.max(0,Math.min(100,+t.pct||0)),c=[i+1,box(t.id,t.title)||`<button class="t" data-id="${esc(t.id)}">${esc(t.title)}</button>`,esc(t.unit),`<div>${t.lead?`<b>${esc(nm(t.lead))}</b> (phụ trách chung)`:`<span class="cap">${CAP}</span>`}${(t.team||[]).map(x=>'<br>'+esc(nm(x))).join('')}</div>`,esc(t.topic),`<div><span class="dl">${esc(hn(t))}</span><small>${when(t)}</small></div>`,`<div><span class="st">${ST[s]}</span> ${p}%<div class="bar"><i style="width:${p}%"></i></div></div>`,esc(t.result),esc(t.note),...(pick?[]:[`<div class="act">${t.daily&&['late','due'].includes(s)?`<button data-fin="${esc(t.id)}" class="g">Hoàn thành</button>`:''}<button data-id="${esc(t.id)}" title="Xem" aria-label="Xem"><i class="ic eye"></i></button><button data-ed="${esc(t.id)}" class="ed" ${isA?'title="Sửa" aria-label="Sửa"><i class="ic pen"></i></button>':'>Cập nhật</button>'}<button data-del="${esc(t.id)}" class="red" title="Xóa" aria-label="Xóa"><i class="ic bin"></i></button></div>`])];
  return `<tr class="${s} ${picks.has(t.id)?'sel':''}">`+c.map((x,j)=>`<td data-l="${H[j]}" class="${j===1?'nm':j===9?'ac':j>6&&!x?'no':''}">${x}</td>`).join('')+'</tr>'}).join('')+'</tbody></table>';
}
function people(){const q=$('pq').value.trim().toLowerCase();$('pn').textContent=sel.size;$('pick').innerHTML=act().filter(p=>p.id!==$('lead').value&&(!q||p.name.toLowerCase().includes(q))).map(p=>`<label><input type="checkbox" value="${p.id}" ${sel.has(p.id)?'checked':''}>${esc(p.name)}</label>`).join('')}
const F=['title','unit','tp','due','remind','lead','pct','result','note'];
let fo=[],foY='',foH='';
function open(id,d){cur=id;const t=T.find(x=>x.id===id)||{title:'',unit:'',topic:'',due:day(7),remind:3,lead:'',team:[],pct:0,result:'',note:'',log:[]};
 opts($('tp'),'Chọn chuyên đề',topics());const L=act().map(p=>[p.id,p.name]);if(t.lead&&!L.some(x=>x[0]===t.lead))L.push([t.lead,nm(t.lead)]);opts($('lead'),CAP,L);
 const v=d?.v||[t.title,t.unit,t.topic,t.due,t.remind??3,t.lead,t.pct,t.result,t.note];F.forEach((k,i)=>$(k).value=v[i]);setR(t.daily?cod(t):'',t.rh);dyS();sel=new Set(d?.s||t.team);
 $('dt').textContent=id?(isA?'Chỉnh sửa công việc':t.title):'Giao việc mới';$('units').innerHTML=[...new Set(['Công an Phường An Lạc',...T.map(x=>x.unit)])].filter(Boolean).map(x=>`<option value="${esc(x)}">`).join('');
 $('fin').hidden=!id;$('fin').textContent=finT(t);$('err').textContent='';$('pq').value='';$('pv').textContent=$('pct').value;
 people();hprev();foY=getR();foH=$('dH').value;fo=[...F.map(k=>$(k).value),[...sel].sort().join()];if(!$('dlg').open)$('dlg').showModal();if(!d)$('dlg').scrollTop=0}
const finT=t=>t.done?'Mở lại việc':t.daily?RP(t).k==='d'?'Hoàn thành hôm nay':'Hoàn thành kỳ này':'Đánh dấu hoàn thành';
// Ba dòng nhắc định kỳ trong hộp giao việc: chỉ chọn một
const RB={d:'dY',w:'dW',m:'dM'},getR=()=>$('dY').checked?'d':$('dW').checked?'w'+$('dWd').value:$('dM').checked?'m'+$('dMd').value:'';
const setR=(c,h)=>{for(const k in RB)$(RB[k]).checked=c[0]===k;const d=new Date();$('dWd').value=c[0]==='w'?c.slice(1):d.getDay()||7;$('dMd').value=c[0]==='m'?c.slice(1):d.getDate();$('dH').value=h||'08:00'};
const dyS=()=>{const d=!!getR();$('dWl').hidden=!$('dW').checked;$('dMl').hidden=!$('dM').checked;$('dHl').hidden=!d;$('due').disabled=$('remind').disabled=d;$('hq').querySelectorAll('button').forEach(b=>b.hidden=d);if(d)$('due').value='';else if(!$('due').value&&!cur)$('due').value=day(7)};
for(const k in RB)$(RB[k]).onchange=e=>{const v=$('due').value;if(e.target.checked){for(const j in RB)if(j!==k)$(RB[j]).checked=false;if(v){const[y,m,d]=v.split('-').map(Number);$('dWd').value=new Date(y,m-1,d).getDay()||7;$('dMd').value=d}}dyS();if(!getR()&&!$('due').value)$('due').value=day(7);hprev()};
$('dWd').onchange=$('dMd').onchange=$('dH').onchange=()=>hprev();
async function write(t){const{id,...b}=t;await col.doc(id).set(b)}
const chg=(o,t)=>{const L=[],q=x=>x||'(trống)';if(o.title!==t.title)L.push('sửa nội dung');for(const[k,n]of[['unit','đơn vị nhận'],['topic','chuyên đề']])if((o[k]||'')!==(t[k]||''))L.push(`đổi ${n} từ ${q(o[k])} sang ${q(t[k])}`);if(!!o.daily!==!!t.daily||t.daily&&(cod(o)!==cod(t)||(o.rh||'')!==(t.rh||'')))L.push(t.daily?`chuyển sang nhắc ${hn(t).toLowerCase()}`:`bỏ nhắc định kỳ, thời hạn ${vn(t.due)}`);else if(o.due!==t.due)L.push(`đổi thời hạn từ ${vn(o.due)} sang ${hn(t)}`);if((o.lead||'')!==(t.lead||''))L.push(`đổi phụ trách chung từ ${nm(o.lead)} sang ${nm(t.lead)}`);if([...(o.team||[])].sort().join()!==[...t.team].sort().join())L.push('đổi cán bộ cùng thực hiện');if(o.pct!==t.pct)L.push(`tiến độ ${t.pct}%`);if((o.result||'')!==t.result)L.push('sửa kết quả');if((o.note||'')!==t.note)L.push('sửa ghi chú');const x=L.join('; ')||'cập nhật';return x[0].toUpperCase()+x.slice(1)};
async function save(fin){if(busy)return;const old=T.find(x=>x.id===cur);if(cur&&!old){$('err').textContent='Việc này vừa bị xóa.';return}
 const t=old?JSON.parse(JSON.stringify(old)):{id:'v'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),no:T.length+1,log:[],done:false};
 {t.title=$('title').value.trim();t.unit=$('unit').value.trim();t.topic=$('tp').value.trim();t.due=$('due').value;t.remind=Math.max(0,Math.min(60,Math.round(+$('remind').value)||0));t.lead=$('lead').value;t.team=[...sel].filter(x=>x!==t.lead);if(!t.title||!t.due&&!getR()){$('err').textContent='Cần nhập nội dung và thời hạn.';return}}
 t.pct=+$('pct').value;t.result=$('result').value.trim();t.note=$('note').value.trim();if(old){['title','unit','topic','due','remind','lead','pct','result','note'].forEach((k,i)=>{if($(F[i]).value===fo[i]&&old[k]!==undefined)t[k]=old[k]});if([...sel].sort().join()===fo[F.length])t.team=(old.team||[]).filter(x=>x!==t.lead)}const hd=getR();if(old?hd!==foY:hd){t.daily=!!hd;if(hd){t.due=mkR(hd);if(old?.done&&t.pct===old.pct){t.done=false;t.pct=0}}}if(hd&&(!old||hd!==foY||$('dH').value!==foH))t.rh=$('dH').value||'08:00';if(fin){t.done=!t.done;t.pct=t.done?100:Math.min(t.pct,95)}else t.done=t.pct===100;
 t.log=[...(t.log||[]),{at:Date.now(),text:old?(t.done&&!old.done?'Hoàn thành':old.done&&!t.done?'Mở lại việc':chg(old,t)):hd?`Giao việc, nhắc ${hn(t).toLowerCase()}`:'Giao việc'}].slice(-30);
 busy=true;$('save').disabled=true;try{await write(t);$('dlg').close();say('Đã lưu')}catch(e){$('err').textContent=e.code==='permission-denied'?'Bạn chỉ có quyền xem trang này.':'Chưa lưu được. Nội dung vẫn còn đây, hãy thử lại.'}busy=false;$('save').disabled=false}
function beep(){if(!ac)return;[0,.28,.56].forEach((s,i)=>{const o=ac.createOscillator(),g=ac.createGain(),a=ac.currentTime+s;o.frequency.value=i===2?1175:880;g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(.35,a+.02);g.gain.exponentialRampToValueAtTime(.0001,a+.24);o.connect(g).connect(ac.destination);o.start(a);o.stop(a+.25)});last=Date.now()}
let known=null;function tick(){if(!ready)return;const u=T.filter(t=>['late','due','soon'].includes(stat(t))),hm=new Date().toTimeString().slice(0,5),at=t=>t.daily&&t.rh&&stat(t)==='due'&&hm>=t.rh,k=new Set(u.flatMap(t=>at(t)?[t.id+stat(t),t.id+' giờ']:[t.id+stat(t)])),ring=known?u.filter(t=>at(t)&&!known.has(t.id+' giờ')&&known.has(t.id+stat(t))):[],fresh=known&&[...k].some(x=>!known.has(x)),hot=u.some(t=>stat(t)!=='soon');known=k;if(ring.length)say(`Đến giờ nhắc: ${ring.map(t=>t.title).join(', ')}`);if(ac&&(fresh||(hot&&Date.now()-last>18e5)))beep()}
$('who').onchange=draw;
$('snd').onclick=async()=>{if(ac){ac.close();ac=null}else try{ac=new(window.AudioContext||webkitAudioContext)();await ac.resume();beep()}catch{ac=null;say('Máy này không phát được chuông')}$('snd').setAttribute('aria-pressed',!!ac);$('snd').textContent=ac?'Tắt chuông':'Bật chuông'};
$('stats').onclick=e=>{const b=e.target.closest('button');if(b){fl=fl===b.dataset.k?'':b.dataset.k;if(tab==='ov')tab='jobs';draw()}};
for(const [i,k] of [['tOv','ov'],['tJobs','jobs'],['tMine','mine']])$(i).onclick=()=>{if(tab!==k)fl='';tab=k;endPick()};$('tPpl').onclick=()=>{tab='ppl';endPick()};$('tTop').onclick=()=>{tab='top';endPick()};$('q').oninput=draw;$('topic').onchange=draw;$('add').onclick=()=>open(null);
$('att').onclick=e=>{const b=e.target.closest('button');if(b)look(b.dataset.id)};
$('list').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.fin){b.disabled=true;flip(b.dataset.fin).finally(()=>b.disabled=false)}else if(b.dataset.ed)open(b.dataset.ed);else if(b.dataset.del)del1(b);else if(b.dataset.id)look(b.dataset.id)};
// ---- Cán bộ và chuyên đề
const keep=async(k,list)=>{const o=k==='people'?P:TP;if(k==='people'){P=list;idx()}else TP=list;draw();try{if(cfg)await cfg.doc(k).set({list});return true}catch{if(k==='people'){P=o;idx()}else TP=o;draw();say('Chưa lưu được, hãy thử lại.');return false}};
const nid=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const addP=async rows=>{if(!ready)return;const seen=new Set(P.filter(p=>!p.off).map(p=>(p.name+'|'+p.unit).toLowerCase())),n=[];for(const [name,unit='']of rows){const k=(name+'|'+unit).toLowerCase();if(!name||seen.has(k))continue;seen.add(k);n.push({id:nid(),name:name.slice(0,80),unit:unit.slice(0,60)})}
 if(!n.length){say('Không có người mới, tên đã có trong danh sách');return false}const ok=await keep('people',[...P,...n]);if(ok){say(`Đã thêm ${n.length} cán bộ, đang tạo tài khoản`);await logins(n.map(p=>p.id))}return ok};
$('pf').onsubmit=async e=>{e.preventDefault();if(await addP([[$('pn1').value.trim(),$('pu1').value.trim()]]))$('pf').reset()};
// ---- Xem, xóa từng việc
let vo=null;
function look(id){const t=T.find(x=>x.id===id);if(!t)return;vo=id;const k=stat(t),p=Math.max(0,Math.min(100,+t.pct||0));$('vt').textContent=t.title;
 $('vb').innerHTML=[['Trạng thái',`<span class="${k}"><span class="st">${ST[k]}</span> ${p}%<span class="bar" style="display:block"><i style="width:${p}%"></i></span></span>`],['Thời hạn',`${esc(hn(t))}, ${when(t).toLowerCase()}`],['Phụ trách chung',esc(nm(t.lead))],['Cùng thực hiện',(t.team||[]).map(x=>esc(nm(x))).join('<br>')],['Đơn vị nhận',esc(t.unit)],['Chuyên đề',esc(t.topic)],['Kết quả',esc(t.result)],['Ghi chú',esc(t.note)]].map(([a,b])=>`<dt>${a}</dt><dd>${b||'Chưa có'}</dd>`).join('');
 $('log').innerHTML=(t.log||[]).slice().reverse().map(l=>`<li>${esc(new Date(l.at).toLocaleString('vi-VN'))}: ${l.by?esc(nm(l.by))+', ':''}${esc(l.text)}</li>`).join('');
 $('vF').textContent=finT(t);if(!$('vd').open)$('vd').showModal()}
$('vL').onclick=()=>{const t=T.find(x=>x.id===vo);if(!t)return;const u=URL.createObjectURL(new Blob([ics(t)],{type:'text/calendar'})),a=document.createElement('a');a.href=u;a.download='nhac-viec.ics';a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4);say('Mở tệp vừa tải để thêm vào lịch')};
$('vC').onclick=()=>$('vd').close();$('vE').onclick=()=>{$('vd').close();open(vo)};
$('vF').onclick=()=>flip(vo);
const flip=async(id,back)=>{const o=T.find(x=>x.id===id);if(busy||!o)return;const t=JSON.parse(JSON.stringify(o));t.done=!t.done;t.pct=t.done?100:Math.min(+t.pct||0,95);t.log=[...(t.log||[]),{at:Date.now(),text:t.done?'Hoàn thành':'Mở lại việc'}].slice(-30);busy=true;try{await write(t);$('vd').close();say(t.done?t.daily&&RP(t).k==='d'?'Đã hoàn thành việc hôm nay':t.daily?'Đã hoàn thành kỳ này':'Đã hoàn thành':'Đã mở lại việc',t.daily&&!back?()=>flip(id,true):null)}catch{say('Chưa lưu được, hãy thử lại.')}finally{busy=false}};
const BIN='<i class="ic bin"></i>';
async function del1(b){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Xóa thật?';setTimeout(()=>{if(b.isConnected){delete b.dataset.ok;b.innerHTML=BIN}},5000);return}
 const t=T.find(x=>x.id===b.dataset.del);if(!t||busy)return;const o=JSON.parse(JSON.stringify(t));busy=true;try{if(col)await col.doc(o.id).delete();else{T=T.filter(x=>x.id!==o.id);draw()}say('Đã xóa công việc',async()=>{try{await write(o);say('Đã khôi phục')}catch{say('Chưa khôi phục được')}})}catch{say('Chưa xóa được, hãy thử lại.')}finally{busy=false}}
function hprev(){const c=getR();if(c){const t={daily:true,due:mkR(c)};$('hp').textContent=(c==='d'?'Mỗi ngày tự báo lại':`${rep(t)}, lần tới ${vn(K(t))}. Đến ngày thì báo`)+' cho đến khi bấm Hoàn thành.';return}const t={due:$('due').value,remind:Math.max(0,Math.round(+$('remind').value)||0)};if(!t.due){$('hp').textContent='';return}const k=stat(t);$('hp').innerHTML=`<span class="${k}"><span class="st">${ST[k]}</span></span> ${when(t)}`}
$('due').oninput=$('remind').oninput=hprev;
$('hq').onclick=e=>{const n=+e.target.dataset?.n;if(!n)return;const a=($('due').value||iso(new Date())).split('-').map(Number);$('due').value=iso(new Date(a[0],a[1]-1,a[2]+n));hprev()};
// ---- Chọn nhiều để xóa
const fold=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
const found=()=>{const q=fold($('ps').value).trim().split(/\s+/);return act().filter(p=>{const h=fold([p.name,p.unit,p.login,p.role==='member'?'':RN[p.role]].join(' '));return q.every(w=>h.includes(w))})};
$('ps').oninput=()=>draw();$('psf').onsubmit=e=>{e.preventDefault();draw();$('ps').focus()};
const shown=()=>tab==='jobs'?view().map(t=>t.id):tab==='ppl'?found().filter(p=>!fix(p.id)).map(p=>p.id):TP.map(t=>t.name);
function bar(){$('bar').hidden=!pick;if(!pick)return;const all=new Set(tab==='jobs'?T.map(t=>t.id):tab==='ppl'?act().map(p=>p.id):shown());for(const x of picks)if(!all.has(x))picks.delete(x);const v=shown();$('all').checked=v.length>0&&v.every(x=>picks.has(x));$('cnt').textContent=`Đã chọn ${picks.size}`;const A=pick==='asg',M=pick==='many';for(const i of ['barV','barE']){$(i).hidden=!M;$(i).disabled=!picks.size}const G=tab==='ppl';if(G)$('barV').hidden=true;$('barE').innerHTML=G?'Chỉnh sửa, phân quyền':'<i class="ic pen"></i>';$('barE').title=G?'':'Sửa';$('barE').setAttribute('aria-label',G?'Chỉnh sửa, phân quyền':'Sửa');$('barX').hidden=M&&(G||!isF);$('barW').hidden=!A;$('barX').classList.toggle('red',!A);$('barX').disabled=!picks.size||A&&!$('barW').value;if(A)opts($('barW'),'Chọn cán bộ phụ trách',act().map(p=>[p.id,p.name]));$('barX').textContent=A?`Giao ${picks.size} việc`:bar.ask?`Xóa thật ${picks.size} mục`:M?'':'Xóa mục đã chọn';if(M&&!bar.ask){$('barX').innerHTML=BIN;$('barX').setAttribute('aria-label','Xóa');$('barX').title='Xóa'}else{$('barX').removeAttribute('aria-label');$('barX').title=''}$('barM').textContent=bar.ask||''}
function endPick(){pick=false;picks.clear();bar.ask='';draw()}
$('delL').onclick=()=>{if(!ready)return;pick=tab==='jobs'?'many':true;picks.clear();bar.ask='';draw()};$('barC').onclick=endPick;
const startAsg=id=>{if(!ready)return;pick='asg';picks.clear();if(id)picks.add(id);bar.ask='';tab='jobs';fl='';$('q').value='';$('topic').value='';$('who').value='cap';$('barW').value='';draw();$('bar').scrollIntoView({block:'nearest'})};
$('asg').onclick=()=>startAsg();$('barW').onchange=bar;
async function assign(){const to=$('barW').value,old=T.filter(t=>picks.has(t.id)).map(t=>JSON.parse(JSON.stringify(t))),ok=[];for(const o of old)try{const t=JSON.parse(JSON.stringify(o));t.lead=to;t.team=(t.team||[]).filter(x=>x!==to);t.log=[...(t.log||[]),{at:Date.now(),text:'Phân công '+nm(to)}].slice(-30);await write(t);ok.push(o)}catch{}
 $('who').value='';endPick();say(`Đã giao ${ok.length}/${old.length} việc cho ${nm(to)}`,ok.length?async()=>{for(const o of ok)try{const t=T.find(x=>x.id===o.id);if(t)await write({...JSON.parse(JSON.stringify(t)),lead:o.lead,team:o.team||[]})}catch{}say('Đã hoàn tác')}:null)}
$('all').onchange=e=>{bar.ask='';for(const x of shown())e.target.checked?picks.add(x):picks.delete(x);draw()};
for(const k of ['list','pl','tl'])$(k).addEventListener('change',e=>{const id=e.target.dataset.p;if(id===undefined)return;e.stopImmediatePropagation();e.target.checked?picks.add(id):picks.delete(id);bar.ask='';e.target.closest('tr,.pr').classList.toggle('sel',e.target.checked);bar()});
$('barX').onclick=async()=>{if(busy||!picks.size)return;if(pick==='asg'){busy=true;try{await assign()}finally{busy=false}return}const ids=[...picks],n=ids.length;
 if(!bar.ask){const w=tab==='ppl'?T.filter(t=>!t.done&&ids.some(p=>has(t,p))).length:0;bar.ask=tab==='jobs'?`Sẽ xóa ${n} công việc. Bấm lần nữa để xóa.`:tab==='ppl'?`Sẽ xóa ${n} cán bộ.${w?` Còn ${w} việc chưa xong đang giao cho họ.`:''} Bấm lần nữa để xóa.`:`Sẽ xóa ${n} chuyên đề. Việc cũ vẫn giữ tên chuyên đề. Bấm lần nữa để xóa.`;bar();return}
 busy=true;try{
 if(tab==='jobs'){const old=T.filter(t=>picks.has(t.id)).map(t=>JSON.parse(JSON.stringify(t))),gone=[];for(const t of old)try{if(col)await col.doc(t.id).delete();else T=T.filter(x=>x.id!==t.id);gone.push(t)}catch{}
  endPick();say(gone.length===n?`Đã xóa ${n} công việc`:`Đã xóa ${gone.length}/${n} công việc, phần còn lại chưa xóa được`,gone.length?async()=>{let k=0;for(const t of gone)try{await write(t);k++}catch{}say(`Đã khôi phục ${k}/${gone.length} công việc`)}:null)}
 else if(tab==='ppl'){const S=new Set(ids),tp=TP;if(await keep('people',P.map(p=>S.has(p.id)?{...p,off:true}:p))){if(TP.some(t=>S.has(t.lead)))await keep('topics',TP.map(t=>S.has(t.lead)?{...t,lead:''}:t));endPick();say(`Đã xóa ${n} cán bộ`,async()=>{if(await keep('people',P.map(p=>S.has(p.id)?{...p,off:false}:p))){const m=Object.fromEntries(tp.map(t=>[t.name,t.lead]));await keep('topics',TP.map(t=>S.has(m[t.name])&&!t.lead?{...t,lead:m[t.name]}:t));say('Đã khôi phục')}})}}
 else{const S=new Set(ids),old=TP.filter(t=>S.has(t.name));if(await keep('topics',TP.filter(t=>!S.has(t.name)))){endPick();say(`Đã xóa ${n} chuyên đề`,async()=>{if(await keep('topics',[...TP,...old.filter(o=>!TP.some(t=>t.name===o.name))]))say('Đã khôi phục')})}}
 }finally{busy=false}};
// ---- Xem, sửa nhiều việc
const chosen=()=>T.filter(t=>picks.has(t.id)).sort((a,b)=>(!!a.done-!!b.done)||K(a).localeCompare(K(b)));
$('barV').onclick=()=>{const L=chosen();$('mt').textContent=`Xem ${L.length} công việc`;$('ml').innerHTML=L.map(t=>{const k=stat(t);return`<div class="vl ${k}"><h3>${esc(t.title)}</h3><p><span class="st">${ST[k]}</span> ${+t.pct||0}%, hạn ${esc(hn(t))} (${when(t).toLowerCase()})</p>`+[['Phụ trách chung',nm(t.lead)],['Cùng thực hiện',(t.team||[]).map(nm).join(', ')],['Đơn vị nhận',t.unit],['Chuyên đề',t.topic],['Kết quả',t.result],['Ghi chú',t.note]].filter(x=>x[1]).map(([a,b])=>`<p><b>${a}:</b> ${esc(b)}</p>`).join('')+'</div>'}).join('');$('md').showModal();$('md').scrollTop=0};
$('mc').onclick=()=>$('md').close();
const SF=['sL','sT','sU','sP','sD','sN','sR','sC','sK','sG','sY'];$('sC').innerHTML+=Array.from({length:21},(_,i)=>`<option value="${i*5}">${i*5}%${i===20?' (hoàn thành)':''}</option>`).join('');
function openS(v){const A=act().map(p=>[p.id,p.name]);opts($('sL'),'Giữ nguyên',[['cap',CAP],...A]);opts($('sT'),'Không thêm',A);opts($('sP'),'Giữ nguyên',topics());$('units').innerHTML=[...new Set(['Công an Phường An Lạc',...T.map(x=>x.unit)])].filter(Boolean).map(x=>`<option value="${esc(x)}">`).join('');
 SF.forEach((k,i)=>$(k).value=v?.[i]||'');$('se').textContent='';$('st').textContent=`Sửa ${picks.size} công việc`;$('ss').textContent=`Lưu cho ${picks.size} việc`;$('sd').showModal();$('sd').scrollTop=0}
$('barE').onclick=()=>tab==='ppl'?openR():openS();$('sc').onclick=()=>$('sd').close();$('sD').oninput=()=>{if($('sD').value)$('sN').value=''};$('sN').oninput=()=>{if($('sN').value)$('sD').value=''};
$('sf').onsubmit=async e=>{e.preventDefault();if(busy)return;const g=k=>$(k).value.trim();if(!SF.some(g)){$('se').textContent='Bạn chưa điền ô nào để đổi.';return}
 const old=[],fail=[];let same=0;busy=true;$('ss').disabled=true;try{for(const o of chosen().map(t=>JSON.parse(JSON.stringify(t)))){const t={...o,team:[...(o.team||[])]};
  if(g('sL'))t.lead=g('sL')==='cap'?'':g('sL');if(g('sT')&&!t.team.includes(g('sT')))t.team.push(g('sT'));t.team=t.team.filter(x=>x!==t.lead);if(g('sU'))t.unit=g('sU');if(g('sP'))t.topic=g('sP');
  if(g('sY')){if(!t.daily||cod(t)!==g('sY')){t.daily=true;t.due=mkR(g('sY'));t.rh=t.rh||'08:00';if(t.done){t.done=false;t.pct=0}}}else if(g('sD')){t.due=g('sD');if(t.daily)t.daily=false}else if(g('sN')&&!o.daily){const a=o.due.split('-').map(Number);t.due=iso(new Date(a[0],a[1]-1,a[2]+Math.round(+g('sN'))))}if(g('sR'))t.remind=Math.max(0,Math.min(60,Math.round(+g('sR'))));if(g('sC')){t.pct=+g('sC');t.done=t.pct===100}if(g('sK'))t.result=g('sK');if(g('sG'))t.note=g('sG');
  if(JSON.stringify(t)===JSON.stringify({...o,team:o.team||[]})){same++;continue}t.log=[...(o.log||[]),{at:Date.now(),text:chg(o,{...t,result:t.result||'',note:t.note||''})}].slice(-30);
  try{await write(t);old.push(o)}catch{fail.push(o.id)}$('ss').textContent=`Đang lưu ${old.length}`}
 }finally{busy=false;$('ss').disabled=false}
 const undo=old.length?async()=>{let k=0;for(const o of old)try{if(T.some(x=>x.id===o.id)){await write(o);k++}}catch{}say(`Đã hoàn tác ${k} việc`)}:null;
 if(fail.length){picks=new Set(fail);bar();$('st').textContent=`Sửa ${fail.length} công việc`;$('ss').textContent=`Lưu cho ${fail.length} việc`;$('se').textContent=`${fail.length} việc chưa lưu được. Bấm lưu để thử lại.`;if(old.length)say(`Đã sửa ${old.length} việc`,undo);return}
 $('sd').close();endPick();say(old.length?`Đã sửa ${old.length} việc${same?`, ${same} việc không có gì thay đổi`:''}`:'Không có gì thay đổi',undo)};
// ---- Giao việc, thêm theo danh sách
const cells=x=>{const R=[];let r=[],c='',q=false;x=x.replace(/\r\n?/g,'\n');for(let i=0;i<x.length;i++){const h=x[i];if(q){if(h==='"'){if(x[i+1]==='"'){c+='"';i++}else q=false}else c+=h}else if(h==='"'&&!c&&x.indexOf('"',i+1)>0&&/["\t\n]|$/.test(x[i+1]||''))q=true;else if(h==='\t'){r.push(c.trim());c=''}else if(h==='\n'){r.push(c.trim());R.push(r);r=[];c=''}else c+=h}r.push(c.trim());R.push(r);return R.filter(r=>r.some(Boolean))};
const date=x=>{x=String(x||'').trim();let m=x.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})$/),y,mo,d;if(m)[d,mo,y]=[+m[1],+m[2],+m[3]<100?2000+ +m[3]:+m[3]];else if(m=x.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))[y,mo,d]=[+m[1],+m[2],+m[3]];else return null;const o=new Date(y,mo-1,d);return o.getMonth()===mo-1&&o.getDate()===d?iso(o):null};
const HD=[['title',/nội dung|công việc/],['unit',/đơn vị/],['who',/cán bộ|phụ trách/],['topic',/chuyên đề/],['due',/thời hạn|hạn hoàn thành/],['state',/trạng thái/],['pct',/tiến độ/],['result',/kết quả/],['note',/ghi chú/]];
// “hàng ngày”, “thứ sáu hàng tuần”, “thứ 6 hàng tuần”, “ngày 15 hàng tháng”
const rcode=x=>{x=x.normalize('NFC').toLowerCase().replace(/hằng|mỗi/g,'hàng');if(/hàng ngày/.test(x))return'd';if(/hàng tuần/.test(x)){if(/chủ nhật|\bcn\b/.test(x))return'w7';const m=/thứ\s*([2-7]|hai|ba|tư|năm|sáu|bảy)/.exec(x);return m?'w'+(+m[1]?m[1]-1:['hai','ba','tư','năm','sáu','bảy'].indexOf(m[1])+1):''}if(/hàng tháng/.test(x)){const m=/(\d{1,2})/.exec(x);return m&&+m[1]>0&&+m[1]<32?'m'+ +m[1]:''}return''};
function parse(){let R=cells($('bulk').value),map=null;
 if(R.length){const h=R[0].map(x=>x.toLowerCase());if(h.length>1&&h.filter(x=>HD.some(([,r])=>r.test(x))).length>1){map={};h.forEach((x,i)=>{const f=HD.find(([k,r])=>r.test(x)&&!(k in map));if(f)map[f[0]]=i});R=R.slice(1)}}
 return R.map(r=>{let m=map;if(!m||m.title===undefined){if(r.length>1&&/^\d+\.?$/.test(r[0]))r=r.slice(1);m={title:0,unit:1,who:2,topic:3,due:4,...(r.length>=8?{pct:5,result:6,note:7}:{note:5})}}
  const g=k=>m[k]===undefined?'':r[m[k]]||'',bad=[],add=[],o={title:g('title').replace(/\s+/g,' ').slice(0,300),unit:(g('unit')||$('bU').value.trim()).slice(0,120),topic:(g('topic').replace(/^\d+\.\s*/,'')||$('bT').value).slice(0,80),result:g('result').slice(0,1000),note:g('note').slice(0,1000)};
  const tp=[...TP.map(t=>t.name)].find(x=>x.toLowerCase()===o.topic.toLowerCase());if(tp)o.topic=tp;
  if(!o.title)bad.push('thiếu nội dung');const dt=g('due');const rc=dt?rcode(dt):$('bY').value;if(rc){o.daily=true;o.due=mkR(rc);o.rh='08:00'}else o.due=dt?date(dt):$('bD').value;if(!o.due&&!o.daily)bad.push(dt?`ngày “${dt}” chưa đúng`:'thiếu thời hạn');
  const w=g('who').replace(/\)(?=\s*[^\s;,\n])/g,');').split(/[;,\n]+/).map(x=>x.trim()).filter(Boolean),ids=[];let lead='';
  for(const x of w){const ch=/phụ trách chung/i.test(x),n=/chưa phân cán bộ/i.test(x)?'':x.replace(/\(.*?\)/g,'').replace(/\s+/g,' ').trim();if(!n)continue;const f=act().filter(p=>p.name.normalize('NFC').toLowerCase()===n.normalize('NFC').toLowerCase());let id;if(f.length>1){bad.push(`có ${f.length} người tên ${n}`);continue}if(f.length)id=f[0].id;else if($('bN').checked){id='+'+n;add.push(n)}else{bad.push(`chưa có cán bộ ${n}`);continue}if(!ids.includes(id))ids.push(id);if(ch&&!lead)lead=id}
  if(!w.length){lead=$('bL').value;if(lead==='tp')lead=TP.find(t=>t.name===o.topic)?.lead||'';if(lead&&!act().some(p=>p.id===lead))lead=''}else lead=lead||ids[0]||'';
  const pc=parseFloat(g('pct'));o.pct=pc>=0&&pc<=100?Math.round(pc):0;o.done=o.pct===100;return{...o,lead,team:ids.filter(x=>x!==lead),bad,add}})}
const lines=()=>cells($('bulk').value).map(r=>r.length>1?r:r[0].split(/[,;]/).map(x=>x.trim())).map(r=>r.length>1&&/^\d+\.?$/.test(r[0])?r.slice(1):r).filter(r=>r[0]&&!/^(họ tên|họ và tên|chuyên đề|tên chuyên đề)$/i.test(r[0]));
let kind='jobs';
function prev(){$('be').textContent='';if(kind!=='jobs'){const n=lines().length;$('bs').textContent=n?`Thêm ${n} ${kind==='ppl'?'cán bộ':'chuyên đề'}`:'Thêm';$('bs').disabled=!n;$('bp').innerHTML='';return}
 const R=parse(),ok=R.filter(r=>!r.bad.length).length;$('bs').disabled=!ok;$('bs').textContent=ok?`Thêm ${ok} việc`:'Thêm việc';const nn=x=>x&&x[0]==='+'?x.slice(1)+' (mới)':nm(x);
 $('bp').innerHTML=R.length?`<p><b>${ok} việc thêm được${R.length>ok?`, ${R.length-ok} dòng cần sửa`:''}</b></p><ol>`+R.map(r=>`<li class="${r.bad.length?'bad':''}">${esc(r.title||'(trống)')}: ${esc(r.bad.length?r.bad.join('; '):[r.lead,...r.team].map(nn).join(', ')+', hạn '+hn(r).toLowerCase())}</li>`).join('')+'</ol>':''}
function openB(k,d){kind=k;const J=k==='jobs';$('bt').textContent=J?'Thêm công việc từ danh sách':k==='ppl'?'Thêm cán bộ theo danh sách':'Thêm chuyên đề theo danh sách';$('bh').textContent=J?'Mỗi dòng một việc. Có thể chỉ ghi nội dung, hoặc dán từ Excel các cột: nội dung, đơn vị nhận, cán bộ, chuyên đề, thời hạn, ghi chú. Ở cột thời hạn có thể ghi “hàng ngày”, “thứ sáu hàng tuần” hoặc “ngày 15 hàng tháng”. Nhiều cán bộ thì cách nhau bằng dấu chấm phẩy, người đầu tiên là phụ trách chung. Việc chưa ghi cán bộ sẽ để ở “'+CAP+'” để phân công sau.':k==='ppl'?'Mỗi dòng một người: họ tên, đội. Có thể dán hai cột từ Excel.':'Mỗi dòng một chuyên đề.';
 $('bl').textContent='Danh sách';$('bulk').placeholder=J?'Báo cáo tuần\nCông văn trả lời đơn vị A':k==='ppl'?'Nguyễn Văn Mẫu, Đội 1':'Tên chuyên đề';$('bo').hidden=!J;opts($('bL'),CAP,[['tp','Cán bộ của chuyên đề (nếu đã chọn)'],...act().map(p=>[p.id,p.name])]);opts($('bT'),'Chọn chuyên đề',topics());
 $('bulk').value=d?.t||'';$('bD').value=d?.d||day(7);$('bL').value=d?.l||'';$('bT').value=d?.p||'';$('bU').value=d?.u||'';$('bN').checked=!!d?.n;$('bY').value='';prev();if(!$('bd').open)$('bd').showModal()}
$('addL').onclick=()=>{if(ready)openB(tab)};$('bc').onclick=()=>$('bd').close();for(const k of ['bulk','bD','bL','bT','bU','bN','bY'])$(k).addEventListener('input',prev);
$('bf').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;$('bs').disabled=true;try{
 if(kind==='ppl'){if(await addP(lines().map(r=>[r[0],r[1]||''])))$('bd').close()}
 else if(kind==='top'){const seen=new Set(TP.map(t=>t.name.toLowerCase())),n=[];for(const[x]of lines()){const k=x.toLowerCase();if(!seen.has(k)){seen.add(k);n.push({name:x.slice(0,80),lead:''})}}if(!n.length)$('be').textContent='Các chuyên đề này đã có.';else if(await keep('topics',[...TP,...n])){$('bd').close();say(`Đã thêm ${n.length} chuyên đề`)}}
 else{const R=parse(),G=R.filter(r=>!r.bad.length),nw=[...new Map(G.flatMap(r=>r.add).map(n=>[n.toLowerCase(),n])).values()],id={};
  if(nw.length){const a=nw.map(n=>({id:nid(),name:n.slice(0,80),unit:''}));if(!await keep('people',[...P,...a]))return;a.forEach((p,i)=>id['+'+nw[i].toLowerCase()]=p.id)}
  const f=x=>x&&x[0]==='+'?id[x.toLowerCase()]:x,made=[];let no=T.length;for(const{bad,add,...r}of G){const t={...r,id:'v'+nid(),no:++no,remind:3,lead:f(r.lead),team:r.team.map(f),log:[{at:Date.now(),text:r.daily?`Giao việc, nhắc ${hn(r).toLowerCase()}`:'Giao việc'}]};try{await write(t);made.push(t.id)}catch{break}$('bs').textContent=`Đang thêm ${made.length}/${G.length}`}
  const err=G.length-made.length,badN=R.length-G.length;const undo=isF&&made.length?async()=>{for(const i of made)try{if(col)await col.doc(i).delete();else{T=T.filter(t=>t.id!==i);draw()}}catch{}say('Đã hủy lần thêm vừa rồi')}:null;
  if(!err&&!badN)$('bd').close();else{const raw=cells($('bulk').value),hd=raw.length-R.length,left=raw.filter((_,i)=>{if(i<hd)return true;const r=R[i-hd];return r.bad.length||G.indexOf(r)>=made.length});const Q=x=>/[\t\n"]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x;$('bulk').value=left.map(r=>r.map(Q).join('\t')).join('\n');prev();$('be').textContent=err?`${err} việc chưa lưu được, vẫn còn trong danh sách. Hãy thử lại.`:`Còn ${badN} dòng cần sửa ở trên.`}
  if(made.length)say(`Đã thêm ${made.length} việc`,undo)}
 }finally{busy=false;$('bs').disabled=false;if($('bd').open&&!$('be').textContent)prev()}};
let pe=null;
$('pl').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('g'in b.dataset){startAsg();return}if(b.dataset.m){const id=b.dataset.m,w=T.filter(t=>has(t,id)&&!t.done).sort((a,b)=>K(a).localeCompare(K(b)));try{await navigator.clipboard.writeText(`Nhắc việc gửi ${nm(id)}:\n`+w.map((t,i)=>`${i+1}. ${t.title}, hạn ${hn(t)} (${when(t).toLowerCase()}), tiến độ ${t.pct}%`).join('\n')+'\nĐề nghị báo lại tiến độ.');say('Đã sao chép. Dán vào Zalo hoặc tin nhắn để gửi.')}catch{say('Trình duyệt không cho sao chép')}return}
 pe=P.find(p=>p.id===b.dataset.e);$('eN').value=pe.name;$('eU').value=pe.unit;$('pm').textContent='';$('px').textContent='Xóa cán bộ';$('px').hidden=$('eR').disabled=fix(pe.id);$('eR').value=pe.role||'member';$('eS').textContent='Lưu';$('eL').value=pe.login||'';$('eL').disabled=$('eW').disabled=pe.id===mid||/@/.test(pe.login);$('eP').hidden=$('eL').disabled;$('eD').hidden=$('eL').disabled||!pe.uid;$('eD').textContent='Xóa tài khoản đăng nhập';loadW();$('eI').textContent=/@/.test(pe.login)?'Tài khoản Admin chính đăng nhập bằng email nên không đổi ở đây, và luôn giữ quyền Admin.':pe.id===mid?'Bạn không tự đổi được tên đăng nhập của mình. Để đổi mật khẩu, bấm vào tên bạn ở đầu trang.':pe.uid?'Đổi tên đăng nhập hoặc mật khẩu thì người này phải đăng nhập lại bằng mật khẩu tạm.':'Chưa có tài khoản. Để trống thì trang tự đặt tên đăng nhập theo họ tên.';$('eP').textContent=pe.uid?'Cấp lại mật khẩu':'Tạo tài khoản đăng nhập';$('pd').showModal()};
$('pc').onclick=()=>$('pd').close();
// Tên đăng nhập vừa gõ: '' nếu không đổi, null nếu chưa dùng được (đã báo lỗi)
const typed=()=>{const v=$('eL').value.trim().toLowerCase(),no=m=>{$('pm').textContent=m;$('eL').focus();return null};if($('eL').disabled||v===(pe.login||''))return'';
 if(!v)return no('Hãy nhập tên đăng nhập.');if(!/^[a-z0-9]+([._-][a-z0-9]+)*$/.test(v)||v.length<3)return no('Tên đăng nhập cần từ 3 ký tự, chỉ gồm chữ không dấu, số và dấu chấm, gạch ngang ở giữa. Ví dụ: an.doi1');
 const o=P.find(p=>p.id!==pe.id&&!p.off&&p.login===v);return o?no(`${o.name} đang dùng tên đăng nhập này. Hãy chọn tên khác.`):v};
// Mật khẩu tạm của người đang sửa: ow là giá trị đang có, '' nếu họ đã tự đổi
let ow='';
const loadW=()=>{const p=pe,W=$('eW');ow='';W.value='';if(W.disabled){W.placeholder='';return}if(!p.uid){W.placeholder='Để trống thì trang tự tạo';return}W.disabled=true;W.placeholder='Đang tải…';
 acct(p.uid).then(a=>{if(pe!==p)return;ow=W.value=temp(a);W.placeholder=a&&!a.mustChange?'Người này đã tự đổi mật khẩu. Gõ mật khẩu mới để cấp lại':'Không lưu. Gõ mật khẩu mới để cấp lại'},()=>{if(pe===p)W.placeholder='Chưa tải được. Gõ mật khẩu mới để cấp lại'}).finally(()=>{if(pe===p)W.disabled=false})};
const typedW=()=>{const v=$('eW').value.trim();if($('eW').disabled||v===ow)return'';const no=m=>{$('pm').textContent=m;$('eW').focus();return null};if(!v)return no('Hãy nhập mật khẩu, hoặc bấm Cấp lại mật khẩu để trang tự tạo.');return/^[A-Za-z0-9][\x21-\x7e]{7,}$/.test(v)?v:no('Mật khẩu cần từ 8 ký tự, không dấu, không khoảng trắng, bắt đầu bằng chữ hoặc số.')};
const warn=v=>(v?`Tên đăng nhập sẽ đổi từ ${pe.login} thành ${v}. `:ow?'':'Người này đã tự đổi mật khẩu, nên khi cấp lại, tên đăng nhập sẽ được thêm số ở cuối. ')+(v?'Tên và mật khẩu cũ sẽ không dùng được nữa.':'Mật khẩu cũ sẽ không dùng được nữa.');
$('eD').onclick=async()=>{if(busy)return;if($('eD').textContent!=='Bấm lần nữa để xóa'){$('pm').textContent='Người này sẽ không đăng nhập được nữa. Tên và công việc vẫn còn trong danh sách.';$('eD').textContent='Bấm lần nữa để xóa';return}busy=true;try{await unlog(pe);$('pd').close();say('Đã xóa tài khoản đăng nhập')}catch{$('pm').textContent='Chưa xóa được, hãy thử lại.'}finally{busy=false}};
$('eW').oninput=$('eL').oninput=()=>{$('pm').textContent='';$('eS').textContent='Lưu';$('eP').textContent=pe.uid?'Cấp lại mật khẩu':'Tạo tài khoản đăng nhập'};
$('ef').onsubmit=async e=>{e.preventDefault();const name=$('eN').value.trim();if(!name||busy)return;const v=typed(),w=v===null?null:typedW();if(w===null)return;
 if((v||w)&&pe.uid&&$('eS').textContent==='Lưu'){$('pm').textContent=warn(v);$('eS').textContent='Bấm lần nữa để đổi';return}
 busy=true;$('eS').disabled=true;try{if(!await keep('people',P.map(p=>p.id===pe.id?{...p,name,unit:$('eU').value.trim(),role:$('eR').disabled?p.role:$('eR').value}:p)))return;
  if(!v&&!w){$('pd').close();say('Đã lưu');return}await relog(v,w)}finally{busy=false;$('eS').disabled=false}};
const relog=async(v,w)=>{const er=await logins([pe.id],v,w);if(er&&(v||w)){$('eS').textContent='Lưu';$('eP').textContent=pe.uid?'Cấp lại mật khẩu':'Tạo tài khoản đăng nhập';$('pm').textContent=er;return}$('pd').close();$('made').scrollIntoView({block:'nearest'})};
$('px').onclick=async()=>{if($('px').textContent==='Xóa cán bộ'){const n=T.filter(t=>has(t,pe.id)&&!t.done).length;$('pm').textContent=n?`Người này còn ${n} việc chưa xong. Nên giao lại cho người khác trước.`:'';$('px').textContent='Bấm lần nữa để xóa';return}
 if(await keep('people',P.map(p=>p.id===pe.id?{...p,off:true}:p))){if(TP.some(t=>t.lead===pe.id))await keep('topics',TP.map(t=>t.lead===pe.id?{...t,lead:''}:t));$('pd').close();say('Đã xóa khỏi danh sách')}};
$('tf').onsubmit=async e=>{e.preventDefault();const name=$('tn').value.trim();if(!name||!ready)return;if(TP.some(t=>t.name.toLowerCase()===name.toLowerCase())){say('Chuyên đề này đã có');return}if(await keep('topics',[...TP,{name,lead:''}])){$('tn').value='';say('Đã thêm chuyên đề')}};
$('tl').onchange=e=>keep('topics',TP.map((t,k)=>k===+e.target.dataset.i?{...t,lead:e.target.value}:t));
// Xem một chuyên đề: cán bộ chuyên đề, số việc và danh sách việc
const seeTopic=t=>{const L=T.filter(x=>x.topic===t.name).sort((a,b)=>(!!a.done-!!b.done)||K(a).localeCompare(K(b))),n=ORD.map(k=>[ST[k],L.filter(x=>stat(x)===k).length]).filter(x=>x[1]);
 $('mt').textContent=t.name;$('ml').innerHTML=`<p style="margin-top:0"><b>Cán bộ chuyên đề:</b> ${t.lead?esc(nm(t.lead)):'Chưa chọn'}<br><b>Số công việc:</b> ${L.length}${n.length?` (${n.map(([a,b])=>`${b} ${a.toLowerCase()}`).join(', ')})`:''}</p>`+(L.map(x=>`<button class="tk ${stat(x)}" data-id="${esc(x.id)}"><b>${esc(x.title)}</b><span>${when(x)}</span><small>${esc(nm(x.lead))}</small><small>${esc(hn(x))}, ${+x.pct||0}%</small></button>`).join('')||'<p>Chưa có công việc nào thuộc chuyên đề này.</p>');$('md').showModal();$('md').scrollTop=0};
$('ml').onclick=e=>{const b=e.target.closest('button[data-id]');if(b){$('md').close();look(b.dataset.id)}};
let xo='';
$('xC').onclick=()=>$('xd').close();
$('xf').onsubmit=async e=>{e.preventDefault();if(busy)return;const n=$('xN').value.trim(),lead=$('xL').value,o=TP.find(t=>t.name===xo);if(!n)return;if(!o){$('xm').textContent='Chuyên đề này vừa bị xóa hoặc đổi tên. Hãy đóng và mở lại.';return}
 if(TP.some(t=>t!==o&&t.name.toLowerCase()===n.toLowerCase())){$('xm').textContent='Đã có chuyên đề tên này.';return}
 busy=true;try{await retopic(xo,n,TP.map(t=>t===o?{...t,name:n,lead}:t));lg('edit',`Sửa chuyên đề “${xo}”${n!==xo?` thành “${n}”`:''}, cán bộ chuyên đề: ${lead?nm(lead):'chưa chọn'}`);$('xd').close();say('Đã lưu chuyên đề')}catch{$('xm').textContent='Chưa lưu được, hãy thử lại.'}finally{busy=false}};
$('tl').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.w){seeTopic(TP[+b.dataset.w]);return}if(b.dataset.r){const t=TP[+b.dataset.r];xo=t.name;$('xN').value=t.name;opts($('xL'),'Chưa chọn cán bộ',act().map(p=>[p.id,p.name]));$('xL').value=t.lead||'';$('xm').textContent='';$('xd').showModal();return}if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Xóa thật?';setTimeout(()=>{if(b.isConnected){delete b.dataset.ok;b.innerHTML=BIN}},5000);return}keep('topics',TP.filter((_,k)=>k!==+b.dataset.x))};
$('tp').onchange=()=>{const t=TP.find(x=>x.name===$('tp').value);if(!cur&&t?.lead&&act().some(p=>p.id===t.lead)){$('lead').value=t.lead;people()}};
$('copy').onclick=async()=>{const c=x=>{x=String(x??'').replace(/[\t\r\n]+/g,' ');return/^[=+\-@]/.test(x)?"'"+x:x},r=[['STT','Nội dung báo cáo','Đơn vị nhận','Cán bộ phụ trách','Chuyên đề','Thời hạn','Trạng thái','Tiến độ %','Kết quả','Ghi chú'],...view().map((t,i)=>[i+1,t.title,t.unit,names(t).join('; '),t.topic,hn(t),ST[stat(t)],t.pct,t.result,t.note])];try{await navigator.clipboard.writeText(r.map(x=>x.map(c).join('\t')).join('\n'));say('Đã sao chép. Mở Excel và bấm Ctrl+V.')}catch{say('Trình duyệt không cho sao chép')}};
$('pct').oninput=()=>$('pv').textContent=$('pct').value;$('pq').oninput=people;$('lead').onchange=people;$('pick').onchange=e=>{e.target.checked?sel.add(e.target.value):sel.delete(e.target.value);$('pn').textContent=sel.size};
$('f').onsubmit=e=>{e.preventDefault();save()};$('f').onkeydown=e=>{if(e.key==='Enter'&&e.target.type==='search')e.preventDefault()};$('fin').onclick=()=>save(true);$('cls').onclick=()=>$('dlg').close();
let today=iso(new Date());setInterval(()=>{const d=iso(new Date());if(d!==today){today=d;T=T.map(norm);draw();heal()}tick()},3e4);
// Tệp lịch: điện thoại tự báo lúc 8:00 vào ngày bắt đầu nhắc và ngày hết hạn
function ics(t){const e=s=>String(s).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1'),R=RP(t),D=t.daily&&(t.done||K(t)<now())?nxt(t):K(t),d=D.replace(/-/g,''),[h,mi]=(t.daily&&t.rh||'08:00').split(':'),z=+h*60+ +mi+30,z2=x=>String(x).padStart(2,'0'),end=z<1440?z2(z/60|0)+z2(z%60):'2359',RR=R.k==='d'?'DAILY':R.k==='w'?`WEEKLY;BYDAY=${['MO','TU','WE','TH','FR','SA','SU'][R.n-1]}`:'MONTHLY;'+(R.n===31?'BYMONTHDAY=-1':R.n>28?`BYMONTHDAY=${R.n===30?'28,29,30':'28,29'};BYSETPOS=-1`:`BYMONTHDAY=${R.n}`),r=t.daily?0:Math.max(0,Math.round(t.remind??3)),al=n=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Nhắc việc',`TRIGGER:${n?`-P${n}D`:'PT0S'}`,'END:VALARM'];
 return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Nhac viec//VI','BEGIN:VEVENT',`UID:${t.id}@nhac-viec`,`DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g,'')}`,`DTSTART:${d}T${h}${mi}00`,`DTEND:${d}T${end}00`,`SUMMARY:${e((t.daily?'Việc định kỳ: ':'Hết hạn: ')+t.title)}`,...(t.daily?['RRULE:FREQ='+RR]:[]),...(r?al(r):[]),...al(0),'END:VEVENT','END:VCALENDAR',''].join('\r\n')}
if(top!==self){document.body.textContent='';throw new Error('không cho nhúng trang')}
// ==== Kết nối Firebase: đăng nhập, phân quyền, lưu dữ liệu ====
const DOM='nhacviec.example';// đuôi nội bộ cho tên đăng nhập, không phải email thật
const local=['localhost','127.0.0.1'].includes(location.hostname);
let conf=null;for(const u of ['cau-hinh.json'])if(!conf?.apiKey)try{const r=await fetch(u,{cache:'no-cache'});if(r.ok)conf=await r.json()}catch{}
if(local)conf={projectId:'demo-nhacviec',...conf,apiKey:'demo'};
if(!conf?.apiKey){$('wait').textContent='Trang chưa được cài xong. Người quản lý hãy chạy bộ cài ở thư mục 1, rồi tải lại toàn bộ thư mục 2 lên GitHub.';throw new Error('no config')}
const app=fb.initializeApp(conf),auth=fb.getAuth(app),db=fb.getFirestore(app);
if(local){fb.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});fb.connectFirestoreEmulator(db,'127.0.0.1',8080)}
const show=i=>{for(const k of ['wait','login','newpw','app'])$(k).hidden=k!==i;$('nav').hidden=i!=='app';$('ubar').hidden=i==='login'||i==='wait'&&!auth.currentUser};
const wait=m=>{$('wait').textContent=m;show('wait')};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

// Số liệu chung cho thẻ Tổng quan: chỉ có thời hạn, trạng thái, tiến độ, chuyên đề của từng việc, không có nội dung hay tên người.
// Trang của Admin, Quản lý tự ghi lại khi lệch; cán bộ cập nhật việc của mình thì ghi kèm.
const TQ=fb.doc(db,'settings','tongquan'),sv=t=>({d:t.due,r:t.remind??3,x:!!t.done,p:+t.pct||0,c:t.topic||'',...(t.daily?{n:t.day||''}:{})}),sk=v=>v&&[v.d,v.r,v.x,v.p,v.c,v.n??'-'].join('|');
let ht=0;const heal=()=>{clearTimeout(ht);ht=setTimeout(()=>{if(!isA||!ready||!okS)return;const n=Object.fromEntries(T.map(t=>[t.id,sv(t)])),k=Object.keys(n);if(S&&k.length===Object.keys(S).length&&k.every(i=>sk(n[i])===sk(S[i])))return;fb.setDoc(TQ,{t:n,last:''}).catch(e=>console.warn(e?.code))},1500)};

// Lưu công việc: chỉ ghi phần đã đổi, để không đè cập nhật của người khác
const MEM=['pct','done','result','note','day'];
col={doc:id=>({async set(b){const o=T.find(t=>t.id===id),r=fb.doc(db,'tasks',id),n={...b,people:[...new Set([b.lead,...(b.team||[])].filter(Boolean))]},sig=(l=>x=>({by:mid,...x}))();
  if(!o){if(n.daily)n.day=now();await fb.setDoc(r,{...n,log:(n.log||[]).map(sig)});return}
  const d={};for(const k in n)if(k!=='log'&&!same(n[k],o[k])&&(isA||MEM.includes(k)))d[k]=n[k];
  if((n.daily||o.daily)&&(o.day!==now()||'pct'in d||'done'in d)){d.pct=+n.pct||0;d.done=!!n.done;d.day=now()}
  const had=new Set((o.log||[]).map(x=>JSON.stringify(x))),add=(n.log||[]).filter(x=>!had.has(JSON.stringify(x))).map(sig);
  if(add.length)d.log=fb.arrayUnion(...add);else if(isA&&!same(n.log,o.log))d.log=n.log;
  if(!Object.keys(d).length)return;
  if(!isA&&S)try{const w=fb.writeBatch(db);w.update(r,d);w.update(TQ,{['t.'+id]:sv({...o,...d}),last:id});await w.commit();return}catch(e){if(e.code!=='permission-denied'&&e.code!=='not-found')throw e}
  await fb.updateDoc(r,d)},
 delete:()=>fb.deleteDoc(fb.doc(db,'tasks',id))})};
let M={},S=null,okS=false;
cfg={doc:k=>({async set({list}){
  if(k==='topics'){await fb.setDoc(fb.doc(db,'settings','topics'),{list});return}
  const w=fb.writeBatch(db);for(const p of list){const m=M[p.id],n={name:p.name,unit:p.unit||'',role:p.role||'member',active:!p.off};if(!m)w.set(fb.doc(db,'members',p.id),{...n,login:'',uid:''});else if(p.id!==mid||n.active){const d={};for(const f in n)if(n[f]!==m[f])d[f]=n[f];if(Object.keys(d).length)w.update(fb.doc(db,'members',p.id),d)}}
  await w.commit()}})};

// Lịch sử truy cập, chỉnh sửa: chỉ thêm được, không sửa hay xóa được; chỉ Admin đọc được. Không bao giờ ghi mật khẩu vào đây.
const lg=async(k,x)=>{if(!mid||!auth.currentUser)return;try{await fb.addDoc(fb.collection(db,'logs'),{at:fb.serverTimestamp(),m:mid,k,x:String(x).slice(0,1000)})}catch(e){console.warn(e?.code)}};
const dev=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)?'điện thoại':'máy tính';let lp=0,came=false,lin=false;
const ping=async(on=true)=>{const u=auth.currentUser;if(!mid||!u||!came)return;lp=Date.now();try{await fb.setDoc(fb.doc(db,'presence',mid),{at:fb.serverTimestamp(),on,dev,u:u.uid})}catch(e){console.warn(e?.code)}};
// Có thao tác thì báo, nhiều nhất 5 phút một lần
const touch=()=>{if(came&&!document.hidden&&Date.now()-lp>3e5)ping()};for(const e of ['pointerdown','keydown','wheel'])addEventListener(e,touch,{passive:true});document.addEventListener('visibilitychange',touch);
const enter=()=>{if(came)return;came=true;ping();let old=0;const k='mo-'+mid;try{old=+localStorage.getItem(k)||0;localStorage.setItem(k,Date.now())}catch{}if(lin)lg('in',`Đăng nhập trên ${dev}`);else if(Date.now()-old>18e5)lg('open',`Mở trang trên ${dev}`);lin=false};
const watch=()=>{if(PRs||!ready)return;PRs=true;subD.push(fb.onSnapshot(fb.collection(db,'presence'),s=>{PR=Object.fromEntries(s.docs.map(d=>{const x=d.data({serverTimestamps:'estimate'});return[d.id,{...x,at:x.at?.toMillis()||0}]}));if(tab==='ov')draw()},e=>console.warn(e?.code)))};
setInterval(()=>{if(tab==='ov'&&isA&&PR&&!document.hidden)draw()},3e4);
$('sum').onclick=e=>{if(!e.target.closest('#onT'))return;lo=!lo;draw();$('onT').focus()};
$('onb').onclick=e=>{const b=e.target.closest('[data-l]');if(b)openLg(b.dataset.l)};
// Ghi lại các lần sửa việc, cán bộ, chuyên đề
let TS=[];{const c0=col,g0=cfg;
 col={doc:id=>{const d=c0.doc(id),o=T.find(t=>t.id===id),n=o?.title||'';return{async set(b){const h=new Set((o?.log||[]).map(x=>JSON.stringify(x))),L=b.log||[],a=L.filter(x=>!h.has(JSON.stringify(x))).map(x=>x.text);await d.set(b);
   lg('edit',o?`Sửa việc “${n}”: ${a.join('; ')||'hoàn tác thay đổi'}`:`${Date.now()-(L.at(-1)?.at||0)<3e4?'Giao việc':'Khôi phục việc'} “${b.title}”${b.lead?' cho '+nm(b.lead):''}`)},
  async delete(){await d.delete();lg('edit',`Xóa việc “${n}”`)}}}};
 cfg={doc:k=>({async set(v){const G=new Map(),add=(a,b)=>G.set(a,[...(G.get(a)||[]),b]);
  if(k==='topics'){const o=new Map(TS.map(t=>[t.name,t.lead||''])),n=new Map(v.list.map(t=>[t.name,t.lead||'']));for(const[x,l]of n)if(!o.has(x))add('Thêm chuyên đề',x);else if(o.get(x)!==l)add(`Đổi cán bộ chuyên đề thành ${l?nm(l):'chưa chọn'}`,x);for(const x of o.keys())if(!n.has(x))add('Xóa chuyên đề',x)}
  else for(const p of v.list){const m=M[p.id];if(!m){add('Thêm cán bộ',p.name);continue}if(m.name!==p.name)add('Đổi họ tên',`${m.name} thành ${p.name}`);if((m.unit||'')!==(p.unit||''))add(`Đổi đội thành ${p.unit||'(trống)'}`,p.name);if((m.role||'member')!==(p.role||'member'))add(`Đổi quyền thành ${RN[p.role||'member']}`,p.name);if(m.active!==!p.off)add(p.off?'Xóa cán bộ':'Khôi phục cán bộ',p.name)}
  await g0.doc(k).set(v);if(G.size)lg('edit',[...G].map(([a,b])=>`${a}: ${b.join(', ')}`).join('. '))}})}}
// Xem lịch sử: tải 200 mục mỗi lần, mới nhất trước
let LG=[],lgE=null,lgMore=false,lgT=0;const LK={in:'Đăng nhập',out:'Đăng xuất',open:'Mở trang',view:'Xem mật khẩu tạm',edit:'Chỉnh sửa'};
const lgHit=()=>LG.filter(x=>(!$('lgP').value||x.m===$('lgP').value)&&(!$('lgK').value||($('lgK').value==='e')===(x.k==='edit')));
const lgDraw=()=>{const L=lgHit();$('lgl').innerHTML=L.map(x=>`<div class="lg"><small>${esc(new Date(x.at).toLocaleString('vi-VN'))} · ${LK[x.k]||''}</small><b>${esc(nm(x.m))}</b>: ${esc(x.x)}</div>`).join('');$('lgN').hidden=!lgMore;$('lgm').textContent=L.length?`${L.length} mục${lgMore?', còn mục cũ hơn':''}.`:lgMore?'Chưa thấy mục nào phù hợp trong phần đã tải. Bấm Xem thêm để tìm tiếp.':'Không có mục nào.'};
async function lgLoad(more){const t=++lgT;if(!more){LG=[];lgE=null;$('lgl').innerHTML=''}$('lgm').textContent='Đang tải…';$('lgN').hidden=true;const want=lgHit().length+30,day=$('lgD').value;
 try{for(let i=0;i<5;i++){const c=[];if(day){const[y,m,d]=day.split('-').map(Number);c.push(fb.where('at','>=',new Date(y,m-1,d)),fb.where('at','<',new Date(y,m-1,d+1)))}c.push(fb.orderBy('at','desc'));if(lgE)c.push(fb.startAfter(lgE));c.push(fb.limit(200));
   const s=await fb.getDocs(fb.query(fb.collection(db,'logs'),...c));if(t!==lgT)return;LG.push(...s.docs.map(d=>{const x=d.data({serverTimestamps:'estimate'});return{...x,at:x.at.toMillis()}}));lgE=s.docs.at(-1)||lgE;lgMore=s.docs.length===200;if(!lgMore||lgHit().length>=want)break}lgDraw()}
 catch(e){console.warn(e?.code);if(t===lgT)$('lgm').textContent='Chưa tải được lịch sử, hãy thử lại.'}}
function openLg(id=''){if(!isF)return;opts($('lgP'),'Tất cả tài khoản',[...P].sort((a,b)=>a.name.localeCompare(b.name,'vi')).map(p=>[p.id,p.name+(p.off?' (đã xóa)':'')]));$('lgP').value=id;$('lgK').value='';$('lgD').value='';$('lgd').showModal();lgLoad()}
$('lgB').onclick=()=>{if(ready)openLg()};$('lgX').onclick=()=>$('lgd').close();$('lgd').onclose=()=>{lgT++;LG=[];$('lgl').innerHTML=''};$('lgN').onclick=()=>lgLoad(true);$('lgD').onchange=()=>lgLoad();$('lgP').onchange=$('lgK').onchange=()=>{lgDraw();if(lgMore&&lgHit().length<30)lgLoad(true)};

// Đổi tên chuyên đề: đổi luôn trong các công việc đang dùng tên cũ
const retopic=async(o,n,list)=>{const ids=o===n?[]:T.filter(t=>t.topic===o).map(t=>t.id);do{const w=fb.writeBatch(db);for(const i of ids.splice(0,400))w.update(fb.doc(db,'tasks',i),{topic:n});if(!ids.length)w.set(fb.doc(db,'settings','topics'),{list});await w.commit()}while(ids.length)};

// Tạo tài khoản, cấp lại mật khẩu
// Mật khẩu tạm nằm trong accounts/<mã>, theo phân quyền chỉ quản lý và chính người đó đọc được. Người đó đổi mật khẩu rồi thì mật khẩu tạm hết tác dụng.
const acct=u=>new Promise((ok,no)=>{let f=()=>{};const h=setTimeout(()=>{f();no(new Error('chờ quá lâu'))},12000);f=fb.onSnapshot(fb.doc(db,'accounts',u),{includeMetadataChanges:true},s=>{if(s.metadata.fromCache)return;clearTimeout(h);queueMicrotask(()=>f());ok(s.exists()?s.data():null)},e=>{clearTimeout(h);no(e)})});
const temp=a=>a?.mustChange&&a.pw||'';
const second=()=>{const a=fb.initializeApp(conf,'tao'+Date.now()),au=fb.initializeAuth(a,{persistence:fb.inMemoryPersistence});if(local)fb.connectAuthEmulator(au,'http://127.0.0.1:9099',{disableWarnings:true});return[a,au]};
// Bỏ hẳn tài khoản cũ khi còn biết mật khẩu tạm, để dùng lại được tên đăng nhập
const free=async(au,login,pw)=>{try{await fb.deleteUser((await fb.signInWithEmailAndPassword(au,login+'@'+DOM,pw)).user)}catch(e){if(!/invalid-credential|user-not-found|wrong-password/.test(e.code))throw e}};
let made=[];
const plain=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,30)||'canbo';
const pass=()=>{const a='abcdefghjkmnpqrstuvwxyz23456789';return Array.from(crypto.getRandomValues(new Uint32Array(8)),x=>a[x%a.length]).join('')};
// want: tên đăng nhập do quản lý tự đặt. Trả về câu báo lỗi, hoặc '' nếu xong.
let okIds=new Set(),gap='';// ai đã cấp xong ở lần chạy gần nhất; gap: người bị dừng giữa chừng, tạm chưa đăng nhập được
async function logins(ids,want='',setPw=''){okIds=new Set();gap='';if(!ids.length)return'';const[a2,au]=second();
 $('mkA').disabled=true;let bad=0,why='';for(const [i,id] of ids.entries()){const p=P.find(x=>x.id===id);if(!p)continue;$('msg').hidden=false;say(`Đang tạo tài khoản ${i+1}/${ids.length}`);if($('rd').open)$('rm').textContent=`Đang cấp ${i+1}/${ids.length}: ${p.name}. Đừng đóng trang.`;
  const b=plain(p.name),own=p.login&&!/@/.test(p.login)&&!new RegExp(`^${b}\\d*$`).test(p.login)?p.login.replace(/\.\d+$/,''):'';let c=null,login='',cut=false;try{const old=p.uid?temp(await acct(p.uid)):'',pw=setPw||want&&old||pass(),keepL=old&&(!want||want===p.login)?p.login:'';
   const names=want?[want]:[...(keepL?[keepL]:[]),...Array.from({length:59},(_,n)=>own?`${own}.${n+2}`:b+(n?n+1:''))];if(keepL){await free(au,keepL,old);cut=true}
   for(login of names)try{c=await fb.createUserWithEmailAndPassword(au,login+'@'+DOM,pw);break}catch(e){if(e.code!=='auth/email-already-in-use')throw e;if(want){why=' Tên đăng nhập này đang có hoặc đã từng có người dùng. Hãy chọn tên khác.';throw e}}
   if(!c)throw new Error('hết tên');
   const w=fb.writeBatch(db);if(p.uid)w.delete(fb.doc(db,'accounts',p.uid));w.set(fb.doc(db,'accounts',c.user.uid),{m:id,mustChange:true,pw});w.update(fb.doc(db,'members',id),{login,uid:c.user.uid});await w.commit();okIds.add(id);made=made.filter(m=>m.id!==id).concat({id,name:p.name,login,pw});
   if(old&&login!==p.login)await free(au,p.login,old).catch(()=>{})}
  catch(e){if(!why)console.error(e);bad++;why=why||(e.code==='auth/too-many-requests'?' Firebase đang giới hạn, hãy thử lại sau một giờ.':'');if(c)try{await fb.deleteUser(c.user)}catch{}if(cut)gap+=(gap?', ':'')+p.name;if(why)break}}
 if(okIds.size)lg('edit',`Cấp tài khoản, mật khẩu tạm cho: ${[...okIds].map(nm).join(', ')}`);await fb.deleteApp(a2);$('mkA').disabled=false;showMade();const er=bad?(want?'Chưa đổi được tên đăng nhập.':'Có người chưa tạo được tài khoản.')+(why||' Hãy thử lại.'):'';say(er||'Đã tạo tài khoản');return er}
async function unlog(p){const old=temp(await acct(p.uid)),w=fb.writeBatch(db);w.delete(fb.doc(db,'accounts',p.uid));w.update(fb.doc(db,'members',p.id),{login:'',uid:''});await w.commit();lg('edit',`Xóa tài khoản đăng nhập của ${p.name}`);made=made.filter(m=>m.id!==p.id);showMade();if(old){const[a,au]=second();await free(au,p.login,old).catch(()=>{});await fb.deleteApp(a)}}
const tin=m=>`Mời ${m.name} dùng trang Quản lý nhắc việc.\nĐịa chỉ: ${new URL('.',location.href).href}\nTên đăng nhập: ${m.login}\nMật khẩu tạm: ${m.pw}\nLần đầu đăng nhập sẽ đặt mật khẩu mới.`;
function showMade(){$('made').innerHTML=made.length?`<p style="margin-top:0"><b>Hãy gửi mật khẩu tạm riêng cho từng người.</b> Có thể xem lại ở nút “Tài khoản và mật khẩu” cho đến khi họ tự đổi.</p>`+made.map((m,i)=>`<div class="pr doing"><b>${esc(m.name)}</b><div>${esc(m.login)}<br><code>${esc(m.pw)}</code></div><button class="b" data-c="${i}">Sao chép tin gửi</button></div>`).join('')+'<div class="row"><button class="main" data-c="all">Sao chép cả danh sách</button><button data-c="x">Đã gửi xong, ẩn đi</button></div>':''}
$('made').onclick=async e=>{const c=e.target.dataset?.c;if(c===undefined)return;if(c==='x'){if(e.target.dataset.ok){made=[];showMade()}else{e.target.dataset.ok=1;e.target.textContent='Bấm lần nữa để ẩn'}return}try{await navigator.clipboard.writeText(c==='all'?'Họ tên\tTên đăng nhập\tMật khẩu tạm\n'+made.map(m=>`${m.name}\t${m.login}\t${m.pw}`).join('\n'):tin(made[+c]));say('Đã sao chép')}catch{say('Trình duyệt không cho sao chép')}};
$('mkA').onclick=async()=>{if(busy)return;busy=true;try{await logins(act().filter(p=>!p.uid).map(p=>p.id))}finally{busy=false}};
$('eP').onclick=async()=>{if(busy)return;const v=typed(),w=v===null?null:typedW();if(w===null)return;if(pe.uid&&$('eP').textContent!=='Bấm lần nữa để cấp lại'){$('pm').textContent=warn(v);$('eP').textContent='Bấm lần nữa để cấp lại';return}busy=true;try{await relog(v,w||pass())}finally{busy=false}};
// Chỉnh sửa, phân quyền cho nhiều cán bộ
$('edP').onclick=()=>{if(!ready)return;pick='many';picks.clear();bar.ask='';draw()};
const gbtn=()=>{$('gm').textContent='';$('gs').textContent=`Lưu cho ${picks.size} người`;delete $('gs').dataset.ok};
function openR(){const N=[...picks].map(nm);$('gt').textContent=`Chỉnh sửa ${N.length} cán bộ`;$('gn').textContent=N.slice(0,6).join(', ')+(N.length>6?` và ${N.length-6} người khác`:'');$('gf').reset();gbtn();$('gd').showModal()}
$('gc').onclick=()=>$('gd').close();$('gU').oninput=$('gR').onchange=gbtn;
$('gf').onsubmit=async e=>{e.preventDefault();if(busy)return;const u=$('gU').value.trim(),r=$('gR').value;if(!u&&!r){$('gm').textContent='Bạn chưa điền ô nào để đổi.';return}
 const old=new Map(P.filter(p=>picks.has(p.id)&&!fix(p.id)&&(u&&p.unit!==u||r&&(p.role||'member')!==r)).map(p=>[p.id,p])),n=old.size;if(!n){$('gm').textContent='Những người này đã có sẵn thông tin như vậy.';return}
 const ch=r?[...old.values()].filter(p=>(p.role||'member')!==r):[];if(ch.length&&!$('gs').dataset.ok){const lose=ch.filter(p=>p.role==='admin').length;$('gm').textContent=`${ch.length} người sẽ chuyển sang quyền ${RN[r]}.`+(r==='admin'?' Admin xem được mật khẩu tạm, thêm bớt người và đổi quyền của người khác.':'')+(lose?` Trong đó ${lose} người mất quyền Admin.`:'');$('gs').dataset.ok=1;$('gs').textContent='Bấm lần nữa để lưu';return}
 busy=true;$('gs').disabled=true;try{if(!await keep('people',P.map(p=>old.has(p.id)?{...p,unit:u||p.unit,role:r||p.role}:p))){$('gm').textContent='Chưa lưu được, hãy thử lại.';return}
  $('gd').close();endPick();say(`Đã chỉnh sửa ${n} cán bộ`,async()=>{if(await keep('people',P.map(p=>{const o=old.get(p.id);return o?{...p,unit:o.unit,role:o.role||'member'}:p})))say('Đã hoàn tác')})}finally{busy=false;$('gs').disabled=false}};
// Cấp lại mật khẩu cho mọi tài khoản quyền Cán bộ. Dừng giữa chừng thì bấm làm tiếp cho những người còn lại.
let RS=[],run=false;
const rids=()=>RS.filter(x=>!($('rk').checked&&x.own)).map(x=>x.id);
const rbtn=()=>{const n=rids().length;$('rg').textContent=`Cấp lại cho ${n} người`;$('rg').disabled=!n;delete $('rg').dataset.ok};
$('rsA').onclick=async()=>{if(!ready||busy)return;const L=act().filter(p=>p.uid&&(p.role||'member')==='member'&&!fix(p.id));RS=[];$('rk').checked=false;$('rkl').hidden=true;$('rm').textContent='';$('rg').textContent='Đang tải…';$('rg').disabled=true;$('ri').innerHTML='<p>Đang kiểm tra các tài khoản…</p>';$('rd').showModal();
 try{const R=await Promise.all(L.map(async p=>{const a=await acct(p.uid);return{id:p.id,own:!temp(a)}}));if(!$('rd').open)return;RS=R}catch{$('ri').innerHTML='<p>Chưa kiểm tra được, hãy đóng và thử lại.</p>';return}
 const o=RS.filter(x=>x.own).length,k=RS.length-o;$('ri').innerHTML=RS.length?`<p style="margin-top:0">Có <b>${RS.length}</b> tài khoản cán bộ. Mỗi người sẽ có mật khẩu tạm mới, mật khẩu cũ không dùng được nữa. Tài khoản Admin và Quản lý không bị đổi.</p>`+(o?`<p>${k} người vẫn giữ nguyên tên đăng nhập. <b>${o} người</b> đã tự đổi mật khẩu hoặc có tài khoản tạo từ bản cũ, nên tên đăng nhập của họ sẽ được thêm số ở cuối.</p>`:'<p>Tên đăng nhập của mọi người giữ nguyên.</p>'):'<p>Chưa có tài khoản cán bộ nào.</p>';
 $('rkl').hidden=!o||!k;$('rks').textContent=`Bỏ qua ${o} người đó, giữ mật khẩu hiện tại của họ`;rbtn()};
$('rk').onchange=()=>{$('rm').textContent='';rbtn()};$('rc').onclick=()=>{if(!run)$('rd').close()};$('rd').oncancel=e=>{if(run)e.preventDefault()};
addEventListener('beforeunload',e=>{if(run)e.preventDefault()});
$('rg').onclick=async()=>{const ids=rids();if(busy||!ids.length)return;if(!$('rg').dataset.ok){$('rg').dataset.ok=1;$('rm').textContent=`Mật khẩu cũ của ${ids.length} người sẽ hết dùng được ngay.`;$('rg').textContent='Bấm lần nữa để cấp lại';return}
 busy=run=true;$('rg').disabled=$('rc').disabled=$('rk').disabled=true;let er='';try{er=await logins(ids)}catch{er='Mất kết nối.'}finally{busy=run=false;$('rc').disabled=$('rk').disabled=false}
 const left=ids.filter(i=>!okIds.has(i));if(!left.length){$('rd').close();say(`Đã cấp lại mật khẩu cho ${ids.length} người`);$('made').scrollIntoView({block:'nearest'});return}
 RS=RS.filter(x=>left.includes(x.id));$('ri').innerHTML=`<p style="margin-top:0">Đã cấp cho <b>${ids.length-left.length}/${ids.length}</b> người. Còn ${left.length} người chưa được cấp: ${left.map(i=>esc(nm(i))).join(', ')}.</p><p>${gap?`<b>${esc(gap)}</b> tạm thời chưa đăng nhập được cho đến khi cấp xong. Những người còn lại vẫn dùng mật khẩu cũ.`:'Họ vẫn dùng mật khẩu cũ.'}</p>`;
 $('rkl').hidden=true;$('rk').checked=false;rbtn();$('rg').textContent=`Làm tiếp cho ${left.length} người`;$('rm').textContent=/giới hạn/.test(er)?'Firebase đang giới hạn số tài khoản tạo trong một giờ. Hãy quay lại sau một giờ rồi làm tiếp.':'Chưa xong, hãy thử làm tiếp.'};
// Danh sách tài khoản kèm mật khẩu tạm
let AL=[];
$('aX').onclick=()=>$('ad').close();
$('acL').onclick=async()=>{if(!ready)return;lg('view','Mở danh sách tài khoản và mật khẩu tạm');AL=[];$('aC').disabled=true;$('al').innerHTML='<p>Đang tải…</p>';$('ad').showModal();
 AL=await Promise.all(act().map(async p=>{let s='';if(!p.uid)s='Chưa có tài khoản';else if(/@/.test(p.login))s='Admin chính, tự giữ mật khẩu';else try{const a=await acct(p.uid);s=temp(a)||(a&&!a.mustChange?'Đã tự đổi mật khẩu':'Không lưu, cần cấp lại')}catch{s='Chưa tải được'}return[p.name,p.unit,p.login||'',s]}));
 if(!$('ad').open){AL=[];return}$('al').innerHTML='<table><thead><tr><th>STT</th><th>Họ tên</th><th>Đội</th><th>Tên đăng nhập</th><th>Mật khẩu</th></tr></thead><tbody>'+AL.map((r,i)=>`<tr class="doing"><td>${i+1}</td>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')+'</tbody></table>';$('aC').disabled=false};
$('ad').onclose=()=>{AL=[];$('al').innerHTML=''};
$('aC').onclick=async()=>{const c=x=>{x=String(x).replace(/[\t\r\n]+/g,' ');return/^[=+\-@]/.test(x)?"'"+x:x};try{await navigator.clipboard.writeText([['STT','Họ tên','Đội','Tên đăng nhập','Mật khẩu'],...AL.map((r,i)=>[i+1,...r])].map(r=>r.map(c).join('\t')).join('\n'));say('Đã sao chép. Mở Excel và bấm Ctrl+V.');$('ad').close()}catch{$('aC').textContent='Trình duyệt không cho sao chép'}};

// Thanh tiêu đề cố định: báo chiều cao để thanh chọn nhiều nằm ngay bên dưới
new ResizeObserver(()=>document.documentElement.style.setProperty('--hh',(getComputedStyle($('hd')).position==='sticky'?$('hd').offsetHeight:0)+'px')).observe($('hd'));

// Tự nhận bản mới: so số phiên bản trên mạng với trang đang mở, tải lại khi không ai đang gõ dở
const VER=document.documentElement.dataset.v;let next='';if(location.search.startsWith('?v='))history.replaceState(null,'',location.pathname);
const fresh=()=>{if(!next||busy||pick||made.length||document.querySelector('dialog[open]')||[...document.querySelectorAll('input:not([type=checkbox]):not([type=range]),textarea')].some(x=>x.value&&x.offsetParent))return;try{if(sessionStorage.getItem('ban')===next)return;sessionStorage.setItem('ban',next)}catch{return}location.replace(location.pathname+'?v='+encodeURIComponent(next))};
const check=async()=>{try{const r=await fetch('index.html?t='+Date.now(),{cache:'no-store'}),v=r.ok&&/data-v="([\w.-]+)"/.exec(await r.text())?.[1];if(v&&v!==VER){next=v;fresh()}}catch{}};
check();setInterval(check,9e5);setInterval(fresh,15e3);document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});

// Màu sắc trang, nhớ riêng trên từng máy
const MAU=[['','Xanh lá','#0b4d35','#eef1ef'],['duong','Xanh dương','#0b3f7a','#edf1f6'],['do','Đỏ','#a30d2a','#f5f2f2']];
const paint=c=>{const m=MAU.find(x=>x[0]===c)||MAU[0];document.documentElement.dataset.c=m[0];document.querySelector('meta[name=theme-color]').content=m[2];$('cl').innerHTML=MAU.map(x=>`<button data-c="${x[0]}" aria-pressed="${x===m}"><i style="--m:${x[2]};--n:${x[3]}"></i>${x[1]}</button>`).join('')};
paint(document.documentElement.dataset.c||'');
$('thm').onclick=()=>$('cd').showModal();$('cX').onclick=()=>$('cd').close();
$('cl').onclick=e=>{const b=e.target.closest('button');if(!b)return;paint(b.dataset.c);try{localStorage.setItem('mau',b.dataset.c)}catch{}$('cl').querySelector('[aria-pressed=true]').focus()};

// Tài khoản của tôi: ai cũng tự đổi được mật khẩu của mình
const eye=t=>{for(const k of ['u0','u1','u2'])$(k).type=t?'text':'password'};
$('us').onchange=e=>eye(e.target.checked);$('uX').onclick=()=>$('ud').close();$('ud').onclose=()=>{$('uf').reset();eye(false)};
$('me').onclick=()=>{if(!my||!isA&&!ready)return;$('ui').innerHTML=`<b>${esc(my.name)}</b>${my.unit?', '+esc(my.unit):''}<br>Tên đăng nhập: ${esc(my.login)}`;$('uu').value=my.login;$('um').textContent='';$('ud').showModal()};
$('uf').onsubmit=async e=>{e.preventDefault();const o=$('u0').value,n=$('u1').value,no=m=>{$('um').textContent=m};if(busy)return;if(n!==$('u2').value)return no('Hai lần nhập mật khẩu mới chưa giống nhau.');if(n===o)return no('Mật khẩu mới phải khác mật khẩu hiện tại.');if(n===mypw)return no('Hãy đặt mật khẩu khác mật khẩu tạm ban đầu.');
 no('');busy=true;try{await fb.signInWithEmailAndPassword(auth,auth.currentUser.email,o);await fb.updatePassword(auth.currentUser,n);$('ud').close();say('Đã đổi mật khẩu');lg('edit','Tự đổi mật khẩu của mình')}catch(x){no(/credential|wrong-password/.test(x.code)?'Mật khẩu hiện tại không đúng.':ae(x))}finally{busy=false}};

// Đăng nhập
let mypw='',subA=[],subD=[];const live=(q,f)=>fb.onSnapshot(q,{includeMetadataChanges:true},f,lost);
const off=a=>{a.forEach(f=>f());a.length=0};
function clear(){off(subD);T=[];P=[];M={};PN={};TP=[];S=null;PR=null;PRs=false;TS=[];clearTimeout(ht);ready=okP=okT=okS=false;known=null;pick=false;picks.clear();fl='';tab='jobs';made=[];showMade();for(const d of document.querySelectorAll('dialog'))if(d.open)d.close();for(const k of ['q','who','topic','ps'])$(k).value='';$('list').innerHTML='<div class="empty">Đang tải danh sách công việc…</div>'}
const lost=e=>{console.warn(e?.code);if(auth.currentUser){clear();wait('Bạn không còn quyền xem hoặc đã mất kết nối. Hãy tải lại trang.')}};
fb.onAuthStateChanged(auth,u=>{came=lo=false;off(subA);clear();my=mid=null;mypw='';$('me').textContent='';if(!u){show('login');return}wait('Đang tải…');
 let cm=null,acc=null,mk1=false;const go=()=>{if(!my)return;if(!my.active){clear();wait('Tài khoản đã bị khóa. Hãy liên hệ quản lý.');return}$('me').textContent=my.name;$('me').dataset.i=(my.name.trim().split(/\s+/).pop()||'?')[0].toUpperCase();
  if(acc.mustChange){show('newpw');return}const f=my.role==='admin',a=f||my.role==='manager';if(subD.length&&a===isA&&f===isF)return;clear();isA=a;isF=f;tab=a?'jobs':'mine';document.body.classList.toggle('mem',!a);document.body.classList.toggle('ql',a&&!f);show('app');listen();enter()};
 subA.push(live(fb.doc(db,'accounts',u.uid),async s=>{if(!s.exists()){if(s.metadata.fromCache)return;if(mid){lost();return}if(mk1)return;mk1=true;
   try{const id=nid(),w=fb.writeBatch(db);w.set(fb.doc(db,'members',id),{name:'Quản lý',unit:'',role:'admin',active:true,login:u.email,uid:u.uid});w.set(fb.doc(db,'accounts',u.uid),{m:id,mustChange:false});await w.commit()}catch{wait('Tài khoản này không còn dùng được. Hãy liên hệ quản lý để được cấp lại.')}return}
  acc=s.data();mypw=acc.pw||'';if(cm!==acc.m){cm=mid=acc.m;subA.push(fb.onSnapshot(fb.doc(db,'members',mid),m=>{if(!m.exists())return;my=m.data();go()},lost))}else go()}))});
function listen(){const fin=()=>{if(okT&&okP&&!ready){ready=true}draw();tick();heal()};
 subD.push(live(TQ,s=>{if(!s.exists()&&s.metadata.fromCache)return;S=s.exists()?s.data().t:null;if(!s.metadata.fromCache)okS=true;if(tab==='ov')draw();heal()}));
 subD.push(live(fb.collection(db,'members'),s=>{if(okP&&!s.docChanges().length)return;M=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));P=s.docs.map(d=>{const{active,...x}=d.data();return{...x,id:d.id,...(active?{}:{off:true})}});idx();if(!s.metadata.fromCache)okP=true;fin()}));
 const c=fb.collection(db,'tasks');subD.push(live(isA?c:fb.query(c,fb.where('people','array-contains',mid)),s=>{if(okT&&!s.docChanges().length)return;T=s.docs.map(d=>norm({...d.data(),id:d.id}));if(!s.metadata.fromCache)okT=true;fin()}));
 subD.push(live(fb.doc(db,'settings','topics'),s=>{if(!s.exists()&&s.metadata.fromCache)return;TS=TP=s.exists()?s.data().list:T0.map(name=>({name,lead:''}));draw()}))}
const AE={'auth/invalid-credential':'Tên đăng nhập hoặc mật khẩu không đúng.','auth/wrong-password':'Tên đăng nhập hoặc mật khẩu không đúng.','auth/user-not-found':'Tên đăng nhập hoặc mật khẩu không đúng.','auth/invalid-email':'Tên đăng nhập không hợp lệ.','auth/too-many-requests':'Thử sai quá nhiều lần. Hãy chờ vài phút.','auth/network-request-failed':'Không có kết nối mạng.','auth/weak-password':'Mật khẩu quá yếu.','auth/requires-recent-login':'Hãy đăng xuất rồi đăng nhập lại.'},ae=e=>AE[e.code]||'Có lỗi, hãy thử lại.';
const mail=()=>{const x=$('em').value.trim().toLowerCase();return x.includes('@')?x:x+'@'+DOM};
$('login').onsubmit=async e=>{e.preventDefault();$('le').textContent='';lin=true;try{await fb.signInWithEmailAndPassword(auth,mail(),$('pw').value);$('pw').value=''}catch(x){lin=false;$('le').textContent=ae(x)}};
$('forgot').onclick=async()=>{if(!$('em').value.includes('@')){$('le').textContent='Hãy báo Admin bấm “Cấp lại mật khẩu” cho bạn.';return}try{await fb.sendPasswordResetEmail(auth,mail());$('le').textContent='Nếu email này có tài khoản, thư đặt lại mật khẩu đã được gửi.'}catch(x){$('le').textContent=ae(x)}};
$('newpw').onsubmit=async e=>{e.preventDefault();$('ne').textContent='';if($('np').value===mypw){$('ne').textContent='Hãy đặt mật khẩu khác mật khẩu tạm.';return}try{await fb.updatePassword(auth.currentUser,$('np').value);$('np').value='';await fb.updateDoc(fb.doc(db,'accounts',auth.currentUser.uid),{mustChange:false});lg('edit','Đặt mật khẩu riêng lần đầu')}catch(x){$('ne').textContent=ae(x)}};
$('out').onclick=async()=>{await Promise.race([Promise.all([ping(false),lg('out',`Đăng xuất trên ${dev}`)]),new Promise(r=>setTimeout(r,2000))]);await fb.signOut(auth)};
