var Core=(function(){
'use strict';
const P='عشار',E='فاضي',AB='أجهضت';
const DEF={KitMax:8,KitMate:5,FirstTestDays:10,SecondTestDays:21,GestationDays:31,MaxBirthDays:35,WeaningAge:35,MinWeanDays:28,RemateDays:10,BuckRestHours:48,BacterialVaccineCycle:90,ViralVaccineCycle:180,AlertWindow:3,TargetSaleWeight:2,FirstMatingAge:150,MinAttempts:2,GoodRatePct:.75,PoorRatePct:.5,BirthAlertDays:4,BacDose:2,VirDose:.5,VacPlanDays:30,VacOrdId:0,VacOrdBac:0,VacOrdVir:0,VacOrdDays:0,VacOrdDate:0,VacOrdDone:0,VacBuyAlert:3,VacCover:30,WeanBeforeBirthDays:5,SprayDays:10,SprayLast:0,BacVaccineFrom:4,BacVaccineTo:6,VacGap:10,BacEarlyDays:20,BacToMateDays:6,InduceDay:33,KitNoDeath:0,KitNoMove:0};
const CH=250;
/* v224: حد أقصى لخانات الأيام والساعات — رقم خيالي كان بيوقّع شاشة اليوم */
const cfgMax=k=>/Hours$/.test(k)?8760:/(Days|Age|Cycle|Cover|Window|From|To|Gap)$/.test(k)||k==='InduceDay'?3650:k==='KitMax'?30:Infinity;
function cfgSane(c){for(const k in DEF){const v=Number(c[k]);if(!(isFinite(v)&&v>=0&&v<=cfgMax(k)))c[k]=DEF[k]}return c}
const SRC=['','من المزرعة','من الخارج'];
const AN=(s,l)=>[['c',l,'txt',1],['bd','تاريخ الميلاد/الإدخال','date'],['sl','السلالة','txt'],['s','الحالة',s],['src','المصدر',SRC],['gm','كود الأم الوالدة (الجدة)','txt'],['gf','كود الأب الوالد (الجد)','txt'],['vb','آخر تحصين بكتيري','date'],['vv','آخر تحصين فيروسي','date'],['vx','قرار التحصين البكتيري',['','v','m']],['vxd','تاريخ القرار','date'],['rf','مش راضية تتلقح (من تاريخ)','date'],['rfl','سجل محاولات الرفض','txt'],['nt','ملاحظات','txt']];
const SCHEMA={
br:[['m','كود الأم','ref',1],['b','كود الذكر','ref',1],['d','تاريخ التلقيح','date',1],['tm','وقت التلقيح','time'],['r1','نتيجة الجسة الأولى',['',P,E]],['r2','نتيجة الجسة الثانية',['','لسه عشار',AB]],['bd','الولادة (الفعلي)','date'],['al','مواليد أحياء','int'],['dd','مواليد ميتة','int'],['ab','حقنة المضاد الحيوي (التاريخ)','date'],['vt','حقنة الفيتامينات (التاريخ)','date'],['ox','حقنة الطلق الصناعي (التاريخ)','date'],['oxb','شراء الطلق (التاريخ)','date'],['wd','الفطام (الفعلي)','date'],['wc','عدد المفطومين','int'],['kd','نفق أثناء الرضاعة','int'],['ki','صغار منقولة إليها','int'],['ko','صغار منقولة منها','int'],['nb','الجسة مش باينة (التاريخ)','date'],['kk','صغار اتسابت تحتها','int'],['nt','ملاحظات','txt'],['vx','قرار التحصين البكتيري',['','v','m']]],
kl:[['d','التاريخ','date',1],['ty','النوع',['نفوق','نقل'],1],['r','سجل الأم','txt',1],['m','كود الأم','txt',1],['n','العدد','int',1],['tr','سجل الأم المستقبلة','txt'],['tm','كود الأم المستقبلة','txt']],
does:AN(['نشطة','مستبعدة','نافقة'],'كود الأم'),
bucks:AN(['نشط','مستبعد','نافق'],'كود الذكر'),
sales:[['d','تاريخ البيع','date',1],['n','عدد الأرانب المباعة','int',1],['w','الوزن الإجمالي (كجم)','dec',1],['p','سعر الكيلو','dec',1],['cu','الزبون/الجهة','cu'],['bt','مرتبط بدفعة (اختياري)','txt'],['nt','ملاحظات','txt']],
exp:[['d','التاريخ','date',1],['ty','النوع',['علف','فيتامينات ومكمّلات','مضادات حيوية وأدوية','تحصينات','أخرى'],1],['dt','البيان/التفاصيل','txt'],['a','المبلغ','dec',1],['nt','ملاحظات','txt']],
cust:[['c','اسم الزبون/الجهة','txt',1],['ty','نوع الزبون',['','جزار','مطعم','تاجر','فرد','أخرى']],['ph','رقم التواصل','tel'],['nt','ملاحظات','txt']]};
const num=v=>{if(v===''||v==null)return null;const n=Number(v);return isFinite(n)?n:null};
/* v130: «العدد تحتها دلوقتي» = الأحياء وقت الولادة − النافق − المنقول منها + المنقول إليها (وبعد الفطام = عدد المفطومين).
   «المربّاة» = الأساس اللي بتتحسب عليه نسبة الفطام: النقل ما يظلمش الأم، والنفوق يفضل محسوب عليها */
const kv=v=>num(v)||0;
const kitsNow=r=>{const wc=num(r.wc);if(r.wd&&wc!=null)return wc;const al=num(r.al);if(al==null&&!kv(r.ki))return null;return Math.max(0,(al||0)-kv(r.kd)-kv(r.ko)+kv(r.ki))};
const raised=r=>{const al=num(r.al);if(al==null&&!kv(r.ki))return null;return Math.max(0,(al||0)-kv(r.ko)+kv(r.ki))};
const kitsMoved=r=>!!(r&&(kv(r.kd)||kv(r.ki)||kv(r.ko))); /* v214: تفصيل عدد الصغار بعد النقل/النفوق — فاضي لو مفيش حركة */ const kitBreak=r=>{if(!kitsMoved(r))return '';const al=num(r.al)||0,n=Math.max(0,al-kv(r.kd)-kv(r.ko)+kv(r.ki)),wc=num(r.wc);return 'كان معاها '+al+(kv(r.ki)?' + اتنقل لها '+kv(r.ki):'')+(kv(r.ko)?' − اتنقل منها '+kv(r.ko):'')+(kv(r.kd)?' − نفق '+kv(r.kd):'')+' = الإجمالي '+n+(r.wd&&wc!=null&&wc!==n?' · اتفطم '+wc:'')}; 
const D0=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const[y,m,d]=s.split('-').map(Number);if(y<1990||y>2100)return null;const t=Date.UTC(y,m-1,d),c=new Date(t);return c.getUTCMonth()===m-1&&c.getUTCDate()===d?t/864e5:null};
/* date parsing is the hottest call (every record is parsed many times per screen): results are cached by string */
const DC=new Map();const D=s=>{if(typeof s!=='string'||s.length!==10)return null;let v=DC.get(s);if(v!==undefined)return v;v=D0(s);if(DC.size>60000)DC.clear();DC.set(s,v);return v};
const F=n=>n==null?'':new Date(n*864e5).toISOString().slice(0,10);
const p2=n=>String(n).padStart(2,'0');
const todayS=()=>{const t=new Date();return t.getFullYear()+'-'+p2(t.getMonth()+1)+'-'+p2(t.getDate())};
let ctr=0;const uid=()=>Date.now().toString(36)+(ctr++).toString(36)+Math.random().toString(36).slice(2,5);
const act=a=>!!a&&(!a.s||String(a.s).startsWith('نشط'));
const saleTotal=s=>(num(s.w)||0)*(num(s.p)||0);
function clean(t,o){const r={id:typeof o.id==='string'&&o.id?o.id.slice(0,40):uid()};
for(const f of SCHEMA[t]){const k=f[0],ty=f[2];let v=o[k];if(v==null||v==='')continue;if(typeof v!=='string'&&typeof v!=='number')continue;
if(ty==='int'||ty==='dec'){v=Number(v);if(!isFinite(v)||v<0)continue;v=ty==='int'?Math.round(v):Math.round(v*1000)/1000}
else{v=String(v).trim();if(!v)continue;if(ty==='date'){if(D(v)==null)continue}else if(ty==='time'){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))continue}else if(Array.isArray(ty)){if(!ty.includes(v))continue}else v=v.slice(0,k==='rfl'?700:k==='nt'?200:60)}
r[k]=v}return r}
function status(r,o,bd,wd,c,T){const A=c.AlertWindow;
if(wd!=null)return['✅ اكتملت الدورة - تم الفطام','ok','done'];
if(bd!=null){if(kitsNow(r)===0)return[num(r.al)===0&&!kitsMoved(r)?'✅ اكتملت الدورة - مفيش مواليد أحياء':'✅ اكتملت الدورة - مفيش صغار باقيين تحتها','ok','done'];if(T>=o.wean)return['🔴 موعد الفطام اليوم أو فات','r','wean'];if(T>=o.wean-A)return['🟡 قرب موعد الفطام','y','wean-s'];/* v256: المضاد الحيوي يوم الولادة بس، والفيتامينات يوم الولادة أو اللي بعده، وبعدها تختفي */if(T===bd||T===bd+1){const na=T===bd&&!has(r.ab),nv=!has(r.vt);if(na||nv)return[na&&nv?'💉 تأكد من حقنة المضاد الحيوي والفيتامينات اليوم':na?'💉 باقي حقنة المضاد الحيوي':'💉 باقي حقنة الفيتامينات','b',na&&nv?'inj':na?'inj-ab':'inj-vt']}return['🟢 ترضع - في انتظار الفطام','g','nurse']}
if(r.r2===AB)return['⚠️ أجهضت بعد تأكيد الحمل - راجع الحالة','o','abort'];
if(r.r1===P){if(T>=o.exp)return['🔴 موعد الولادة اليوم أو فات - تابع الأم','r','birth'];
/* v260: «مش باين» — الجسة تختفي النهاردة وترجع مطلوبة بكرة */const nb=D(r.nb)===T;if(nb&&!r.r2&&T>=o.t2-A)return['⏳ الجسة التانية مش باينة — تتعاد بكرة','g','preg'];
if(!r.r2){if(T>=o.t2)return['🔴 موعد الجسة الثانية اليوم أو فات','r','p2'];if(T>=o.t2-A)return['🟡 قرب موعد الجسة الثانية','y','p2-s']}
const B=c.BirthAlertDays;if(B>0&&T>=o.exp-B){const n=o.exp-T;return['🟡 قربت الولادة — '+(n===1?'بكره':'بعد '+dys(n)),'y','birth-s']}
return['🟢 حامل - سليمة','g','preg']}
if(r.r1===E)return['⚪ فاضية - سجّل تلقيح جديد','n','empty'];
if(D(r.nb)===T&&T>=o.t1-A)return['⏳ الجسة الأولى مش باينة — تتعاد بكرة','n','wait'];
if(T>=o.t1)return['🔴 موعد الجسة الأولى اليوم أو فات - جسّها','r','p1'];
if(T>=o.t1-A)return['🟡 قرب موعد الجسة الأولى','y','p1-s'];
return['⏳ في انتظار موعد الجسة الأولى','n','wait']}
function calc(r,c,T){const d=D(r.d),o={};if(d==null)return o;const bd=D(r.bd),wd=D(r.wd),al=num(r.al),dd=num(r.dd),wc=num(r.wc);
o.t1=d+c.FirstTestDays;if(r.r1===P){o.t2=d+c.SecondTestDays;o.exp=d+c.GestationDays}
if(al!=null||dd!=null)o.tot=(al||0)+(dd||0);
if(bd!=null){o.ab=bd;o.vit=bd+1;o.wean=bd+c.WeaningAge}
{const rs=raised(r);if(rs!=null&&wc!=null){o.died=Math.max(0,rs-wc);o.wp=rs>0?wc/rs:null}}
o.st=status(r,o,bd,wd,c,T);return o}
function rate(a,c){if((a.nt||0)<Math.max(1,c.MinAttempts))return['⏳ بيانات غير كافية بعد','n'];const sr=a.sr,wp=a.wp;
if(sr<c.PoorRatePct||(wp!=null&&wp<c.PoorRatePct))return['⚠️ ضعيفة - تحتاج مراجعة','o'];
if(sr>=c.GoodRatePct&&(wp==null||wp>=c.GoodRatePct))return['✅ ممتازة','ok'];return['🟡 متوسطة','y']}
const empty=c=>({n:0,nt:0,s:0,b:0,sr:null,wp:null,avgAl:null,avgWc:null,last:null,rate:rate({nt:0},c)});
function stats(br,c){const M=Object.create(null),B=Object.create(null);
const add=(m,k,r,d,al,wc)=>{if(!k)return;const a=m[k]||(m[k]={n:0,nt:0,s:0,b:0,aS:0,aN:0,wS:0,wN:0,wA:0,last:null});a.n++;if(r.r1)a.nt++;if(r.r1===P)a.s++;if(D(r.bd)!=null)a.b++;if(al!=null){a.aS+=al;a.aN++}if(wc!=null){a.wS+=wc;a.wN++;a.wA+=raised(r)||0}if(d!=null&&(a.last==null||d>a.last))a.last=d};
for(const r of br){const d=D(r.d),al=num(r.al),wc=num(r.wc);add(M,r.m,r,d,al,wc);add(B,r.b,r,d,al,wc)}
for(const m of[M,B])for(const k in m){const a=m[k];a.sr=a.nt?a.s/a.nt:null;a.avgAl=a.aN?a.aS/a.aN:null;a.avgWc=a.wN?a.wS/a.wN:null;a.wp=a.wA>0?a.wS/a.wA:null;a.rate=rate(a,c)}
return{M,B}}
function vac(last,cycle,c,T){const l=D(last);if(l==null)return{next:null,st:['⚪ لم يُسجَّل تحصين بعد','n']};const nx=l+cycle;
if(T>=nx)return{next:nx,st:['🔴 متأخر - حصّن الآن','r']};if(T>=nx-c.AlertWindow)return{next:nx,st:['🟡 قرب موعده','y']};return{next:nx,st:['🟢 لسه بدري','g']}}
/* v122: بكتيري الأمهات مسموح بس يوم 4 و5 و6 بعد الولادة — مفيش تنبيه ولا موعد تاني خالص، وممنوع وهي عشار */
/* v170: رينج التحصين البكتيري بعد الولادة من الإعدادات (BacVaccineFrom / BacVaccineTo) */
const bacWin=c=>{const f=Math.max(1,Math.round(+(c&&c.BacVaccineFrom))||4);return[f,f]}; /* v185: يوم واحد بعد الولادة، ومن غير آخر ميعاد */
/* v224: نتيجة لكل قائمة سجلات ولكل يوم (كانت خانة واحدة بتتمسح كل شوية وتتحسب من الأول) */
const PC=new WeakMap();
function pregMap(br,T){let h=PC.get(br);if(!h||h.n!==br.length)PC.set(br,h={n:br.length,t:new Map()});let v=h.t.get(T);if(v)return v;if(h.t.size>=16)h.t.clear();v=pregMap0(br,T);h.t.set(T,v);return v}
/* v224: سجلات كل أم مفهرسة مرة واحدة بدل ما ندوّر في كل السجلات لكل أم */
const BM=new WeakMap();
function byMom(br,m){let h=BM.get(br);if(!h||h.n!==br.length){const M=new Map();for(const r of br){if(!r)continue;let l=M.get(r.m);if(!l)M.set(r.m,l=[]);l.push(r)}BM.set(br,h={n:br.length,M})}return h.M.get(m)||[]}
const COL=new Intl.Collator('ar',{numeric:true});
function pregMap0(br,T){const m=new Map();
const get=k=>{let g=m.get(k);if(!g)m.set(k,g={bd:null,open:[],preg:false,d:null,md:null,me:false,mu:null});return g};
for(const r of br){if(!r||!has(r.m))continue;const bd=D(r.bd),d=D(r.d);
if(bd==null&&d!=null&&d<=T){const g=get(r.m),e=r.r1===E||r.r2===AB; /* v180: الجسة التانية «أجهضت» = فاضية */if(!has(r.r1)&&!isDone(r)&&(g.mu==null||d>g.mu))g.mu=d;if(g.md==null||d>g.md){g.md=d;g.me=e}else if(d===g.md&&!e)g.me=false}
if(bd!=null){if(bd<=T){const g=get(r.m);if(g.bd==null||bd>g.bd)g.bd=bd}}
else if(d!=null&&d<=T&&r.r1===P&&!isDone(r))get(r.m).open.push(d)}
/* an old pregnancy left open before a newer recorded birth is stale data, not a pregnancy */
for(const g of m.values()){for(const d of g.open)if((g.bd==null||d>=g.bd)&&(g.d==null||d>g.d))g.d=d;g.preg=g.d!=null}
return m}
/* v194: قرار المربي للأم اللي طلعت فاضية/أجهضت أو ولدت وعليها تحصين: vx على آخر سجل ('v' حصّن الأول، 'm' لقّح وأجّل التحصين).
   أول ما تتسجل تلقيحة جديدة، السجل ده مبقاش الأخير والقرار بيخلص لوحده. */
const LR=new WeakMap();
function vxRec(a,br,T){let x=LR.get(br);if(!x||x.n!==br.length){const m=new Map();for(const r of br){if(!r||!has(r.m)||D(r.d)==null)continue;const t=ms(r),p=m.get(r.m);if(!p||t>=p.t)m.set(r.m,{t,r})}LR.set(br,x={n:br.length,m})}
const e=x.m.get(a.c);if(!e||D(e.r.d)>T)return null;const r=e.r,bd=D(r.bd);return r.r1===E||r.r2===AB||(bd!=null&&bd<=T)?r:null}
/* v195: الأم الجديدة/الفاضية اللي ملهاش أي تلقيح متسجل: القرار بيتحفظ على ملفها (vx + vxd)، وبيخلص لما تتحصن */
function vxOf(a,br,c,T){const r=vxRec(a,br,T);/* v201: اللي اتنفّذ فعلًا بيغلب الاختيار: لو اتحصنت بعد الحدث، الاختيار القديم خلص */
if(r){const vb=D(a.vb),f=r.r1===E||r.r2===AB,done=vb!=null&&(f?vb>D(r.d):vb>=D(r.bd));return{r,vx:done?'':r.vx||''}}
if(LR.get(br).m.has(a.c))return null;const bd=D(a.bd);if(bd!=null&&T<bd+c.FirstMatingAge)return null;
const on=D(a.vxd),vb=D(a.vb);return{r:null,vx:a.vx&&on!=null&&!(vb!=null&&vb>=on)?a.vx:''}}
const owed=x=>!!(x.empty||x.post||x.overdue||(x.first&&x.st[1]==='r'));
function bacVac(a,br,c,T){const x=bacVac0(a,br,c,T);if(owed(x)){const o=vxOf(a,br||[],c,T);if(o&&o.vx==='m')return{next:null,cyc:vac(a.vb,c.BacterialVaccineCycle,c,T).next??T,hold:true,deferred:true,st:['⏸ مؤجل — اخترت تلقّحها الأول','g']}}return x}
/* القرار متاح امتى: null = مفيش قرار مطلوب */
function vxState(a,br,c,T){const o=vxOf(a,br||[],c,T);if(!o||!owed(bacVac0(a,br,c,T)))return null;
/* v199: اللي ولدت: السؤال يظهر بعد الولادة بأيام التحصين (BacVaccineFrom) مش من يوم الولادة */
{const x=o.r,b=x&&x.r1!==E&&x.r2!==AB?D(x.bd):null;if(b!=null&&T<b+bacWin(c)[0])return null}const l=D(a.vb),due=l==null?null:vac(a.vb,c.BacterialVaccineCycle,c,T).next;
const r=o.r;return{r,vx:o.vx,born:!!r&&r.r1!==E&&r.r2!==AB,fresh:!r&&l==null,late:due!=null&&T>due?T-due:0}}
function bacVac0(a,br,c,T){const[BAC_FROM,BAC_TO]=bacWin(c);const base=vac(a.vb,c.BacterialVaccineCycle,c,T);
const g=pregMap(br||[],T).get(a.c),A=+c.AlertWindow||0;
/* v125: آخر تلقيح طلع فاضي ولسه متلقحتش تاني وعليها تحصين = حصّنها دلوقتي قبل التلقيح */
const emptyNow=()=>({next:T,empty:true,st:['🔴 فاضية — حصّنها قبل التلقيح','r']});
/* v123: اللي ما اتحصنتش قبل كده معادها هو يوم 4 بعد الولادة */
/* v127: اللي ما اتحصنتش قبل كده:
   - عشار → مؤجل لبعد الولادة، والموعد = يوم 4 لـ 6 بعد الولادة المتوقعة (ممنوع قبل كده)
   - مش عشار (فاضية أو أي حالة تانية برا شباك الولادة) → مطلوب تحصينها فورًا */
const firstNow=()=>g&&g.me&&(g.bd==null||g.md>=g.bd)?emptyNow():({next:T,first:true,st:['🔴 لم تتحصّن قبل كده — حصّنها بكتيري قبل ما تلقّحها','r']});
/* v130: اتلقحت ولسه ما اتجستش = ممكن تكون حامل → مؤجل لحد نتيجة الجسة */
if(g&&!g.preg&&g.mu!=null&&g.mu===g.md&&(g.bd==null||g.mu>=g.bd)&&T-g.mu<=c.MaxBirthDays){if(base.next!=null&&T<base.next-A)return{next:null,cyc:base.next,st:['🟢 لسه بدري','g']};
return{next:null,cyc:base.next,hold:true,untested:true,pf:g.mu,first:base.next==null,st:['⏸ مؤجل لنتيجة الجسة','g']}}
if(base.next==null){if(g&&g.preg){const p=g.d+c.GestationDays+BAC_FROM;return{...base,plan:p,pf:g.d,preg:true,hold:true,first:true,st:['⏸ مؤجل لبعد الولادة','g']}}
if(!g||g.bd==null)return firstNow();
base.next=g.bd+BAC_FROM}
const due=T>=base.next-A;
/* v125: أقصى تبكير عن معاد الدورة (من الإعدادات) */
/* v126: موازنة التبكير والتأخير — «خير الأمور الوسط».
   فيه دايمًا اختيارين: نحصّن في أقرب شباك (تبكير E يوم عن معاد الدورة) أو نستنى الشباك اللي بعده (تأخير L يوم).
   بنختار الأقرب للمعاد: التبكير يتقبل لو E <= L (يعني E <= نص المسافة بين الشباكين)، وبرضو E <= سقف الإعدادات.
   أما لو الشباك جه بعد المعاد أو في نفس يومه (E<=0) فهو الأقرب أكيد فبنحصّن (التأخير الإجباري أقل ما يمكن).
   span = المسافة بين الشباكين: ولادة→ولادة = مدة الحمل + أيام إعادة التلقيح. */
const cap=Math.max(0,Math.round(+(c.BacEarlyDays??DEF.BacEarlyDays))||0),
gest=+c.GestationDays||DEF.GestationDays,remate=Math.max(0,+c.RemateDays||0),span=gest+remate;
const fit=(win,sp)=>{const E=base.next-win;return E<=0||(E<=cap&&2*E<=(sp||span))};
const wait=(extra)=>({next:null,cyc:base.next,hold:due,st:due?['⏸ مؤجل لبعد الولادة','g']:['🟢 لسه بدري','g'],...extra});
if(g&&g.preg){const exp=g.d+c.GestationDays;return wait({preg:true,pf:g.d,...(D(a.vb)!=null&&D(a.vb)>=g.d?{wrong:true}:{}),...(fit(exp+BAC_FROM)?{plan:exp+BAC_FROM}:{})})}
const isEmpty=!!g&&g.me&&(g.bd==null||g.md>=g.bd);
/* معادها جه (أو قرب في حدود التبكير)، أو كان مستحق في آخر ولادة وما اتاخدش */
const missed=isEmpty&&(fit(T,gest+BAC_FROM)||(g.bd!=null&&D(a.vb)!=null&&D(a.vb)<g.bd&&fit(g.bd+BAC_FROM))||(g.bd!=null&&D(a.vb)==null));
if(isEmpty&&missed)return emptyNow();
/* v190: أم فاضية تحصينها فات ومفيش ولادة قريبة = البكتيري دلوقتي قبل التلقيح (مايتأجلش للولادة الجاية) */
if(base.next!=null&&T>=base.next&&(!g||g.bd==null||T>g.bd+BAC_FROM+cap))return{next:T,overdue:true,st:['🔴 تحصينها متأخر — حصّنها قبل التلقيح','r']};
if(!g||g.bd==null)return missed?emptyNow():wait();
if(D(a.vb)>=g.bd||!fit(g.bd+BAC_FROM))return missed?emptyNow():wait();
const start=g.bd+BAC_FROM;
if(T<start)return{next:start,post:true,st:T>=start-A?['🟡 قرب موعده (بعد الولادة)','y']:['🟢 لسه بدري','g']};
return{next:T,post:true,win:true,st:['🔴 حصّن الآن (بعد الولادة)','r']}}
/* v173: حالة التحصينين مع بعض — كل التطبيق بيقرا من هنا
   1) تاريخ فاضي: الذكر → فورًا. الأم العشار أو المتلقحة من غير جسة → مؤجل (بعد الولادة في الرينج)، غير كده → فورًا.
   2) أقل مدة بين البكتيري والفيروسي لنفس الحيوان = VacGap يوم. ولو الاتنين مستحقين مع بعض: الأم البكتيري الأول، والذكر الفيروسي الأول. */
function vacState(a,t,br,c,T){const isD=t==='does',A=+c.AlertWindow||0,G=Math.max(0,Math.round(+(c.VacGap??DEF.VacGap))||0),[from,to]=bacWin(c),lb=D(a.vb),lv=D(a.vv);
const now=()=>({next:T,first:true,st:['🔴 لم يتحصّن قبل كده — حصّن فورًا','r']});
const at=(next,why)=>({next,gap:true,st:T>=next-A?['🟡 قرب موعده ('+why+')','y']:['🟢 '+why,'g']});
let b=isD?bacVac(a,br,c,T):vac(a.vb,c.BacterialVaccineCycle,c,T),v=vac(a.vv,c.ViralVaccineCycle,c,T);
const g=isD?pregMap(br||[],T).get(a.c):null;
if(!isD&&lb==null)b=now();
if(lv==null)v=now(); /* v174: الفيروسي مسموح عادي مع الحمل والولادة، القيد الوحيد المدة بينه وبين البكتيري */
if(!G)return{b,v};
const due=x=>x.st[1]==='r'||x.st[1]==='y';
/* v180: الذكر — الأولوية للفيروسي. لو معاد الاتنين أقرب من G لبعض: الفيروسي الأول والبكتيري بعده بـ G يوم على الأقل */
if(!isD){if(lb!=null&&T<lb+G&&(due(v)||(v.next!=null&&v.next<lb+G)))v=at(Math.max(v.next??T,lb+G),'بعد البكتيري بـ'+G+' أيام');
const vn=Math.max(v.next??T,T),bn=Math.max(b.next??T,T,lv==null?T:lv+G);
if(Math.abs(vn-bn)<G)b=at(vn+G,'بعد الفيروسي بـ'+G+' أيام');
else if(lv!=null&&T<lv+G&&(due(b)||(b.next!=null&&b.next<lv+G)))b=at(bn,'بعد الفيروسي بـ'+G+' أيام');
return{b,v}}
/* v182: أم ما اتسجلهاش فيروسي قبل كده → فيروسي فورًا، والبكتيري بعده بـ G (إلا لو أخدت بكتيري من أقل من G يوم) */
/* v231: حامل وما اتحصنتش خالص، وبكتيري بعد الولادة أقرب من G → البكتيري الأول، والفيروسي بعده بـ G */
if(isD&&lv==null&&lb==null&&g&&g.preg){const s=Math.max(T,g.d+(+c.GestationDays||DEF.GestationDays))+from;if(s-T<G){v=at(s+G,'بعد الولادة والبكتيري');return{b,v}}}
/* v188: أم ما اتسجلهاش ولا تحصين → البكتيري الأول. متسجل لها بكتيري بس → الفيروسي (بعد G من البكتيري)، إلا لو البكتيري متأجل ومستحق (فاضية/بعد الولادة) فهو الأول */
if(lv==null&&!(isD&&(b.empty||b.overdue||b.post||(lb==null&&b.st[1]==='r')))){if(lb!=null&&T<lb+G)v=at(lb+G,'بعد البكتيري بـ'+G+' أيام');
else if(due(b)||(b.next!=null&&b.next<T+G))b=at(Math.max(b.next??T,T+G),'بعد الفيروسي بـ'+G+' أيام');
return{b,v}}
if(lv!=null&&T<lv+G&&(due(b)||(b.next!=null&&b.next<lv+G)))b=at(Math.max(b.next??T,lv+G),'بعد الفيروسي بـ'+G+' أيام');
if(lb!=null&&T<lb+G&&(due(v)||(v.next!=null&&v.next<lb+G)))v=at(Math.max(v.next??T,lb+G),'بعد البكتيري بـ'+G+' أيام');
/* v175: البكتيري أولوية. الفيروسي يتبكّر (قبل رينج البكتيري بـG) أو يتأخر (بعده بـG) — الأقل فرق، ولو متساويين يتأخر (توفير لقاح) */
if(b.st[1]==='r'&&due(v)&&(v.next==null||v.next<T+G))v=at(T+G,'بعد البكتيري بـ'+G+' أيام');
else if(!v.hold){const dv=Math.max(T,lv==null?T:lv+Math.max(1,Math.round(+c.ViralVaccineCycle)||180),lb==null?T:lb+G);
let s=null;
if(!isD){if(b.next!=null&&b.next>T)s=b.next}
else if(b.post&&b.next>T)s=b.next;
else if(g&&g.preg)s=g.d+(+c.GestationDays||DEF.GestationDays)+from;
else if(g&&g.bd!=null&&T<g.bd+from)s=g.bd+from;
if(s!=null&&s>=T&&dv>s-G&&dv<s+G){
/* الأم: نتأكد إن البكتيري فعلًا هيتاخد في الرينج ده */
let need=!isD||b.post;
if(!need){const mine=byMom(br||[],a.c).map(r=>g.preg&&r.r1===P&&D(r.bd)==null&&D(r.d)===g.d?{...r,bd:F(s-from)}:r);need=bacVac(a,mine,c,s).st[1]==='r'}
if(need){const early=s-G,late=s+G;
if(early>=T&&(lb==null||early>=lb+G)&&dv-early<late-dv)v={next:early,gap:true,early:true,st:T>=early?['🔴 حصّن دلوقتي (تبكير قبل رينج البكتيري)','r']:T>=early-A?['🟡 قرب موعده (تبكير للبكتيري)','y']:['🟢 لسه بدري','g']};
else v=at(late,'بعد البكتيري بـ'+G+' أيام')}}}
return{b,v}}
/* v185: الأم اللي تحصينها البكتيري متأجل بسبب الحمل/التلقيح (مستني بعد الولادة، أو طلعت فاضية/أجهضت) بتتحصّن الأول، والتلقيح بعد التحصين بـ BacToMateDays يوم.
   باقي الأمهات على المنطق العادي. base = اليوم العادي للتلقيح، bd = ولادة الدورة، failed = يوم التلقيح اللي طلع فاضي/أجهض. */
const mateDays=c=>Math.max(0,Math.round(+(c.BacToMateDays??DEF.BacToMateDays))||0);
const dry=(r,T)=>{const bd=D(r&&r.bd);return bd!=null&&!r.wd&&kitsNow(r)===0&&T-bd>1};
/* v234: الأم اللي صغارها كلهم راحوا */
const lost=r=>!!(r&&D(r.bd)!=null&&!r.wd&&num(r.al)!=null&&num(r.al)-kv(r.kd)-kv(r.ko)<=0),fewKits=(r,c)=>kitsNow(r)<=(c.KitMate==null?5:+c.KitMate);
/* v235: أم فقدت صغارها واتلقحت «فورًا» → ماتستقبلش أكتر من KitMate */
function kitCap(S,c,r){const max=Math.max(1,Math.round(+c.KitMax)||8),bd=D(r&&r.bd);if(bd==null||!lost(r))return max;
const m=(S.br||[]).filter(x=>x&&x.id!==r.id&&x.m===r.m&&D(x.d)!=null&&D(x.d)>=bd&&x.r1!==E&&x.r2!==AB).sort((a,b)=>D(a.d)-D(b.d))[0];if(!m)return max;const md=D(m.d);if(md>=bd+c.RemateDays)return max;
const a=(S.does||[]).find(x=>x&&x.c===r.m),vb=D(a&&a.vb);if(vb!=null&&vb>=bd&&vb<=md)return max;return Math.min(max,c.KitMate==null?5:+c.KitMate)}
let capHook=null;const setCap=f=>{capHook=f};
/* v267: rf = أول مرة رفضت (مش آخر محاولة) */
const refuseFrom=(S,a,d)=>refused(S,a)&&a.rf<d?a.rf:d;
/* v268: سجل المحاولات "تاريخ:ذكر,..." ومعلومات الرفض */
const rfList=a=>String(a&&a.rfl||'').split(',').filter(Boolean).map(x=>{const[d,b]=x.split(':');return{d,b:b||''}});
const rfAdd=(a,d,b)=>{const o=rfList(a).find(e=>e.d===d);return[...rfList(a).filter(e=>e.d!==d),{d,b:b||(o?o.b:'')}].sort((x,y)=>x.d<y.d?-1:1).slice(-30).map(e=>e.b?e.d+':'+e.b:e.d).join(',')};
const rfInfo=(a,br)=>{const L=rfList(a),M=(br||[]).filter(x=>x&&x.m===a.c&&D(x.d)!=null).sort((x,y)=>D(x.d)-D(y.d));
 const eps=M.map((m,i)=>({m,t:L.filter(e=>D(e.d)<=D(m.d)&&(!i||D(e.d)>D(M[i-1].d)))})),z=M[M.length-1];
 return{cur:L.filter(e=>!z||D(e.d)>D(z.d)),of:eps.slice(-4).length,x:eps.slice(-4).filter(e=>e.t.length).length,last:eps.filter(e=>e.t.length).pop()}};
const rfBucks=t=>[...new Set(t.map(e=>e.b).filter(Boolean))].join('، ');
/* v269: سجل تلقيحات الأم: يوم بعد الولادة، تحتها، الرفض، النتيجة */
const mateLog=(a,br)=>{const M=(br||[]).filter(x=>x&&x.m===a.c&&D(x.d)!=null).sort((x,y)=>D(x.d)-D(y.d)),L=rfList(a);
 return M.map((m,i)=>{const d=D(m.d),p=M.filter(x=>x!==m&&D(x.bd)!=null&&D(x.bd)<=d).pop(),w=p&&D(p.wd)!=null&&D(p.wd)<=d;
  return{m,d,dpb:p?d-D(p.bd):null,under:!p||w?0:Math.max(0,(+p.al||0)-(+p.kd||0)+(+p.ki||0)-(+p.ko||0)),rf:L.filter(e=>D(e.d)<=d&&(!i||D(e.d)>D(M[i-1].d))).length,
  res:m.bd?'born':m.r1===E||(m.r2&&m.r2!=='لسه عشار')?'no':m.r1===P?'preg':''}})};
const bestMate=log=>{const g={};for(const x of log){if(x.res!=='born'&&x.res!=='no')continue;const o=g[x.m.b]||(g[x.m.b]={b:x.m.b,t:0,n:0,al:0});o.t++;if(x.res==='born'){o.n++;o.al+=+x.m.al||0}}
 const ok=log.filter(x=>x.res==='born'),days=ok.map(x=>x.dpb).filter(x=>x!=null);
 return{bucks:Object.values(g).filter(o=>o.n).sort((x,y)=>y.n/y.t-x.n/x.t||y.al/y.n-x.al/x.n),n:log.filter(x=>x.res==='born'||x.res==='no').length,
  lo:days.length?Math.min(...days):null,hi:days.length?Math.max(...days):null,under:ok.length?Math.max(...ok.map(x=>x.under)):null}};
const refused=(S,a)=>{const d=D(a&&a.rf);return d!=null&&!(S.br||[]).some(x=>x&&x.m===a.c&&D(x.d)>=d)};
function mateGate(a,br,c,T,base,bd,failed,fresh){const Y=mateDays(c),raw=bacVac(a,br,c,T);
if(bd!=null&&failed==null){const r=(br||[]).find(x=>x&&x.m===a.c&&D(x.bd)===bd);if(lost(r)){if(!fewKits(r,c))base=bd+c.RemateDays;else{const l=D(a.vb);
if(l!=null&&l>=bd)return{need:false,from:l+Y,vacd:true};
if(raw.post||raw.st[1]==='r')return{need:true,from:Math.max(T,raw.next??T)+Y,vacd:false};
return{need:false,from:bd,vacd:false}}}}
/* v190: ما اتلقحتش قبل كده: لو البكتيري مطلوب ياخده الأول، والتلقيح بعده بـ Y */
if(fresh){const l=D(a.vb);if(raw.st[1]==='r'){const o=vxOf(a,br||[],c,T);if(o&&o.vx!=='v')return{need:false,from:base,vacd:false,choose:true};return{need:true,from:T+Y,vacd:false}}
return l!=null&&l<=T&&l+Y>base?{need:false,from:l+Y,vacd:true}:{need:false,from:base,vacd:false,defer:!!raw.deferred}}
/* v193: بعد الولادة التلقيح على النظام الأصلي. بس لو البكتيري اتسجل بعد ما ميعاد التلقيح جه (ولسه ما اتلقحتش) ياخد فترة راحة Y يوم */
/* v194: فاضية/أجهضت ولسه ما اخترتش = التحصين والتلقيح الاتنين ظاهرين، وأول حاجة تتسجل هي القرار */
if(raw.empty&&failed!=null){const r=vxRec(a,br||[],T);if(r&&r.vx!=='v')return{need:false,from:base,vacd:false,choose:true}}
if(raw.empty||(raw.overdue&&bd==null)||(raw.first&&raw.st[1]==='r'&&bd==null)){const{b}=vacState(a,'does',br,c,T),at=Math.max(T,b.next??T);return{need:true,from:at+Y,vacd:false}}
const l=D(a.vb);
if(l!=null&&l<=T&&((bd!=null&&l>=base&&l+Y>base)||(failed!=null&&l>failed)))return{need:false,from:l+Y,vacd:true};
return{need:false,from:base,vacd:false,defer:!!raw.deferred}}
/* سطر «التلقيح امتى» اللي في كروت الأمهات */
function mateLine(g,T,ready){return g.defer&&T>=g.from?ready+' — التحصين البكتيري متأجل لبعد الولادة':g.need?'محتاجة تحصين بكتيري قبل التلقيح':T>=g.from?(g.vacd?'لقّحها بعد الراحة من التحصين البكتيري':ready):'جاهزة للتلقيح بعد '+dys(g.from-T)+(g.vacd?' (راحة بعد التحصين البكتيري)':'')}
/* ---------- v135: احتياج اللقاح خلال فترة — بنفس قواعد التطبيق يوم بيوم ---------- */
/* Viral (all) and buck bacterial = the plain cycle, like vac(). Doe bacterial = bacVac() itself run for every day of the period; each red day is
   counted as a vaccination recorded that day. What has not happened yet is played forward on a copy of the doe's own records:
   pregnant → birth on the expected date; mated and not palpated → bacterial: played as pregnant only (v179: an empty result counts once it is recorded);
   viral: BOTH results from the palpation date — needed under both is certain, under only one is why:'maybe' (if = which result). */
function vacPlan(S,c,T,H){const end=T+H,out=[],bcy=Math.max(1,Math.round(+c.BacterialVaccineCycle)||90),gest=+c.GestationDays||DEF.GestationDays;
const add=(a,t,k,d,why,extra)=>out.push({a,t,k,d,why,...extra});
const mine=new Map();for(const r of S.br||[]){if(!r||!has(r.m))continue;let l=mine.get(r.m);if(!l)mine.set(r.m,l=[]);l.push(r)}
/* phases = [[from day, records]] in order. البكتيري والفيروسي بيتلعبوا مع بعض يوم بيوم */
const play=(a,t,phases)=>{const days={b:[],v:[]};let vb=a.vb,vv=a.vv,i=0;for(let d=T;d<=end;d++){while(i+1<phases.length&&phases[i+1][0]<=d)i++;
const s=vacState({...a,vb,vv},t,phases[i][1],c,d);if(s.b.st[1]==='r'){days.b.push(d);vb=F(d)}if(s.v.st[1]==='r'){days.v.push(d);vv=F(d)}}return days};
const put=(a,t,k,days)=>{const last=D(k==='b'?a.vb:a.vv);days.forEach((d,i)=>add(a,t,k,d,!i&&last==null&&(k==='v'||t==='bucks')?'unrec':d===T?'now':'due'))};
const swap=(br,old,now)=>br.map(r=>r===old?now:r);
let waiting=0;
for(const a of S.bucks||[]){if(!a||!act(a))continue;const p=play(a,'bucks',[[T,[]]]);put(a,'bucks','b',p.b);put(a,'bucks','v',p.v)}
for(const a of S.does||[]){if(!a||!act(a))continue;
const br=(mine.get(a.c)||[]).slice(),g=pregMap(br,T).get(a.c);let n=0;
const openAt=(day,f)=>br.find(r=>D(r.bd)==null&&D(r.d)===day&&f(r));
const born=(recs,rec,from)=>{const bd=Math.max(from,D(rec.d)+gest);return[bd,swap(recs,rec,{...rec,bd:F(bd)})]};
const preg=g&&g.preg?openAt(g.d,r=>r.r1===P&&!isDone(r)):null;
const wait=!preg&&g&&!g.preg&&g.mu!=null&&g.mu===g.md&&(g.bd==null||g.mu>=g.bd)&&T-g.mu<=c.MaxBirthDays?openAt(g.mu,r=>!has(r.r1)&&!isDone(r)):null;
if(wait){const tt=Math.max(T,g.mu+(+c.FirstTestDays||0)),yes={...wait,r1:P},brY=swap(br,wait,yes),brE=swap(br,wait,{...wait,r1:E});
const Y=play(a,'does',[[T,br],[tt,brY],born(brY,yes,tt)]),N=play(a,'does',[[T,br],[tt,brE]]);
/* v179: البكتيري مايفترضش إنها هتطلع فاضية — جرعتها تدخل الحساب لما «فاضي» يتسجل فعلًا */
put(a,'does','b',Y.b);n=Y.b.length;
{const long=Y.v.length>N.v.length?Y.v:N.v,short=long===Y.v?N.v:Y.v;
const G=Math.max(0,Math.round(+(c.VacGap??DEF.VacGap))||0),near=x=>Y.b.some(y=>Math.abs(y-x)<G);/* v212: الفيروسي مايتحطش أقرب من G للبكتيري المتوقع */long.forEach((d,i)=>{if(i<short.length){const m=Math.min(d,short[i]);add(a,'does','v',near(m)?Y.v[i]:m,'due',{both:true})}else if(long===Y.v||!near(d))add(a,'does','v',d,'maybe',{if:long===Y.v?'preg':'empty'})})}}
else{const p=play(a,'does',preg?[[T,br],born(br,preg,T)]:[[T,br]]);put(a,'does','b',p.b);put(a,'does','v',p.v);n=p.b.length}
const l=D(a.vb);if(!n&&l!=null&&l+bcy<=end)waiting++}
out.sort((x,y)=>x.d-y.d||COL.compare(String(x.a.c),String(y.a.c)));
return{list:out,waiting}}
/* v145: مخزون اللقاح = اللي اتضاف ناقص جرعات التحصينات المسجلة */
function stock(c){let u={};try{u=JSON.parse(c.StkUse||'{}')}catch(e){}let b=+c.StkB||0,v=+c.StkV||0;for(const k in u){if(k.split('|')[1]==='vb')b-=u[k];else v-=u[k]}return{b:Math.max(0,Math.round(b*100)/100),v:Math.max(0,Math.round(v*100)/100)}}
/* v159: كارت «شراء اللقاح» = المخزون (من غير مهمة الشراء اللي لسه ما اتأكدتش) مش مغطي جرعات VacCover يوم الجاية (شامل المستحق والمتأخر). بيتحسب من جديد كل يوم. */
function vacBuy(S,c,T){const N=Math.min(90,Math.max(0,Math.round(+c.VacCover)||0));if(!N)return null;
const R=x=>Math.round(x*100)/100,have=+c.StkOn>0?stock(c):{b:0,v:0},list=vacPlan(S,c,T,N).list,out={N,first:null,b:null,v:null};
for(const k of['b','v']){const L=list.filter(x=>x.k===k),need=R(L.length*(+(k==='b'?c.BacDose:c.VirDose)||0)),buy=R(need-have[k]);
if(buy<=0)continue;out[k]={n:L.length,need,have:have[k],buy};for(const x of L){const d=Math.max(T,x.d);if(out.first==null||d<out.first)out.first=d}}
return out.first==null?null:out}
/* ---------- v130: نفوق الصغار ونقلهم من أم لأم ---------- */
const kitOpen=r=>!!r&&D(r.bd)!=null&&(r.wd==null||r.wd==='')&&(r.wc==null||r.wc==='');
const cn0=k=>{k=String(k==null?'':k).replace(/\s+/g,' ').trim();return k.replace(/^\D+/,'')||k};
/* every litter that is still under a doe (not weaned yet). A dead/excluded doe stays as a SOURCE (her kits get moved), never a destination */
function kitLitters(S,c,T){const off=offDoes(S),out=[];for(const r of S.br||[]){if(!kitOpen(r))continue;const bd=D(r.bd),n=kitsNow(r);if(n==null||bd>T)continue;const age=T-bd;
if(age>c.WeaningAge+30||(n===0&&age>c.WeaningAge))continue;out.push({rid:r.id,m:r.m,n,age,dry:n===0&&age>1,off:off.has(r.m),kk:+r.kk||0})}
return out.sort((a,b)=>COL.compare(cn0(a.m),cn0(b.m))||a.age-b.age)}
/* v225: أقصى عدد تحت الأم — الزيادة «عاجل» */
const kmax=c=>Math.max(1,Math.round(+(c&&c.KitMax))||8),kitOver=(S,c,T)=>kitLitters(S,c,T).filter(l=>l.n>Math.max(kmax(c),l.kk));
const overNote=(S,c,T,body)=>[...kitOver(S,c,T).map(l=>'🔴 انقل '+(l.n-kmax(c))+' من تحت الأم '+cn0(l.m)),body].filter(Boolean).join('\n');
/* get(id) -> breeding record. Returns '' when the movement is allowed */
function kitCheck(ev,get,T,off){const n=Number(ev.n),d=D(ev.d);if(ev.ty!=='نفوق'&&ev.ty!=='نقل')return 'نوع الحركة غير معروف';
if(d==null||d>T)return 'التاريخ غير صالح';if(!Number.isInteger(n)||n<1)return 'اكتب العدد (1 على الأقل)';
const dryT=ev.ty==='نقل'&&get(ev.tr);if(dryT&&capHook&&lost(dryT)){const cap=capHook(dryT,get);if(cap.n<cap.max&&(kitsNow(dryT)||0)+n>cap.n)return 'الأم '+cn0(dryT.m)+' اتلقحت على طول — ماتستقبلش أكتر من '+cap.n+' صغار';}
if(dryT&&dry(dryT,d))return 'الأم '+cn0(dryT.m)+' لبنها نشف (فاضية من بعد تاني يوم ولادة) — ماينفعش تتنقل لها صغار';
const chk=(r,m,w)=>{if(!r||r.m!==m)return 'اختار '+w;const who='الأم '+cn0(r.m);if(D(r.bd)==null)return who+' مالهاش ولادة متسجلة';if(!kitOpen(r))return who+' صغارها اتفطموا';if(d<D(r.bd))return 'التاريخ قبل ولادة '+who;return ''};
const s=get(ev.r);let e=chk(s,ev.m,ev.ty==='نقل'?'الأم المنقول منها':'الأم');if(e)return e;
if(n>kitsNow(s))return 'تحت الأم '+cn0(s.m)+' دلوقتي '+kitsNow(s)+' بس';
if(ev.ty==='نقل'){const t=get(ev.tr);e=chk(t,ev.tm,'الأم المنقول إليها');if(e)return e;if(ev.tr===ev.r||ev.tm===ev.m)return 'اختار أمين مختلفين';
if(off&&off.has(t.m))return 'الأم '+cn0(t.m)+' مستبعدة أو نافقة';if((kitsNow(t)||0)+n>30)return 'العدد تحت الأم '+cn0(t.m)+' هيبقى كبير جدًا — راجع الرقم'}
return ''}
const kset=(r,k,v)=>{const o={...r};if(v>0)o[k]=v;else delete o[k];return o};
/* sign=1 apply, sign=-1 revert. Returns {err} or {recs:[changed breeding records]} */
function kitEffect(ev,get,sign){const n=Number(ev.n)*sign,out=[],s=get(ev.r);
if(sign<0){if(!s)return{err:'سجل الأم اتمسح'};if(!kitOpen(s))return{err:'الصغار اتفطموا — مينفعش تلغي الحركة'};
if(ev.ty==='نقل'){const t=get(ev.tr);if(!t)return{err:'سجل الأم المستقبلة اتمسح'};if(!kitOpen(t))return{err:'صغار الأم المستقبلة اتفطموا — مينفعش تلغي الحركة'};if(kitsNow(t)<Number(ev.n))return{err:'العدد تحت الأم المستقبلة بقى أقل من المنقول — ألغي الحركات الأحدث الأول'}}}
if(ev.ty==='نفوق')out.push(kset(s,'kd',kv(s.kd)+n));else{const t=get(ev.tr);out.push(kset(s,'ko',kv(s.ko)+n),kset(t,'ki',kv(t.ki)+n))}
return{recs:out}}
/* the two standing daily questions (same objects every time, so merged lists never double them) */
/* v203: أمهات تمّت InduceDay يوم من التلقيح ولسه ما ولدتش ولا اتحقنت طلق (لحد أسبوع بعدها) */
function oxList(S,c,T){const off=offDoes(S),N=+c.InduceDay||0;if(!N)return[];const last=new Map();for(const r of S.br||[]){const d=r&&D(r.d);if(d!=null&&d<=T&&!(last.get(r.m)>=d))last.set(r.m,d)}return(S.br||[]).filter(r=>{if(!r||!has(r.m)||has(r.bd)||has(r.ox)||r.r1===E||r.r2===AB||isDone(r)||off.has(r.m))return false;const d=D(r.d);return d!=null&&d===last.get(r.m)&&T-d>=N&&T-d<=N+7})}
const maxBd=(r,c)=>has(r.ox)?Math.max(c.MaxBirthDays,(+c.InduceDay||0)+3):c.MaxBirthDays;
const KDQ=[{k:'death'}];
function kin(r,M,B){const d=M[r.m],b=B[r.b];if(!d||!b)return'';const X=d.gf||'',Y=d.gm||'',Z=b.gf||'',A=b.gm||'';
if((X&&X===r.b)||(A&&A===r.m)||(X&&X===Z)||(Y&&Y===A))return'w';return X||Y||Z||A?'ok':'n'}
/* a dead or excluded doe must never raise alerts, even if one of her cycles was left open */
function offDoes(S){const o=new Set();for(const a of S.does||[])if(a&&!act(a))o.add(a.c);return o}
function idx(list,k){const m=Object.create(null);for(const x of list)if(x[k]!=null&&!(x[k] in m))m[x[k]]=x;return m}
function alerts(S,c,T){const Md=idx(S.does,'c'),Bd=idx(S.bucks,'c'),{M}=stats(S.br,c);const urgent=[],soon=[],kins=[],off=offDoes(S);
for(const r of S.br){if(isDone(r)||off.has(r.m))continue;const o=calc(r,c,T);if(!o.st)continue;const k=o.st[1];
if(k==='r'||k==='b')urgent.push({r,o});else if(k==='y')soon.push({r,o});}
const byD=(a,b)=>a.r.d<b.r.d?-1:a.r.d>b.r.d?1:0;
urgent.sort((a,b)=>(a.o.st[1]==='r'?0:1)-(b.o.st[1]==='r'?0:1)||byD(a,b));soon.sort(byD);kins.sort(byD);
const PR={r:0,y:1,n:2,g:3},vacs=[];
for(const [t,list] of[['does',S.does],['bucks',S.bucks]])for(const a of list){if(!act(a))continue;const{b,v}=vacState(a,t,S.br,c,T),p=Math.min(PR[b.st[1]],PR[v.st[1]]);if(p<=1)vacs.push({a,t,b,v,p})}
vacs.sort((x,y)=>x.p-y.p||(x.a.c<y.a.c?-1:1));
/* v224: «جاهزة للتلقيح» (الأولى) و«من جديد» الاتنين من doeAvail، فمفيش أم جاهزة ممكن تقع من شاشة اليوم (كانت بتقع اللي من غير تاريخ ميلاد) */
const av=doeAvail(S,c,T).ok,ready=av.filter(x=>x.kind==='first').map(x=>({a:x.a,from:x.since}));
ready.sort((x,y)=>x.from-y.from);
const again=av.filter(x=>x.kind!=='first');
/* per-record lists above feed the phone notification; the lists below are ONE entry per doe (nursing litter + new pregnancy merged) and feed the screens */
const cl=[...cases(S,c,T).values()],byFirst=(x,y)=>x.d0-y.d0||(String(x.m)<String(y.m)?-1:1);
const cu=cl.filter(x=>x.sev==='u').sort((x,y)=>y.red-x.red||byFirst(x,y)),cs=cl.filter(x=>x.sev==='s').sort(byFirst);
const early=[];for(const x of cl)for(const f of x.flags)early.push({...f,m:x.m});
/* v108: farm task «رش الديزانون المطهر» every SprayDays days (SprayLast = day number of the last spray, 0 = never). Same colours/window as the vaccines: red when due or late, yellow inside AlertWindow, nothing before. */
const sd=Math.round(+c.SprayDays)||0,sl=Math.round(+c.SprayLast)||0;let spray=null;
if(sd>0){const never=sl<=0,nx=never?T:sl+sd,k=never||T>=nx?'r':T>=nx-(+c.AlertWindow||0)?'y':'g';
spray={k,never,last:never?null:sl,next:nx,days:sd,txt:never?'مطلوب تسجيل أول رش':k==='r'?(nx===T?'موعده النهاردة':'متأخر '+dys(T-nx)):k==='y'?'بعد '+dys(nx-T):''}}
/* v241: أم مش راضية — تفضل مطلوبة للتلقيح بصيغة مختلفة لحد ما تتسجل تلقيحة */
for(const x of ready.concat(again))if(refused(S,x.a)){x.rf=true;x.why='🚫 مش راضية قبل كده'}
return{urgent,soon,vacs,kins,ready,again,late:vacs.filter(x=>x.p===0).length,cases:cl,cu,cs,early,spray,ox:oxList(S,c,T),vbuy:vacBuy(S,c,T)}}
function custAgg(sales){const m=Object.create(null);for(const s of sales){if(!s.cu)continue;const a=m[s.cu]||(m[s.cu]={n:0,rab:0,kg:0,paid:0,last:''});a.n++;a.rab+=num(s.n)||0;a.kg+=num(s.w)||0;a.paid+=saleTotal(s);if(s.d>a.last)a.last=s.d}return m}
function dash(S,c,T){const ts=todayS(),Y=ts.slice(0,4),mo=+ts.slice(5,7);let rev=0,exp=0,kg=0,ry=0,ey=0,wS=0,wA=0;const yr=Object.create(null);const yy=k=>yr[k]||(yr[k]={rev:0,exp:0,kg:0});
for(const s of S.sales){const t=saleTotal(s),w=num(s.w)||0,k=(s.d||'').slice(0,4);rev+=t;kg+=w;const o=yy(k);o.rev+=t;o.kg+=w;if(k===Y)ry+=t}
for(const e of S.exp){const a=num(e.a)||0,k=(e.d||'').slice(0,4);exp+=a;yy(k).exp+=a;if(k===Y)ey+=a}
for(const r of S.br){const wc=num(r.wc);if(wc!=null){wS+=wc;wA+=raised(r)||0}}
const{M,B}=stats(S.br,c);const bad=(L,X)=>L.filter(a=>act(a)&&X[a.c]&&X[a.c].rate[1]==='o').length;
return{rev,exp,net:rev-exp,ry,ey,ny:ry-ey,avgM:(ry-ey)/mo,cpk:kg>0?exp/kg:null,wp:wA>0?wS/wA:null,weaned:wS,kg,matings:S.br.length,activeDoes:S.does.filter(act).length,activeBucks:S.bucks.filter(act).length,badDoes:bad(S.does,M),badBucks:bad(S.bucks,B),years:Object.keys(yr).filter(k=>k).sort().reverse().map(k=>({y:k,...yr[k],net:yr[k].rev-yr[k].exp}))}}
function pack(rows){const o=[];for(let i=0;i<rows.length;i+=CH)o.push(rows.slice(i,i+CH));return o.length?o:[[]]}
function importCheck(o){if(!o||typeof o!=='object'||o.v!==1||!o.t||typeof o.t!=='object')throw new Error('الملف ليس نسخة احتياطية صالحة');
const t={};let total=0,dropped=0;
for(const k in SCHEMA){const src=o.t[k];t[k]=[];if(src==null)continue;if(!Array.isArray(src))throw new Error('بيانات «'+k+'» تالفة');
const ids=new Set(),codes=new Set(),keyed=k==='does'||k==='bucks'||k==='cust';
for(const x of src){if(!x||typeof x!=='object'){dropped++;continue}const r=clean(k,x);if(SCHEMA[k].some(f=>f[3]&&r[f[0]]==null)){dropped++;continue}
if(keyed){if(codes.has(r.c)){dropped++;continue}codes.add(r.c)}if(ids.has(r.id))r.id=uid();ids.add(r.id);t[k].push(r)}
total+=t[k].length}
const cfg={...DEF};if(o.cfg&&typeof o.cfg==='object')for(const k in DEF){const v=Number(o.cfg[k]);if(isFinite(v)&&v>=0&&v<=cfgMax(k))cfg[k]=v}
/* v148: stock settings are not in DEF — keep them through backup/restore */
if(o.cfg){for(const k of['StkOn','StkAt','StkB','StkV']){const v=Number(o.cfg[k]);if(isFinite(v)&&v>=0)cfg[k]=v}if(typeof o.cfg.StkUse==='string')cfg.StkUse=o.cfg.StkUse;if(typeof o.cfg.FcLog==='string')cfg.FcLog=o.cfg.FcLog}
return{cfg,t,total,dropped,at:typeof o.at==='string'?o.at.slice(0,10):''}}

const DACT={p1:['🔴','عليها الجسة الأولى'],p2:['🔴','عليها الجسة التانية'],birth:['🔴','موعد ولادتها'],'wean-b':['🔴','افطم صغارها — ولادتها الجاية قربت'],wean:['🔴','موعد فطام صغارها'],inj:['💉','حقنة المضاد الحيوي والفيتامينات النهاردة'],'inj-ab':['💉','باقي حقنة المضاد الحيوي'],'inj-vt':['💉','باقي حقنة الفيتامينات'],'p1-s':['🟡','الجسة الأولى قربت'],'p2-s':['🟡','الجسة التانية قربت'],'birth-s':['🟡','قربت ولادتها'],'wean-s':['🟡','الفطام قرب']};
const DORD=['p1','p2','birth','wean-b','wean','inj','inj-ab','inj-vt','p1-s','p2-s','birth-s','wean-s'];
function dueNote(A){
const by=Object.create(null),kins=[],seenK=new Set(),nset=new Set();
const put=(bucket,ord,key,ico,text,pre,plur,who,ck)=>{nset.add(ck);const k=bucket+'|'+key;const g=by[k]||(by[k]={bucket,ord,ico,text,pre,plur,who:[]});if(!g.who.includes(who))g.who.push(who)};
const ew=new Set((A.early||[]).filter(e=>e&&has(e.m)).map(e=>String(e.m)));
for(const x of[...(A.urgent||[]),...(A.soon||[])]){const m=x&&x.r&&x.r.m;if(!has(m)||!x.o||!x.o.st)continue;const st=x.o.st,a=st[2];if(ew.has(String(m))&&(a==='wean'||a==='wean-s'))continue;const t=DACT[a]||[st[1]==='y'?'🟡':'🔴',String(st[0]).replace(/^\S+\s+/,'')];put('0',DACT[a]?DORD.indexOf(a):99,a||t[1],t[0],t[1],'الأم كود','الأمهات',String(m),'a|'+m+'|'+(a||t[1]))}
for(const e of(A.early||[])){if(e&&has(e.m))put('0',DORD.indexOf('wean-b'),'wean-b',DACT['wean-b'][0],DACT['wean-b'][1],'الأم كود','الأمهات',String(e.m),'a|'+e.m+'|wean-b')}
for(const v of(A.vacs||[])){const a=v&&v.a;if(!a||!has(a.c))continue;const doe=v.t==='does',late=[],soon=[];
for(const [nm,x] of[['البكتيري',v.b],['الفيروسي',v.v]]){const k=x&&x.st&&x.st[1];if(k==='r'&&x.empty)put('1',1,'dpe','💉','طلعت فاضية — حصّنها بكتيري قبل التلقيح','الأم كود','الأمهات',String(a.c),'v|d|'+a.c);else if(k==='r'&&x.first&&doe&&x===v.b)put('1',1,'dpf','💉','لسه ما اتحصنتش — حصّنها بكتيري قبل ما تلقّحها','الأم كود','الأمهات',String(a.c),'v|d|'+a.c);else if(k==='r'&&x.win)put('1',1,'dpw','💉','ميعاد تحصينها البكتيري بعد الولادة','الأم كود','الأمهات',String(a.c),'v|d|'+a.c);else if(k==='r')late.push(nm);else if(k==='y')soon.push(nm)}
const poss=doe?'تحصينها':'تحصينه',pre=doe?'الأم كود':'الذكر كود',plur=doe?'الأمهات':'الذكور';
if(late.length)put('1',0,(doe?'d':'k')+'l'+late.join(),'💉',poss+' '+late.join(' و')+' متأخر',pre,plur,String(a.c),'v|'+(doe?'d':'k')+'|'+a.c);
if(soon.length)put('2',0,(doe?'d':'k')+'s'+soon.join(),'💉',poss+' '+soon.join(' و')+' قرب',pre,plur,String(a.c),'v|'+(doe?'d':'k')+'|'+a.c)}
{const vb=A.vbuy;if(vb){const d=F(vb.first);put('1',-1,'vbuy','🛒','مخزون اللقاح مش مكفي '+vb.N+' يوم — ناقص '+[vb.b?'بكتيري '+vb.b.buy+' سم':'',vb.v?'فيروسي '+vb.v.buy+' سم':''].filter(Boolean).join(' و'),'المهمة','المهام','شراء اللقاح','vbuy|'+d)}}
{const ox=A.ox||[],nb=ox.filter(r=>!r.oxb).length;if(nb)put('0',-2,'oxbuy','🛒','شراء طلق صناعي لعدد '+nb+' '+(nb>2&&nb<11?'أمهات':'أم'),'المهمة','المهام','شراء الطلق','oxbuy|'+nb);for(const r of ox)put('0',-1,'ox','💉','احقنها طلق صناعي','الأم كود','الأمهات',String(r.m),'ox|'+r.m)}
{const sp=A.spray;if(sp&&(sp.k==='r'||sp.k==='y'))put(sp.k==='r'?'1':'2',5,'spray','🧴',sp.txt,'المهمة','المهام','رش الديزانون المطهر','sp|'+sp.next+'|'+sp.k)}
for(const x of(A.kins||[])){const m=x&&x.r&&x.r.m;if(!has(m))continue;const b=has(x.r.b)?String(x.r.b):'',k=m+'|'+b;if(!seenK.has(k)){seenK.add(k);kins.push([String(m),b]);nset.add('k|'+k)}}
for(const x of(A.ready||[])){if(x&&x.a&&has(x.a.c))put('4',0,'r','🐰','جاهزة للتلقيح','الأم كود','الأمهات',String(x.a.c),'r|'+x.a.c)}
for(const x of(A.again||[])){if(x&&x.a&&has(x.a.c))put('5',0,'g','🐰','جاهزة للتلقيح من جديد','الأم كود','الأمهات',String(x.a.c),'g|'+x.a.c)}
const cmp=(a,b)=>COL.compare(String(a),String(b));
const groups=Object.values(by).sort((a,b)=>a.bucket<b.bucket?-1:a.bucket>b.bucket?1:(a.ord-b.ord||cmp(a.text,b.text)));
const cmp2=(a,b)=>cmp(a[0],b[0])||cmp(a[1],b[1]);const SHOW=6,MAXL=12;kins.sort(cmp2);
const build=MAXN=>{const L=[];let n=0;
const push=(ico,text,pre,plur,who)=>{who=who.slice().sort(cmp);n+=who.length;if(who.length<=MAXN)for(const w of who)L.push(ico+' '+pre+' '+w+' — '+text);else L.push(ico+' '+text+' — '+plur+': '+who.slice(0,SHOW).join('، ')+(who.length>SHOW?' (+'+(who.length-SHOW)+' كمان)':''))};
for(const g of groups.filter(g=>g.bucket<'3'))push(g.ico,g.text,g.pre,g.plur,g.who);
if(kins.length){n+=kins.length;if(kins.length<=MAXN)for(const [m,b] of kins)L.push('⚠️ الأم كود '+m+' — قرابة قريبة'+(b?' مع الذكر كود '+b:''));else L.push('⚠️ قرابة قريبة — '+kins.slice(0,SHOW).map(([m,b])=>m+(b?' × '+b:'')).join('، ')+(kins.length>SHOW?' (+'+(kins.length-SHOW)+' كمان)':''))}
for(const g of groups.filter(g=>g.bucket>='4'))push(g.ico,g.text,g.pre,g.plur,g.who);
return{L,n}};
let R=build(3);if(R.L.length>MAXL)R=build(1);
const L=R.L,n=R.n;if(L.length>MAXL){const rest=L.length-(MAXL-1);L.length=MAXL-1;L.push('… و'+rest+' بند تاني — افتح التطبيق')}
const cnt=nset.size;return{title:cnt?'🐇 Rabbit Farm — '+cnt+' تنبيه':'🐇 Rabbit Farm',body:L.join('\n'),count:cnt}}
function dueText(A){return dueNote(A).body}
function fold(s){const enc=new TextEncoder();let out='',len=0;for(const ch of s){const n=enc.encode(ch).length;if(len+n>75){out+='\r\n ';len=1}out+=ch;len+=n}return out}
function evs(S,c,T,H){const g=Object.create(null);
const add=(ty,title,day,who,all,x)=>{if(day==null||(!all&&day<T-30)||day>T+H)return;const od=day;day=Math.max(day,T);const k=ty+day,e=g[k]||(g[k]={ty,title,day,w:[],x:[]});e.w.push(who);e.x.push(Object.assign({late:od<T},x||{}))};
const off=offDoes(S);
for(const r of S.br){if(isDone(r)||off.has(r.m))continue;const o=calc(r,c,T);if(!o.st)continue;const w=r.m+'×'+r.b;
if(!r.r1)add('t1','🐇 جس أول',o.t1,w,0,{m:r.m,b:r.b});
if(r.r1===P&&!r.r2)add('t2','🐇 جس ثاني',o.t2,w,0,{m:r.m,b:r.b});
if(r.r1===P&&r.r2!==AB&&r.bd==null){add('ex','🍼 ولادة متوقعة',o.exp,r.m,0,{m:r.m,b:r.b});if(c.BirthAlertDays>0)add('pb','🍼 قربت الولادة (بعد '+dys(c.BirthAlertDays)+')',o.exp-c.BirthAlertDays,r.m,0,{m:r.m,b:r.b})}
if(r.bd!=null&&r.wd==null&&kitsNow(r)!==0){{const na=!has(r.ab)&&o.ab>=T,nv=!has(r.vt);if(o.vit>=T&&(na||nv))add('ab','💉 حقنة '+(na&&nv?'مضاد حيوي وفيتامينات':na?'المضاد الحيوي':'الفيتامينات'),o.ab,r.m,0,{m:r.m})}add('wn','✂️ فطام',o.wean,r.m,0,{m:r.m})}}
for(const cs of cases(S,c,T).values())if(cs.wb)add('wb','✂️ افطم صغار الأم (ولادتها الجاية قربت)',cs.wb.at,cs.m,0,{m:cs.m});
for(const[t,L]of[['does',S.does],['bucks',S.bucks]])for(const a of L){if(!act(a))continue;const{b,v}=vacState(a,t,S.br,c,T),bn=b.plan!=null?(b.plan>T?b.plan:null):b.next;if(bn!=null)add('vb','💉 تحصين بكتيري',bn,a.c,1,{k:t==='does'?'d':'b'});if(v.next!=null)add('vv','💉 تحصين فيروسي',v.next,a.c,1,{k:t==='does'?'d':'b'})}
if((+c.SprayDays||0)>0&&(+c.SprayLast||0)>0){const sd=Math.round(+c.SprayDays);for(let d=Math.round(+c.SprayLast)+sd,i=0;d<=T+H&&i<8;d+=sd,i++)add('sp','🧴 رش الديزانون المطهر',d,'المزرعة',1)}
return g}
function ics(S,c,T){const H=45,g=evs(S,c,T,H),p2=n=>String(n).padStart(2,'0'),dt=n=>{const d=new Date(n*864e5);return d.getUTCFullYear()+p2(d.getUTCMonth()+1)+p2(d.getUTCDate())},tx=s=>String(s).replace(/[\\;,]/g,'\\$&').replace(/\n/g,'\\n');
const z=new Date().toISOString().replace(/[-:]|\.\d+/g,''),sq=Math.floor((Date.now()-17e11)/6e4);
const ev=Object.values(g).map(e=>{const s=e.title+' ('+e.w.length+')';return['BEGIN:VEVENT','UID:rf-'+e.ty+'-'+e.day+'@rabbitfarm','DTSTAMP:'+z,'SEQUENCE:'+sq,'DTSTART:'+dt(e.day)+'T090000','DTEND:'+dt(e.day)+'T093000','SUMMARY:'+tx(s),'DESCRIPTION:'+tx(e.w.join('، ')),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+tx(s),'TRIGGER:PT0S','END:VALARM','END:VEVENT'].join('\r\n')});
if(!ev.length)return null;
return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RabbitFarm//AR','CALSCALE:GREGORIAN','X-WR-CALNAME:Rabbit Farm',...ev,'END:VCALENDAR'].join('\r\n').split('\r\n').map(fold).join('\r\n')+'\r\n'}
/* ---------- one-tap share: everything required on a chosen day, as one clean message ---------- */
const PORD=['t1','t2','ex','pb','ab','wn','wb','vb','vv','rd','ag'];
function dayPlan(S,c,T,day){
const g=evs(S,c,T,36500),cm=(a,b)=>COL.compare(String(a),String(b));
const items=Object.values(g).filter(e=>e.day===day).sort((a,b)=>PORD.indexOf(a.ty)-PORD.indexOf(b.ty));
const groups=items.map(e=>({ty:e.ty,title:e.title,rows:e.x.map((x,i)=>({who:e.w[i],m:x.m,b:x.b,k:x.k,late:!!x.late})).sort((p,q)=>(p.k==='b')-(q.k==='b')||cm(p.m!=null?p.m:p.who,q.m!=null?q.m:q.who))}));
if(day===T){const A=alerts(S,c,T);
if(A.ready.length)groups.push({ty:'rd',title:'🐰 جاهزة للتلقيح',rows:A.ready.map(x=>({who:x.a.c,m:x.a.c,late:false})).sort((p,q)=>cm(p.m,q.m))});
if(A.again.length)groups.push({ty:'ag',title:'🐰 جاهزة للتلقيح من جديد',rows:A.again.map(x=>({who:x.a.c,m:x.a.c,late:false})).sort((p,q)=>cm(p.m,q.m))})}
let total=0;for(const x of groups)total+=x.rows.length;
return{day,groups,total}}
function dayText(S,c,T,day){
/* Share message: mothers for every mother-related task (never a buck code there); bucks appear ONLY in the vaccination groups.
   Codes are shown as «الأم 24» / «الذكر 5» (letters of the code dropped, number kept), 4 per line. */
const P2=dayPlan(S,c,T,day);let lab=F(day);
try{lab=new Date(day*864e5).toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}catch(e){}
const rel=day===T?' (النهاردة)':day===T+1?' (بكره)':'';
const raw=r=>String(r.m!=null?r.m:r.who).replace(/\s+/g,' ').trim();
const num=k=>{const n=k.replace(/^\D+/,'');return n||k};
const gs=[];let total=0;
for(const g of P2.groups){const vacG=g.ty==='vb'||g.ty==='vv',seen=new Set(),rows=[];
for(const r of g.rows){const bk=r.k==='b';if(bk&&!vacG)continue;const k=raw(r);if(!k)continue;const id=(bk?'b':'d')+k;if(seen.has(id))continue;seen.add(id);rows.push({t:(bk?'الذكر ':'الأم ')+num(k),late:r.late,bk})}
if(rows.length){gs.push({title:g.title,rows});total+=rows.length}}
const LN='━━━━━━━━━━━━',PER=4,pack=a=>{const o=[];for(let i=0;i<a.length;i+=PER)o.push(a.slice(i,i+PER).join(' • '));return o};
const out=['📋 *مهام المزرعة*','🗓 '+lab+rel,LN];
if(!total)out.push('','✅ مفيش إجراءات مطلوبة في اليوم ده');
else{out.push('إجمالي: *'+total+'* إجراء');
for(const g of gs){const late=g.rows.filter(r=>r.late).map(r=>r.t),ontime=g.rows.filter(r=>!r.late).map(r=>r.t);
out.push('','*'+g.title+'* ('+g.rows.length+')');
if(ontime.length)out.push(...pack(ontime));
if(late.length)out.push('⏰ متأخرة ('+late.length+'):',...pack(late))}}
out.push('',LN,'🐇 Rabbit Farm');return out.join('\n')}

/* ---------- v44: share = exactly what the today screen shows (top box + action chip + search), as a plain numbered list ----------
   L is the object returned by todayL() on the screen: {CU,CS,VA,KN,RD,AG,SM,vp}. Every line reads «<what to do> للأم رقم <n>». */
/* v83: share = sections by action (all the doe waiting for the first test together, then the second test, …) */
const GRP=[['🛒 المشتريات','vbuy','oxbuy'],['💉 الطلق الصناعي','ox'],['💉 الحقن','inj','inj-ab','inj-vt'],['🛡 التحصينات','vac'],['🐇 متابعة الولادة','birth'],['🧰 تجهيز الولادة','birth-s'],['🍼 الفطام','wean','wean-b'],['🧰 تجهيز الفطام','wean-s'],['🔍 الجسة الأولى','p1'],['🧰 تجهيز الجسة الأولى','p1-s'],['🔍 الجسة التانية','p2'],['🧰 تجهيز الجسة التانية','p2-s'],['🐰 التلقيح','rd','ag'],['🧰 تجهيز للتلقيح','sm'],['🧬 مراجعة القرابة','kin'],['🧴 رش الديزانون المطهر','spray'],['🍼 متابعة الخلفة اليومية','kdeath','kmove']];
const grpI=a=>{const i=GRP.findIndex(g=>g.indexOf(a,1)>0);return i<0?GRP.length:i};
function viewBuild(L,T,o){
o=o||{};const TW=o.tw||'النهاردة',ISTD=TW==='النهاردة';
const cn=k=>{k=String(k==null?'':k).replace(/\s+/g,' ').trim();const n=k.replace(/^\D+/,'');return n||k};
const mom=k=>'الأم رقم '+cn(k),dad=k=>'الذكر رقم '+cn(k),ML=k=>'للأم رقم '+cn(k),DL=k=>'للذكر رقم '+cn(k);
const when=(day,verbToday,verbPast,verbFuture)=>day==null?'':day===T?verbToday:day<T?verbPast+' '+by(T-day):verbFuture+' '+dys(day-T);
const items=[];const seen=new Set();
const add=(p,ord,code,txt,ty,mt)=>{if(seen.has(txt))return;seen.add(txt);items.push({p,ord,code:cn(code),txt,ty:ty||'d',...(mt||{})})};
/* order inside the list: urgent first, then soon, then kinship, then mating; inside each: birth, weaning, tests, injections, vaccines */
const OR={birth:0,'wean-b':1,wean:2,p2:3,p1:4,inj:5,vac:6,kin:7,rd:8,ag:9,sm:10,spray:11,ox:5.5,kits:12,vbuy:14};
const A_=(m,x)=>{const a=x.o.st[2],ox=x.o,M=mom(m),Z=ML(m);
if(a==='p1')return['p1','جس الجسة الأولى '+Z+' ('+when(ox.t1,TW,'متأخر','')+')'];
if(a==='p1-s')return['p1','تجهيز جس الجسة الأولى '+Z+' ('+when(ox.t1,TW,'متأخر','بعد')+')'];
if(a==='p2')return['p2','جس الجسة التانية '+Z+' ('+when(ox.t2,TW,'متأخر','')+')'];
if(a==='p2-s')return['p2','تجهيز جس الجسة التانية '+Z+' ('+when(ox.t2,TW,'متأخر','بعد')+')'];
if(a==='birth')return['birth','متابعة ولادة '+M+' ('+(ox.exp===T?'موعد ولادتها '+TW:'موعد ولادتها فات '+by(T-ox.exp))+')'];
if(a==='birth-s')return['birth','تجهيز الولادة '+Z+' (هتولد '+(ox.exp===T?TW:ox.exp===T+1&&ISTD?'بكره':'بعد '+dys(ox.exp-T))+')'];
if(a==='wean')return['wean','فطام خلفة '+M+' ('+(ox.wean===T?'موعد الفطام '+TW:'موعد الفطام فات '+by(T-ox.wean))+')'];
if(a==='wean-s')return['wean','تجهيز فطام خلفة '+M+' ('+(ox.wean===T?TW:'بعد '+dys(ox.wean-T))+')'];
if(a==='inj')return['inj','حقنة المضاد الحيوي والفيتامينات '+Z+' ('+TW+')'];
if(a==='inj-ab')return['inj','حقنة المضاد الحيوي '+Z+' ('+TW+')'];
if(a==='inj-vt')return['inj','حقنة الفيتامينات '+Z+' ('+TW+')'];
return null};
const has2=new Set((L.CU||[]).concat(L.CS||[]).filter(cs=>cs.flags.some(f=>f.code==='wean-b')).map(cs=>String(cs.m)));
for(const cs of(L.CU||[]).concat(L.CS||[])){const pr=cs.sev==='u'?0:1;
for(const x of cs.cyc){const a=x.o.st[2];if(!a||!/^(p1|p2|birth|wean|inj)/.test(a))continue;
if(has2.has(String(cs.m))&&(a==='wean'||a==='wean-s'))continue;
const r=A_(cs.m,x);if(!r)continue;const urgent=x.k==='r'||x.k==='b';add(pr,OR[r[0]],cs.m,r[1],undefined,{a,rid:x.r&&x.r.id})}
for(const f of cs.flags){if(f.code!=='wean-b')continue;
add(0,OR['wean-b'],cs.m,'فطام خلفة '+mom(cs.m)+' دلوقتي (ولادتها الجاية '+(f.left>0?'بعد '+dys(f.left):f.left===0?TW:'فاتت '+by(-f.left))+')',undefined,{a:'wean-b',rid:f.rid})}}
const vp=L.vp==null?null:L.vp;
for(const x of(L.VA||[])){const who=x.t==='does'?ML(x.a.c):DL(x.a.c);
for(const [nm,v] of[['بكتيري',x.b],['فيروسي',x.v]]){const k=v&&v.st&&v.st[1];
if(k==='r'&&vp!==1)add(0,OR.vac,x.a.c,'تحصين '+nm+' '+who+' ('+(v.empty?'طلعت فاضية — حصّنها قبل التلقيح':v.first?(x.t!=='does'?'لسه ما اتحصنش — حصّنه فورًا':nm==='بكتيري'?'لسه ما اتحصنتش — حصّنها بكتيري قبل ما تلقّحها':'لسه ما اتحصنتش — حصّنها فورًا'):v.win?'ميعاده بعد الولادة':v.next===T?'موعده '+TW:'متأخر '+dys(T-v.next))+')',x.t==='does'?'d':'b',{a:'vac',vk:nm==='بكتيري'?'b':'v',vt:x.t});
else if(k==='y'&&vp!==0)add(1,OR.vac,x.a.c,'تحصين '+nm+' '+who+' (بعد '+dys(v.next-T)+')',x.t==='does'?'d':'b',{a:'vac',vk:nm==='بكتيري'?'b':'v',vt:x.t})}}
for(const x of(L.KN||[]))add(2,OR.kin,x.r.m,'مراجعة القرابة بين '+mom(x.r.m)+(has(x.r.b)?' و'+dad(x.r.b):'')+' (قرابة قريبة محتملة)','k'+cn(x.r.b),{a:'kin'});
for(const x of(L.RD||[]))add(3,OR.rd,x.a.c,'تلقيح '+mom(x.a.c)+' ('+(x.rf?x.why:'جاهزة للتلقيح الأول')+')',undefined,{a:'rd'});
for(const x of(L.AG||[]))add(3,OR.ag,x.a.c,'تلقيح '+mom(x.a.c)+' من جديد'+(x.why?' ('+x.why+')':''),undefined,{a:'ag'});
for(const x of(L.SM||[]))add(4,OR.sm,x.a.c,'تجهيز '+mom(x.a.c)+' للتلقيح (هتبقى جاهزة بعد '+dys(x.from-T)+')',undefined,{a:'sm'});
for(const x of(L.OX||[]))add(0,OR.ox,x.m,'احقن طلق صناعي للأم رقم '+cn(x.m)+' (يوم '+(T-D(x.d))+' من التلقيح)',undefined,{a:'ox',rid:x.id});
for(const x of(L.OXB||[]))add(0,OR.vbuy,'مزرعة','شراء طلق صناعي لعدد '+x.n+' '+(x.n>2&&x.n<11?'أمهات':'أم'),'f',{a:'oxbuy'});
for(const x of(L.VB||[]))add(0,OR.vbuy,'مزرعة','شراء اللقاح: '+[x.bac>0?'بكتيري '+x.bac+' سم':'',x.vir>0?'فيروسي '+x.vir+' سم':''].filter(Boolean).join(' + ')+(x.days?' (يكفي '+x.days+' يوم)':''),'f',{a:'vbuy',rid:'o'+x.id});
for(const x of(L.SP||[]))add(x.k==='r'?0:1,OR.spray,'مزرعة','رش الديزانون المطهر ('+(x.never?'مطلوب تسجيل أول رش':x.next===T?'موعده '+TW:x.next<T?'متأخر '+dys(T-x.next):'بعد '+dys(x.next-T))+')','f',{a:'spray'});
for(const q of(L.KD||[]))add(3,OR.kits+(q.k==='move'?1:0),'خلفة',q.k==='death'?'فيه صغار نفقت '+TW+'؟ لو أيوه: تحت أنهي أم، وكام واحد':'نقلت صغار من أم لأم '+TW+'؟ لو أيوه: من مين لمين، وكام واحد','q',{a:q.k==='death'?'kdeath':'kmove'});
const cmp=(a,b)=>COL.compare(String(a),String(b));
const sect=x=>x.a==='vbuy'||x.a==='oxbuy'?-1:x.ord===6?2:x.ord===7?3:x.ord>=8?x.ord-4:x.p,isB=x=>x.ty==='b'?1:0;
/* v72: same order as the cards on screen: section (urgent, soon, vaccines, kinship, mating), then animal number small to large, then the kind of action */
if(!o.count){if(o.group){for(const x of items){const i=grpI(x.a);x.gi=i;x.g=i<GRP.length?GRP[i][0]:'📌 إجراءات تانية'}
items.sort((a,b)=>a.gi-b.gi||isB(a)-isB(b)||cmp(a.code,b.code)||a.ord-b.ord||cmp(a.txt,b.txt))}
else items.sort((a,b)=>sect(a)-sect(b)||isB(a)-isB(b)||cmp(a.code,b.code)||a.ord-b.ord||cmp(a.txt,b.txt))}
return items}
/* v46: how many tasks the message holds — the numbers on the top boxes, the action chips and «المعروض» all come from this, so they always equal the numbered lines */
function viewRows(L,T,o){return viewBuild(L,T,o||{})}
const CN=new Map();const cnum=k=>{let v=CN.get(k);if(v!==undefined)return v;const s=String(k==null?'':k).replace(/\s+/g,' ').trim();v=s.replace(/^\D+/,'')||s;if(CN.size>60000)CN.clear();CN.set(k,v);return v};
function viewItems(L,T,o){return viewBuild(L,T,{...(o||{}),count:1})}
/* v49: task numbers in the share message are written inside a circle (filled ❶-⓴ for 1-20, then ㉑-㊿ for 21-50, plain «51)» beyond) instead of «1)» */
function circN(n){if(n>=1&&n<=10)return String.fromCodePoint(0x2775+n);if(n>=11&&n<=20)return String.fromCodePoint(0x24EB+(n-11));if(n>=21&&n<=35)return String.fromCodePoint(0x3251+(n-21));if(n>=36&&n<=50)return String.fromCodePoint(0x32B1+(n-36));return n+') '.trim()}
function viewData(L,T,o){
o=o||{};const HD=o.hd||'اليوم',items=viewBuild(L,T,o);let lab=F(T);
try{lab=new Date(T*864e5).toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}catch(e){}
return{HD,lab,label:o.label||'',items:items.map(x=>x.txt),gs:o.group?items.map(x=>x.g):null}}
function viewText(L,T,o){
const d=viewData(L,T,o),LN='━━━━━━━━━━━━';
const out=['📋 *مهام '+d.HD+'* بتاريخ:','🗓 '+d.lab];
if(d.label)out.push('🔎 '+d.label);
out.push(LN);
if(!d.items.length)out.push('✅ مفيش إجراءات مطلوبة');
else{out.push('المطلوب: *'+d.items.length+'* إجراء','');d.items.forEach((t,i)=>{if(d.gs&&(i===0||d.gs[i]!==d.gs[i-1]))out.push(...(i?['']:[]),'*'+d.gs[i]+'*');out.push(circN(i+1)+' '+t)})}
out.push('',LN,'🐇 Rabbit Farm');return out.join('\n')}
/* ---------- v83: offline tasks file <-> results import (pure helpers; the offline file carries its own copy of the encoder) ----------
   result line:  RF2|YYMMDD|<id>=<res>;<id>=<res>;…|<check>     id = action/code/recordId/extra (each part URI-encoded)     res = first letter + payload
   B<alive>N<dead> birth · W<n> weaned · G/E first test pregnant/empty · L/A second test pregnant/aborted · T<buck> mated · Y done · X not yet */
const impHash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return('0000000'+(h>>>0).toString(36)).slice(-7)};
function viewTasks(L,T,o){return viewBuild(L,T,{...(o||{})})}
function impDec(txt){const s=String(txt==null?'':txt),i=s.indexOf('RF2|');
if(i<0)return{err:'مفيش كود نتيجة في الرسالة — انسخ الرسالة كاملة (لازم السطر الأخير اللي بيبدأ بـ RF2)'};
const m=s.slice(i).replace(/\s+/g,'').match(/^RF2\|(\d{6})\|([A-Za-z0-9%._~!*'()\-;=\/]*)\|([a-z0-9]{7})/);
if(!m)return{err:'كود النتيجة ناقص أو مقطوع — اطلب إعادة إرسال نتيجة تنفيذ المهام'};
if(impHash(m[1]+'|'+m[2])!==m[3])return{err:'كود النتيجة اتغيّر أو اتقطع في النص — انسخ الرسالة كاملة أو اطلب إعادة الإرسال'};
const dd='20'+m[1].slice(0,2)+'-'+m[1].slice(2,4)+'-'+m[1].slice(4,6);if(D(dd)==null)return{err:'تاريخ النتيجة غير صالح'};
const items=[];try{for(const t of m[2].split(';')){if(!t)continue;const q=t.indexOf('=');if(q<1)throw 0;
const id=t.slice(0,q).split('/').map(decodeURIComponent),rs=decodeURIComponent(t.slice(q+1));
if(id.length<3||!rs)throw 0;items.push({a:id[0],code:id[1],rid:id[2],x:id[3]||'',r:rs[0],v:rs.slice(1)})}}catch(e){return{err:'كود النتيجة غير مفهوم — اطلب إعادة إرسال نتيجة تنفيذ المهام'}}
if(!items.length)return{err:'مفيش نتائج في الكود'};
return{date:dd,key:m[1]+'|'+m[3],items}}
function impEnc(date,items){const d=date.slice(2,4)+date.slice(5,7)+date.slice(8,10),e=encodeURIComponent,
tk=items.map(x=>[x.a,x.code,x.rid,x.x||''].map(e).join('/').replace(/\/$/,'')+'='+e(x.r+(x.v==null?'':x.v))).join(';');
return'RF2|'+d+'|'+tk+'|'+impHash(d+'|'+tk)}
/* ---------- mating cycle: ordered stages, locks and checks ---------- */
const L2='لسه عشار',has=v=>v!=null&&v!=='';
const stageOf=x=>(has(x.wd)||has(x.wc))?4:has(x.bd)?3:has(x.r2)?2:has(x.r1)?1:0;
const isDone=x=>!!x&&(x.r1===E||x.r2===AB||has(x.wd)||(has(x.bd)&&has(x.al)&&kitsNow(x)===0));
const STG={m:0,b:0,d:0,tm:0,r1:1,r2:2,bd:3,wd:4};
function brFlow(r,old,c,T){
const d=D(r.d),bd=D(r.bd),wd=D(r.wd),al=has(r.al)?Number(r.al):null;
const st=stageOf(r),ost=old?stageOf(old):-1,odone=!!old&&isDone(old),done=isDone(r),left=n=>n-T;
const lockShort=odone?'🔒 مقفول — الدورة اكتملت':'🔒 مقفول — اتسجّلت مرحلة بعده',lockLong=odone?'مقفول — الدورة اكتملت ومينفعش تعدّل التواريخ والنتائج (الأعداد والملاحظات بس)':'مقفول — سجّلت المرحلة اللي بعده، امسحها الأول لو محتاج تعدّل';
const f={};
const fld=(k,gate,gw,counts)=>{const inS=!counts&&k in STG,s=STG[k],fo=inS&&(odone||(!!old&&ost>s)),fl=inS&&st>s;
f[k]={gate,gateWhy:gate?'':gw,lockWhy:lockLong,frozenOld:fo,frozenLive:fl,ok:gate&&!fo,on:gate&&!fo&&!fl,why:(fo||fl)?lockShort:(gate?'':gw),hint:''}};
const t1=d==null?null:d+c.FirstTestDays,t2=d==null?null:d+c.SecondTestDays,mw=c.MinWeanDays,tw=bd==null?null:bd+mw;
fld('m',true,'');fld('b',true,'');fld('d',true,'');fld('tm',true,'');
fld('r1',d!=null&&T>=t1,d==null?'سجّل تاريخ التلقيح الأول':`لسه ما عدّاش ${c.FirstTestDays} يوم من تاريخ التلقيح — تقدر تسجّل الجسة الأولى من ${F(t1)} (باقي ${left(t1)} يوم)`);
fld('r2',r.r1===P&&d!=null&&T>=t2,r.r1!==P?'الجسة الثانية تُسجَّل بعد أن تكون الأولى «عشار»'+(d!=null&&T<t2?` — ومش قبل يوم ${F(t2)}`:''):d==null?'سجّل تاريخ التلقيح الأول':`لسه ما عدّاش ${c.SecondTestDays} يوم من تاريخ التلقيح — تقدر تسجّل الجسة التانية من ${F(t2)} (باقي ${left(t2)} يوم)`);
fld('bd',r.r2===L2&&d!=null,r.r1===E?'لا يمكن تسجيل ولادة لتلقيح نتيجته «فاضي»':r.r2===AB?'لا يمكن تسجيل ولادة لحالة «أجهضت»':'سجّل الجسة التانية (لسه عشار) قبل تاريخ الولادة');
fld('al',bd!=null,'سجّل تاريخ الولادة أولًا',true);fld('dd',bd!=null,'سجّل تاريخ الولادة أولًا',true);fld('ab',bd!=null,'سجّل تاريخ الولادة أولًا',true);fld('vt',bd!=null,'سجّل تاريخ الولادة أولًا',true);
const kn=kitsNow(r);fld('wd',bd!=null&&al!=null&&kn>0&&T>=tw,bd==null?'سجّل تاريخ الولادة أولًا':al==null?'سجّل عدد المواليد الأحياء الأول':al===0&&!kn?'مفيش مواليد أحياء — مفيش فطام':kn===0?'مفيش صغار باقيين تحتها — مفيش فطام':`لسه ما عدّاش ${mw} يوم من الولادة — تقدر تسجّل الفطام من ${F(tw)} (باقي ${left(tw)} يوم)`);
fld('wc',wd!=null,'سجّل تاريخ الفطام أولًا',true);fld('nt',true,'',true);
const rng={bd:d==null?null:[d+c.SecondTestDays,Math.min(T,d+maxBd(r,c))],wd:bd==null?null:[bd+mw,T]};
if(rng.bd)f.bd.hint=`من ${F(rng.bd[0])} لحد ${F(rng.bd[1])} (المتوقع ${F(d+c.GestationDays)})`;
if(rng.wd)f.wd.hint=`من ${F(rng.wd[0])} لحد ${F(rng.wd[1])} (المتوقع ${F(bd+c.WeaningAge)})`;
const sk={};if(r.r1===E){sk[2]=sk[3]=sk[4]=1}if(r.r2===AB){sk[3]=sk[4]=1}if(has(r.bd)&&al!=null&&kn===0)sk[4]=1;
const dn=[d!=null,has(r.r1),has(r.r2),has(r.bd),has(r.wd)];
const steps=['التلقيح','الجسة 1','الجسة 2','الولادة','الفطام'].map((n,i)=>({n,s:sk[i]?'skip':dn[i]?'done':'todo'}));
for(let i=0;i<5;i++)if(steps[i].s==='todo'){steps[i].s='cur';break}
let next;
if(done)next=(r.r1===E?'الجسة الأولى «فاضي» — الدورة انتهت':r.r2===AB?'الدورة انتهت بإجهاض':has(r.wd)?'الدورة اكتملت (تم الفطام)':'الدورة انتهت — مفيش صغار تحتها')+(odone?' — لو في غلط في تاريخ أو نتيجة احذف السجل وسجّله من جديد':'');
else if(d==null)next='ابدأ بتاريخ التلقيح';
else if(st===0)next=T<t1?`الجسة الأولى هتتفتح يوم ${F(t1)} (باقي ${left(t1)} يوم)`:'دلوقتي سجّل نتيجة الجسة الأولى';
else if(st===1)next=T<t2?`الجسة التانية هتتفتح يوم ${F(t2)} (باقي ${left(t2)} يوم)`:'دلوقتي سجّل نتيجة الجسة التانية';
else if(st===2)next=`دلوقتي سجّل تاريخ الولادة (المتوقع ${F(d+c.GestationDays)})`;
else if(st===3)next=al==null?'سجّل عدد المواليد الأحياء':T<tw?`الفطام هيتفتح يوم ${F(tw)} (باقي ${left(tw)} يوم)`:'دلوقتي سجّل الفطام';
else next='سجّل عدد المفطومين';
if(!done&&st>=1)next+=' — المراحل اللي فاتت بتتقفل لما تسجّل اللي بعدها (امسح اللي بعدها لو محتاج تعدّل)';
return{f,stage:st,oldDone:odone,done,rng,steps,next}}
function brCheck(r,old,c,T){
const fl=brFlow(r,old,c,T),ov=k=>old?String(old[k]??''):'',chg=k=>ov(k)!==String(r[k]??'');
for(const k of['m','b','d','tm','r1','r2','bd','al','dd','ab','vt','wd','wc']){if(!chg(k))continue;const x=fl.f[k];if(x.frozenOld)return x.lockWhy;if(has(r[k])&&!x.gate)return x.gateWhy}
const d=D(r.d),bd=D(r.bd),wd=D(r.wd),al=has(r.al)?Number(r.al):null,dd=has(r.dd)?Number(r.dd):null,wc=has(r.wc)?Number(r.wc):null;
if(old&&kitsMoved(old)){if(bd==null)return 'السجل عليه حركة صغار (نفوق/نقل) — امسح الحركات الأول';if(chg('m'))return 'السجل عليه حركة صغار — مينفعش تغيّر الأم';
if(chg('al')&&al!=null&&al-kv(r.kd)-kv(r.ko)+kv(r.ki)<0)return 'عدد الأحياء أقل من اللي نفق واتنقل — راجع الرقم'}
if(bd==null&&(has(r.al)||has(r.dd)||has(r.ab)||has(r.vt)||has(r.wd)||has(r.wc))&&chg('bd'))return 'سجّل تاريخ الولادة أولًا';
const ab=D(r.ab),vt=D(r.vt);if(bd!=null&&ab!=null&&ab<bd&&(chg('ab')||chg('bd')))return 'تاريخ حقنة المضاد الحيوي قبل الولادة';if(bd!=null&&vt!=null&&vt<bd&&(chg('vt')||chg('bd')))return 'تاريخ حقنة الفيتامينات قبل الولادة';
if(d!=null&&bd!=null&&(chg('bd')||chg('d'))){if(bd<d)return 'تاريخ الولادة قبل تاريخ التلقيح';if(bd<d+c.SecondTestDays)return `تاريخ الولادة لازم يكون بعد الجسة التانية (من ${F(d+c.SecondTestDays)})`;if(bd>d+maxBd(r,c))return `تاريخ الولادة بعد أكتر من ${maxBd(r,c)} يوم من التلقيح — آخر تاريخ مقبول ${F(d+maxBd(r,c))}`}
if((chg('al')&&al!=null&&al>25)||(chg('dd')&&dd!=null&&dd>25))return 'عدد المواليد كبير جدًا (أقصى 25) — راجع الرقم';
if(bd!=null&&al==null&&(chg('bd')||chg('al')))return 'سجّل عدد المواليد الأحياء (ولو صفر)';
if((chg('wd')||chg('wc'))&&((wd!=null)!==(wc!=null)))return 'تاريخ الفطام وعدد المفطومين يُسجَّلان معًا';
if(wd!=null&&bd!=null&&(chg('wd')||chg('bd'))){if(wd<bd)return 'تاريخ الفطام قبل الولادة';if(wd<bd+c.MinWeanDays)return `الفطام لازم يكون بعد الولادة بـ ${c.MinWeanDays} يوم على الأقل (من ${F(bd+c.MinWeanDays)})`}
if(wc!=null&&(chg('wc')||chg('al'))&&(al==null||wc>al-kv(r.kd)-kv(r.ko)+kv(r.ki)))return kitsMoved(r)?'عدد المفطومين أكبر من الصغار اللي تحتها ('+(al-kv(r.kd)-kv(r.ko)+kv(r.ki))+')':'عدد المفطومين أكبر من المواليد الأحياء';
return ''}
/* ---------- who is free to mate: does (by cycle) and bucks (by hours) ---------- */
const hmOk=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const MC=new Map();
function ms(r){const d=D(r&&r.d);if(d==null)return null;const key=r.d+'|'+(hmOk(r.tm)?r.tm:'');let v=MC.get(key);if(v!==undefined)return v;const[y,m,dd]=F(d).split('-').map(Number),[h,mi]=hmOk(r.tm)?r.tm.split(':').map(Number):[12,0];v=new Date(y,m-1,dd,h,mi).getTime();if(MC.size>60000)MC.clear();MC.set(key,v);return v}
function fmtDT(t){const x=new Date(t);return x.getFullYear()+'-'+p2(x.getMonth()+1)+'-'+p2(x.getDate())+' '+p2(x.getHours())+':'+p2(x.getMinutes())}
function remText(t){const m=Math.ceil(t/6e4);if(m<=0)return 'متاح';const h=Math.floor(m/60),mi=m%60;
const hh=h===0?'':h===1?'ساعة':h===2?'ساعتين':h<=10?h+' ساعات':h+' ساعة',mm=mi===0?'':mi===1?'دقيقة':mi===2?'دقيقتين':mi<=10?mi+' دقايق':mi+' دقيقة';
return 'متاح خلال '+[hh,mm].filter(Boolean).join(' و')}
function doeAvail(S,c,T){const last=new Map();
for(const r of S.br||[]){if(!r||!has(r.m))continue;const d=D(r.d);if(d==null)continue;const mm=ms(r),p=last.get(r.m);if(!p||mm>=p.ms)last.set(r.m,{ms:mm,d,r})}
const ok=[],hide=[];
for(const a of S.does||[]){if(!a||!act(a))continue;const L=last.get(a.c);let av=false,why='',kind='',since=T,born=null,vacd=false;
if(!L){const bd=D(a.bd);if(bd!=null&&T<bd+c.FirstMatingAge){why='لسه صغيرة — جاهزة بعد '+(bd+c.FirstMatingAge-T)+' يوم';kind='young'}else{av=true;why='جاهزة للتلقيح الأول';kind='first';since=bd!=null?bd+c.FirstMatingAge:T}}
else{const r=L.r,bd=D(r.bd);
if(r.r1===E){av=true;why='الجسة فاضي';kind='empty';since=L.d+c.FirstTestDays}
else if(r.r2===AB){av=true;why='بعد إجهاض';kind='abort';since=L.d+c.SecondTestDays}
/* v149: no live kits left (died / moved) = ready to mate at once */
else if(bd!=null&&(kitsNow(r)===0||lost(r)&&fewKits(r,c))){av=true;why=kitsNow(r)===0?'معاش صغار تحتها — جاهزة فورًا':'تحتها '+kitsNow(r)+' صغار منقولين';kind='birth';since=bd;if(lost(r))born=bd}
else if(bd!=null){born=bd;const from=bd+c.RemateDays;if(T>=from){av=true;why='بعد الولادة بـ '+(T-bd)+' يوم';kind='birth';since=from}else{why='بعد الولادة — متاحة بعد '+(from-T)+' يوم';kind='nursing';since=from}}
else{why='في دورة شغالة';kind='cycle'}}
let was=kind,defer=false;
if(kind!=='young'&&kind!=='cycle'){const g=mateGate(a,S.br,c,T,since,born,was==='empty'||was==='abort'?L.d:null,!L);
defer=!!g.defer;if(defer&&av)why+=' — التحصين البكتيري متأجل لبعد الولادة';
if(g.need){av=false;kind='vac';why='⚠️ محتاجة تحصين بكتيري قبل التلقيح'}
else if(g.vacd){vacd=true;since=g.from;if(T<g.from){av=false;kind='vac';why='متاحة بعد '+dys(g.from-T)+' من التحصين البكتيري'}else why='لقّحها بعد الراحة من التحصين البكتيري'}}
(av?ok:hide).push({a,why,kind,since,was,vacd,defer})}
ok.sort((x,y)=>x.since-y.since||(String(x.a.c)<String(y.a.c)?-1:1));return{ok,hide}}
function buckAvail(S,c,now){const rest=(c.BuckRestHours||0)*36e5,last=new Map();
for(const r of S.br||[]){if(!r||!has(r.b))continue;const m=ms(r);if(m==null)continue;const p=last.get(r.b);if(p==null||m>=p)last.set(r.b,m)}
const out=[];for(const a of S.bucks||[]){if(!a||!act(a))continue;const l=last.has(a.c)?last.get(a.c):null,at=l!=null&&rest?l+rest:0,rem=Math.max(0,at-now);out.push({a,last:l,at,remMs:rem,ok:rem===0})}
out.sort((x,y)=>x.ok!==y.ok?(x.ok?-1:1):x.ok?((x.last==null?-Infinity:x.last)-(y.last==null?-Infinity:y.last)||(String(x.a.c)<String(y.a.c)?-1:1)):x.remMs-y.remMs);return out}
function buckRestErr(r,others,c){const H=c.BuckRestHours||0,rest=H*36e5;if(!rest||!has(r.b))return '';const m=ms(r);if(m==null)return '';
for(const o of others){if(!o||o===r||o.id===r.id||o.b!==r.b)continue;const om=ms(o);if(om==null)continue;
if(Math.abs(m-om)<rest)return om<=m?'الذكر '+r.b+' لقّح من أقل من '+H+' ساعة (آخر تلقيح: '+fmtDT(om)+') — متاح من '+fmtDT(om+rest):'الذكر '+r.b+' عنده تلقيح تاني قريب ('+fmtDT(om)+') — لازم يفصل بين أي تلقيحتين '+H+' ساعة'}
return ''}
/* ---------- search: digits, hamza and spacing are forgiven; short numbers only look at codes (never dates) ---------- */
const DIG1='٠١٢٣٤٥٦٧٨٩',DIG2='۰۱۲۳۴۵۶۷۸۹';
function digitsNorm(s){return String(s==null?'':s).replace(/[٠-٩]/g,d=>DIG1.indexOf(d)).replace(/[۰-۹]/g,d=>DIG2.indexOf(d))}
function normQ(s){return digitsNorm(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[\-_\/.,:؛،()×*]+/g,' ').replace(/\s+/g,' ').trim()}
function searchTokens(q){const out=[];for(const raw of digitsNorm(q).split(/\s+/).filter(Boolean)){if(/^\d{1,4}-\d{1,2}(-\d{1,2})?$/.test(raw)){out.push({t:raw,date:true});continue}for(const t of normQ(raw).split(' '))if(t)out.push({t})}return out}
function nitem(x){let n=x._n;if(n)return n;const ids=normQ(x.ids||''),rest=normQ(x.rest||''),all=ids+' '+rest;return x._n={ids,idc:ids.replace(/ /g,''),all,allc:all.replace(/ /g,''),raw:digitsNorm(String(x.ids||'')+' '+String(x.rest||'')),prim:normQ(x.prim==null?(x.ids||''):x.prim)}}
function searchOk(x,tk){if(!tk.length)return true;const n=nitem(x);
for(const k of tk){if(k.date){if(!n.raw.includes(k.t))return false;continue}const t=k.t;
if(/^\d{1,3}$/.test(t)&&!x.numAll){if(!(n.ids.includes(t)||n.idc.includes(t)))return false;continue}
if(!(n.all.includes(t)||n.allc.includes(t)))return false}return true}
function searchScore(x,tk){const n=nitem(x),pw=n.prim.split(' ');let s=0;for(const k of tk){if(k.date){s+=1;continue}const t=k.t;if(pw.includes(t))s+=4;else if(pw.some(w=>w.startsWith(t)))s+=3;else if(n.prim.includes(t))s+=2;else s+=1}return s}
function searchRank(items,tk){if(!tk.length)return items;return items.map((x,i)=>({x,i,s:searchScore(x,tk)})).sort((a,b)=>b.s-a.s||a.i-b.i).map(o=>o.x)}
/* ---------- litters by age: every doe whose kits' age (today − birth date) falls inside a day range ---------- */
/* one entry per recorded birth. n = how many kits that litter has NOW: the weaned count once weaning is recorded, otherwise the live births */
function litters(br,T){const out=[];
for(const r of br||[]){if(!r||!has(r.m))continue;const bd=D(r.bd);if(bd==null)continue;const age=T-bd;if(age<0)continue;
const al=num(r.al),wc=num(r.wc),weaned=has(r.wd)&&wc!=null;
out.push({id:r.id,m:r.m,b:r.b,bd,age,n:weaned?wc:kitsNow(r),al,wc,weaned,moved:kitsMoved(r)})}
return out}
/* reads the two boxes the person typed: «from» blank = 0, «to» blank = same as «from» (one exact day) */
function ageRange(f,t){const a=String(digitsNorm(f==null?'':f)).trim(),b=String(digitsNorm(t==null?'':t)).trim();
if(!a&&!b)return{from:null,to:null};
const ok=v=>/^\d{1,5}(\.\d+)?$/.test(v);
if((a&&!ok(a))||(b&&!ok(b)))return{err:'اكتب العمر بالأيام كرقم صحيح (٠ أو أكبر)'};
const lo=a?Math.round(Number(a)):0,hi=b?Math.round(Number(b)):lo;
if(lo>36500||hi>36500)return{err:'العمر كبير جدًا — راجع الرقم'};
if(lo>hi)return{err:'«من» لازم يكون أقل من أو يساوي «إلى»'};
return{from:lo,to:hi}}
const cmpCode=(x,y)=>COL.compare(String(x),String(y));
/* L = litters(...). sort: 'age' (youngest first, default), 'm' (mother code), 'n' (most kits first).
   Returns one row per mother with her litters inside the range, plus totals. The average age is per RABBIT (a litter of 8 counts 8 times). */
function kidsIn(L,from,to,sort){const lo=from==null?0:from,hi=to==null?Infinity:to,M=new Map();
let kits=0,ageSum=0,lit=0,noCount=0,min=null,max=null;
for(const x of L){if(x.age<lo||x.age>hi)continue;
if(x.n==null){noCount++;continue}if(x.n<=0)continue;
let g=M.get(x.m);if(!g){g={m:x.m,items:[],n:0,minAge:x.age};M.set(x.m,g)}
g.items.push(x);g.n+=x.n;if(x.age<g.minAge)g.minAge=x.age;
kits+=x.n;ageSum+=x.n*x.age;lit++;if(min==null||x.age<min)min=x.age;if(max==null||x.age>max)max=x.age}
const list=[...M.values()];for(const g of list)g.items.sort((a,b)=>a.age-b.age||cmpCode(a.b,b.b));
list.sort(sort==='m'?(a,b)=>cmpCode(a.m,b.m):sort==='n'?(a,b)=>b.n-a.n||a.minAge-b.minAge||cmpCode(a.m,b.m):(a,b)=>a.minAge-b.minAge||cmpCode(a.m,b.m));
return{list,kits,mothers:list.length,litters:lit,avgAge:kits?ageSum/kits:null,minAge:min,maxAge:max,noCount}}
const kidsByAge=(br,from,to,T,sort)=>kidsIn(litters(br,T),from,to,sort);
/* v275: إنتاج الأمهات على الفعلي. الإنتاج = المفطومين. وقت الدورة = من الفطام اللي قبله لحد الفطام ده
   (وأول دورة من أول تلقيحة أو أول رفض). معدل الأم = المفطومين ÷ (الأيام من أول ما بدأت لحد فطام اللي معاها دلوقتي، وهم داخلين في العدد؛
   ولو مش معاها صغار يبقى لحد آخر فطام) */
/* v292: أسباب الفاقد في آخر سنة. lost = تقدير بعدد الأرانب المفطومة؛ أيام الضياع × (متوسط البطن ÷ طول الدورة) */
function problems(S,c,T){const from=T-365,off=offDoes(S),cycle=(+c.GestationDays||DEF.GestationDays)+(+c.RemateDays||0),rest=+c.RemateDays||0;
const byM=new Map();for(const r of S.br||[])if(r&&has(r.m)&&D(r.d)!=null&&D(r.d)<=T){let a=byM.get(r.m);if(!a)byM.set(r.m,a=[]);a.push(r)}
let w=0,wn=0;for(const r of S.br||[]){const wd=D(r.wd),n=num(r.wc);if(wd!=null&&wd>from&&wd<=T&&n!=null){w+=n;wn++}}const avg=wn?w/wn:7;
const P_={},B=new Map(),per=d=>d/cycle*avg,add=(k,m,lost,n=1)=>{const g=P_[k]||(P_[k]={k,n:0,lost:0,moms:new Map()});g.n+=n;g.lost+=lost;g.moms.set(m,(g.moms.get(m)||0)+lost)};
for(const [m,L] of byM){if(off.has(m))continue;L.sort((x,y)=>D(x.d)-D(y.d));
 for(let i=0;i<L.length;i++){const r=L[i],d=D(r.d),bd=D(r.bd),nx=L[i+1]?D(L[i+1].d):null;
  if(d>from){if(r.r1===P||r.r1===E){let b=B.get(r.b);if(!b)B.set(r.b,b={n:0,ok:0});b.n++;if(r.r1===P)b.ok++}
   if(r.r1===E)add('empty',m,per(Math.min(60,(nx??T)-d)));if(r.r2===AB)add('abort',m,avg)}
  if(bd!=null&&bd>from&&bd<=T){const dd=num(r.dd)||0,al=num(r.al);if(dd>0)add('still',m,dd,dd);
   if(al!=null&&al<avg*0.7)add('small',m,avg-al);
   const died=(num(r.kd)||0)+(calc(r,c,T).died||0);if(died>0)add('died',m,died,died);
   const idle=(nx??T)-bd-rest;if(idle>3)add('idle',m,per(Math.min(180,idle)))}}}
const first=+c.FirstMatingAge||DEF.FirstMatingAge;for(const a of S.does||[]){const bd=D(a.bd);if(!act(a)||bd==null||byM.has(a.c))continue;const late=T-bd-first;if(late>15)add('never',a.c,per(Math.min(180,late)))}
const list=Object.values(P_).map(g=>({k:g.k,n:g.n,lost:Math.round(g.lost),moms:[...g.moms].map(([m,lost])=>({m,lost})).sort((a,b)=>b.lost-a.lost||cmpCode(a.m,b.m))})).filter(g=>g.lost>0).sort((a,b)=>b.lost-a.lost);
const tot=new Map();for(const g of Object.values(P_))for(const [m,l] of g.moms){let x=tot.get(m);if(!x)tot.set(m,x={m,lost:0,why:[]});x.lost+=l;x.why.push({k:g.k,lost:l})}
const worst=[...tot.values()].sort((a,b)=>b.lost-a.lost).slice(0,10);for(const x of worst)x.why.sort((a,b)=>b.lost-a.lost);
let n=0,ok=0;for(const b of B.values()){n+=b.n;ok+=b.ok}const rate=n?ok/n:0,bucks=[...B].filter(([k,b])=>b.n>=8&&b.ok/b.n<rate-0.15).map(([k,b])=>({b:k,n:b.n,rate:b.ok/b.n})).sort((a,b)=>a.rate-b.rate);
return{list,worst,bucks,rate,avg,weaned:w}}
function production(S,c,T){const byM=new Map(),M=new Map(),cur=F(T).slice(0,7);let first=cur;
const get=k=>{let g=M.get(k);if(!g)M.set(k,g={k,n:0,moms:new Map(),sold:0,rev:0,exp:0});return g};
const seen=s=>{if(D(s)!=null&&s.slice(0,7)<first)first=s.slice(0,7)};
for(const r of S.br||[]){if(!r||!has(r.m))continue;seen(r.d);let a=byM.get(r.m);if(!a)byM.set(r.m,a={start:null,L:[]});
const d=D(r.d),wd=D(r.wd),n=num(r.wc);if(d!=null&&d<=T&&(a.start==null||d<a.start))a.start=d;
if(wd!=null&&wd<=T&&n!=null){a.L.push({wd,n});const g=get(r.wd.slice(0,7));seen(r.wd);g.n+=n;g.moms.set(r.m,(g.moms.get(r.m)||0)+n)}}
for(const a of S.does||[]){const L=rfList(a).map(x=>x.d);if(a.rf)L.push(a.rf);for(const s of L){const d=D(s);if(d==null||d>T)continue;let x=byM.get(a.c);if(!x)byM.set(a.c,x={start:null,L:[]});if(x.start==null||d<x.start)x.start=d;seen(s)}}
const off=offDoes(S),moms=[];let farm=0;
for(const [m,a] of byM){const active=!off.has(m);const open=active?(S.br||[]).filter(r=>r&&r.m===m&&kitOpen(r)&&D(r.bd)<=T&&kitsNow(r)>0).sort((x,y)=>D(x.bd)-D(y.bd)):[];
if(a.start==null||(!active&&!a.L.length))continue;/* v289: الأم القاعدة داخلة، وأيامها لحد النهاردة */a.L.sort((x,y)=>x.wd-y.wd);let prev=a.start,total=0;
const cyc=a.L.map(x=>{const days=Math.max(0,x.wd-prev);prev=x.wd;total+=x.n;return{wd:x.wd,n:x.n,days}});
const lastW=a.L.length?prev:null;let end=prev,soon=0;
for(const r of open){const due=D(r.bd)+(+c.WeaningAge||DEF.WeaningAge),n=kitsNow(r);cyc.push({wd:due,n,days:Math.max(0,due-prev),soon:true});prev=due;total+=n;soon+=n;end=Math.max(due,T)}if(active&&!open.length)end=T;
const days=Math.max(1,end-a.start),rate=total/(days/30);if(active)farm+=rate;
moms.push({m,total,days,rate,cyc,active,soon,since:lastW==null?null:T-lastW,from:F(a.start).slice(0,7),to:active?cur:F(end).slice(0,7)})}
moms.sort((a,b)=>cmpCode(a.m,b.m));
for(const s of S.sales||[]){if(D(s.d)==null)continue;seen(s.d);const g=get(s.d.slice(0,7));g.sold+=num(s.n)||0;g.rev+=saleTotal(s)}
for(const e of S.exp||[]){if(D(e.d)==null)continue;seen(e.d);get(e.d.slice(0,7)).exp+=num(e.a)||0}
for(let y=+first.slice(0,4),mo=+first.slice(5,7);;){const k=y+'-'+p2(mo);get(k);if(k>=cur)break;if(++mo>12){mo=1;y++}}
const months=[...M.values()].filter(g=>g.k<=cur).sort((a,b)=>a.k<b.k?1:-1);for(const g of months)g.moms=[...g.moms].map(([m,n])=>({m,n})).sort((a,b)=>cmpCode(a.m,b.m));
/* متوسط المزرعة على كل الأمهات الشغالة، حتى اللي لسه مافطمتش. الشهر الحالي = كل النشطة المسجلة؛
   الشهور القديمة = كل أم كانت اتلقحت وقتها ولسه في المزرعة */
const all=(S.does||[]).filter(act).length,span=(S.does||[]).map(a=>{const x=byM.get(a.c);if(!x||x.start==null)return null;
let last=x.start;for(const r of S.br||[])if(r&&r.m===a.c){const d=D(r.wd)??D(r.d);if(d!=null&&d>last&&d<=T)last=d}
return{from:F(x.start).slice(0,7),to:act(a)?cur:F(last).slice(0,7)}}).filter(Boolean);
for(const g of months)g.does=g.k===cur?all:span.filter(x=>x.from<=g.k&&x.to>=g.k).length;
/* التوقعات: اللي بيرضعوا بيتحسبوا في شهر فطامهم (الولادة + سن الفطام، واللي ميعاده عدّى يتحسب من بكره).
   الشهر اللي بيخلص قبل ما أي ولادة جديدة توصل للفطام = المعروف بس؛ اللي بعده = الأكبر من المعروف أو معدل المزرعة */
const nurse=[];for(const r of S.br||[]){if(!r||!has(r.m)||off.has(r.m)||!kitOpen(r))continue;const bd=D(r.bd),n=kitsNow(r);if(bd>T||n==null||n<=0)continue;
const due=bd+(+c.WeaningAge||DEF.WeaningAge);nurse.push({m:r.m,n,due,late:due<T,k:F(Math.max(due,T+1)).slice(0,7)})}
nurse.sort((a,b)=>a.due-b.due||cmpCode(a.m,b.m));
/* الشهر الحالي أول سطر: اللي اتفطم فيه فعلًا + اللي ميعاد فطامهم لسه فيه */
const next=[{k:cur,n:(M.get(cur)?M.get(cur).n:0)+nurse.filter(x=>x.k===cur).reduce((t,x)=>t+x.n,0)}];for(let i=0,y=+cur.slice(0,4),mo=+cur.slice(5,7);i<11;i++){if(++mo>12){mo=1;y++}
const k=y+'-'+p2(mo),end=Date.UTC(y,mo,0)/864e5,known=nurse.filter(x=>x.k===k).reduce((t,x)=>t+x.n,0),byRate=end>T+(+c.WeaningAge||DEF.WeaningAge)&&Math.round(farm)>known;
next.push({k,known,n:byRate?Math.round(farm):known,byRate})}
/* v291: متوقع السنة = المتوقع لكل شهر من الشهر ده لآخر السنة + اللي اتفطم في الشهور اللي فاتت منها */
const yr=cur.slice(0,4),yearExp=next.filter(x=>x.k.startsWith(yr)).reduce((t,x)=>t+x.n,0)+months.filter(g=>g.k.startsWith(yr)&&g.k<cur).reduce((t,g)=>t+g.n,0);
return{cur,first,months,moms,farm,all,nurse,next:next.slice(0,4),yearExp}}
/* ---------- plain-language status lines for the cards ---------- */
function ago(n){n=Math.max(0,Math.round(n));return n===0?'النهاردة':n===1?'من يوم':n===2?'من يومين':n<=10?'من '+n+' أيام':'من '+n+' يوم'}
function matingAge(r,T){const d=D(r&&r.d);if(d==null)return '';const bd=D(r.bd),wd=D(r.wd);
if(wd!=null)return 'فُطمت '+ago(T-wd);if(bd!=null)return 'ولدت '+ago(T-bd);if(r.r2===AB)return 'أجهضت';if(r.r1===E)return 'الجسة طلعت فاضي';
return 'متلقحة '+ago(T-d)}
/* ---------- ONE merged picture per doe: the nursing litter and the new pregnancy are shown together, once ---------- */
function dys(n){n=Math.round(n);return n===1?'يوم':n===2?'يومين':n>=3&&n<=10?n+' أيام':n+' يوم'}
const by=n=>n===1?'بيوم':n===2?'بيومين':'بـ '+dys(n);
const dueW=(x,T,w)=>x===T?w+' النهاردة':x<T?w+' فات '+by(T-x):w+' بعد '+dys(x-T);
/* one entry per live cycle: i icon, t headline, n details/next step, k colour (r/y/b/g/n) */
function cycLine(r,o,c,T,hasPreg,gate){const d=D(r.d),bd=D(r.bd),k=o.st[1],al=num(r.al);
if(bd!=null){const age=T-bd,p=[];
p.push(T===o.wean?'الفطام النهاردة':T>o.wean?'موعد الفطام فات '+by(T-o.wean):'قدامها '+dys(o.wean-T)+' وتفطم ('+F(o.wean)+')');
const need=[];if(!has(r.ab))need.push('المضاد الحيوي');if(!has(r.vt))need.push('الفيتامينات');if(age<=1&&need.length)p.unshift('💉 باقي حقنة '+need.join(' و'));
if(!hasPreg)p.push(gate?mateLine(gate,T,'جاهزة للتلقيح من جديد'):age>=c.RemateDays?'جاهزة للتلقيح من جديد':'جاهزة للتلقيح بعد '+dys(c.RemateDays-age));
if(kitsMoved(r))p.unshift(kitBreak(r));
return{i:'🍼',t:'والدة وبترضع — ولدت '+ago(age)+(al!=null||kv(r.ki)?' · '+kitsNow(r)+' صغير حي':''),n:p.join(' · '),k}}
const n=T-d;
if(r.r1===P&&r.r2===L2)return{i:'🤰',t:'حامل — متلقحة '+ago(n)+' (يوم '+n+' من '+c.GestationDays+')',n:dueW(o.exp,T,'الولادة')+(T>=o.exp?' — تابعها':' ('+F(o.exp)+')'),k};
if(r.r1===P)return{i:'🤰',t:'حامل (الجسة الأولى عشار) — متلقحة '+ago(n),n:T>=o.exp?dueW(o.exp,T,'موعد الولادة')+' — تابعها':dueW(o.t2,T,'الجسة التانية')+' · الولادة المتوقعة '+F(o.exp),k};
return{i:'🐇',t:'متلقحة '+ago(n),n:dueW(o.t1,T,'الجسة الأولى'),k}}
/* every doe that has at least one LIVE cycle (not finished): her cycles, the cross-cycle flags and one overall severity.
   flag «wean-b»: she is nursing AND already pregnant again, and the next birth is WeanBeforeBirthDays away or closer → wean the litter now */
/* the same analysis feeds the today screen, the herd list and the filters: it is computed once per data version */
let CC=null;
function cases(S,c,T){const br=S.br||[],sig=JSON.stringify(c)+(S.does||[]).map(a=>a.c+':'+a.vb+':'+a.vv+':'+a.s+':'+a.bd).join();if(CC&&CC.br===br&&CC.n===br.length&&CC.T===T&&CC.sig===sig)return CC.v;const v=cases0(S,c,T);CC={br,n:br.length,T,sig,v};return v}
function cases0(S,c,T){const live=new Map(),off=offDoes(S);
for(const r of S.br||[]){if(!r||!has(r.m)||D(r.d)==null||isDone(r)||off.has(r.m))continue;const o=calc(r,c,T);if(!o.st)continue;let a=live.get(r.m);if(!a)live.set(r.m,a=[]);a.push({r,o,dd:D(r.d)})}
const W=c.WeanBeforeBirthDays||0,out=new Map(),SV={r:2,b:2,y:1},Md=idx(S.does||[],'c');
for(const[m,L]of live){
L.sort((x,y)=>(D(x.r.bd)!=null?0:1)-(D(y.r.bd)!=null?0:1)||x.dd-y.dd);
const preg=L.filter(x=>D(x.r.bd)==null),nurse=L.length-preg.length,flags=[];
let wb=null;
if(W>0&&nurse){const pg=preg.filter(x=>x.o.exp!=null).sort((x,y)=>x.o.exp-y.o.exp)[0];
if(pg){wb={at:pg.o.exp-W,exp:pg.o.exp,rid:pg.r.id};const n=pg.o.exp-T;
if(n<=W)flags.push({code:'wean-b',k:'r',left:n,exp:pg.o.exp,at:wb.at,rid:pg.r.id,t:'⚠️ افطم صغارها دلوقتي — ولادتها الجاية '+(n>0?'بعد '+dys(n):n===0?'النهاردة':'فاتت '+by(-n))+' ('+F(pg.o.exp)+')'})}}
let sv=flags.length?2:0,red=flags.length?1:0,d0=Infinity,last=-Infinity;
const cyc=L.map(x=>{const bd=D(x.r.bd),gate=bd!=null&&!preg.length&&Md[m]?mateGate(Md[m],S.br,c,T,bd+c.RemateDays,bd):null,l=cycLine(x.r,x.o,c,T,preg.length>0,gate),s=SV[l.k]||0;if(s>sv)sv=s;if(l.k==='r')red=1;if(x.dd<d0)d0=x.dd;if(x.dd>last)last=x.dd;return{r:x.r,o:x.o,...l}});
out.set(m,{m,cyc,flags,wb,sev:sv===2?'u':sv===1?'s':'g',red,d0,last})}
return out}
/* what the herd screen says about each doe (always ONE entry per doe) */
function doeNow(S,c,T){const CS=cases(S,c,T),last=new Map();
for(const r of S.br||[]){if(!r||!has(r.m))continue;const d=D(r.d);if(d==null)continue;const mm=ms(r),p=last.get(r.m);if(!p||mm>=p.ms)last.set(r.m,{ms:mm,d,r})}
const out=new Map(),one=(text,next,kind)=>({text,next,kind,lines:[{i:'',t:text,n:next,k:kind}]});
for(const a of S.does||[]){if(!a)continue;if(!act(a)){out.set(a.c,{text:String(a.s||'مستبعدة'),next:'',kind:'x',lines:[]});continue}
const L=last.get(a.c),cs=CS.get(a.c);
if(cs){let sh=cs.cyc,extra=0;/* abnormal data (many cycles never closed): show only the 4 newest here, the rest stay reachable from التناسل */
if(sh.length>4){const keep=new Set(sh.slice().sort((a,b)=>b.r.d<a.r.d?-1:b.r.d>a.r.d?1:0).slice(0,4).map(x=>x.r.id));extra=sh.length-4;sh=sh.filter(x=>keep.has(x.r.id))}
const lines=sh.map(x=>({i:x.i,t:x.t,n:x.n,k:x.k,id:x.r.id}));
for(const f of cs.flags)lines.push({i:'',t:f.t,n:'',k:f.k,flag:1});
if(extra)lines.push({i:'📂',t:'و '+extra+' دورة مفتوحة تانية — راجعها من «التناسل»',n:'',k:'y'});
if(L&&!cs.cyc.some(x=>x.r.id===L.r.id)){if(L.r.r2===AB)lines.push({i:'⚠️',t:'آخر تلقيح أجهضت',n:'',k:'y'});else if(L.r.r1===E)lines.push({i:'⚪',t:'آخر تلقيح الجسة طلعت فاضي',n:'',k:'n'})}
const kind=lines.some(l=>l.k==='r'||l.k==='b')?'r':lines.some(l=>l.k==='y')?'y':'g';
out.set(a.c,{text:lines.map(l=>(l.i?l.i+' ':'')+l.t).join(' · '),next:lines.map(l=>l.n).filter(Boolean).join(' · '),kind,lines});continue}
const again=(base,born,failed)=>mateLine(mateGate(a,S.br||[],c,T,base,born,failed),T,'جاهزة للتلقيح من جديد');
if(!L){const bd=D(a.bd);if(bd!=null&&T<bd+c.FirstMatingAge)out.set(a.c,one('⚪ لسه صغيرة','جاهزة للتلقيح بعد '+dys(bd+c.FirstMatingAge-T),'n'));
else{const g=mateGate(a,S.br||[],c,T,T,null,null,true),w=g.need||T<g.from;out.set(a.c,one(w?'⚪ لسه ما اتلقحتش':'🟢 جاهزة للتلقيح الأول',w?mateLine(g,T,''):'',w?'n':'g'))}continue}
const r=L.r,bd=D(r.bd),wd=D(r.wd);
if(wd!=null)out.set(a.c,one('✅ فُطم صغارها '+ago(T-wd),again(wd,bd),'g'));
else if(bd!=null){const age=T-bd;out.set(a.c,one('⚪ ولدت '+ago(age)+' ومفيش صغار أحياء',again(kitsNow(r)===0?bd:bd+c.RemateDays,bd),'n'))}
else if(r.r2===AB)out.set(a.c,one('⚠️ أجهضت',again(T,null,L.d),'y'));
else if(r.r1===E)out.set(a.c,one('⚪ فاضية (الجسة طلعت فاضي)',again(T,null,L.d),'n'));
else out.set(a.c,one('⏳ متلقحة '+ago(T-L.d),'','n'))}
return out}
/* tags describing where each doe stands (used by the herd filters): x excluded/dead · young · ready(+first/again/empty/abort) · mated · preg · nurse · both · wean-b · urgent/soon/calm */
function doeTags(S,c,T){const CS=cases(S,c,T),av=doeAvail(S,c,T),kd=new Map(),out=new Map();
for(const x of av.ok)kd.set(x.a.c,x.kind);for(const x of av.hide)kd.set(x.a.c,x.kind);
const wasM=new Map(av.hide.filter(x=>x.kind==='vac').map(x=>[x.a.c,x.was]));
for(const a of S.does||[]){if(!a)continue;if(!act(a)){out.set(a.c,['x']);continue}
const t=[],cs=CS.get(a.c);
if(cs){let p=false,n=false,m=false;for(const x of cs.cyc){if(D(x.r.bd)!=null)n=true;else if(x.r.r1===P)p=true;else m=true}
/* v213: حامل / مرضعة / حامل ومرضعة مجموعات منفصلة، الأم تتعد في واحدة بس */if(n&&!p)t.push('nurse');if(p&&!n)t.push('preg');if(m)t.push('mated');if(n&&p)t.push('both');if(cs.flags.length)t.push('wean-b');t.push(cs.sev==='u'?'urgent':cs.sev==='s'?'soon':'calm')}
const k=kd.get(a.c);
if(k==='first')t.push('ready','first');else if(k==='empty'||k==='abort'||k==='birth'){t.push('ready','again');if(k==='empty')t.push('empty');if(k==='abort')t.push('abort')}else if(k==='young')t.push('young');
else if(k==='vac'){const w=wasM.get(a.c);if(w==='empty'||w==='abort')t.push(w)}
out.set(a.c,t)}
return out}
function sinceText(diff){const h=Math.floor(Math.max(0,diff)/36e5);return h<1?'من أقل من ساعة':h<48?'من '+h+' ساعة':'من '+Math.floor(h/24)+' يوم'}
function buckNow(S,c,now){const cnt=new Map(),lim=now-30*864e5;
for(const r of S.br||[]){if(!r||!has(r.b))continue;const m=ms(r);if(m!=null&&m>=lim&&m<=now+864e5)cnt.set(r.b,(cnt.get(r.b)||0)+1)}
const out=new Map();for(const a of S.bucks||[])if(a&&!act(a))out.set(a.c,{text:String(a.s||'مستبعد'),next:'',kind:'x'});
for(const x of buckAvail(S,c,now)){const k=x.a.c,n=cnt.get(k)||0,tail=n?' · لقّح '+(n===1?'مرة':n===2?'مرتين':n<=10?n+' مرات':n+' مرة')+' في آخر 30 يوم':'';
if(x.last==null)out.set(k,{text:'🟢 متاح للتلقيح',next:'لسه ما لقّحش',kind:'g',never:true});
else if(x.ok)out.set(k,{text:'🟢 متاح للتلقيح',next:'آخر تلقيح '+sinceText(now-x.last)+tail,kind:'g'});
else out.set(k,{text:'⏳ بيرتاح — '+remText(x.remMs),next:'آخر تلقيح '+sinceText(now-x.last)+tail,kind:'y'})}
return out}
return{mateLog,bestMate,E,P,rfAdd,rfInfo,rfBucks,refuseFrom,refused,dry,kitCap,setCap,cfgMax,cfgSane,kitBreak,mateGate,vxState,vacState,bacWin,stock,vacPlan,vacBuy,kitsNow,raised,kitsMoved,kitOpen,kitLitters,kitOver,overNote,kmax,kitCheck,kitEffect,KDQ,oxList,maxBd,viewRows,cnum,viewData,viewText,viewItems,viewTasks,impHash,impDec,impEnc,doeTags,litters,ageRange,kidsIn,production,kidsByAge,dys,cases,cycLine,ago,matingAge,doeNow,buckNow,sinceText,searchTokens,searchOk,searchRank,searchScore,normQ,doeAvail,buckAvail,buckRestErr,remText,ms,fmtDT,dueNote,brFlow,brCheck,isDone,stageOf,DEF,CH,SCHEMA,num,D,F,todayS,uid,act,saleTotal,clean,calc,rate,empty,stats,vac,bacVac,kin,alerts,custAgg,dash,pack,importCheck,dueText,ics,dayPlan,dayText,problems}})();
