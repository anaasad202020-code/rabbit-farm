def run(f,pairs):
    s=open(f,encoding='utf-8',newline='').read()
    for x,y in pairs:
        assert s.count(x)==1,(f,x); s=s.replace(x,y)
    open(f,'w',encoding='utf-8',newline='').write(s)
run('core.js',[
 ("if(a.start==null||(!a.L.length&&!open.length))continue;","if(a.start==null||!a.L.length)continue;/* v289: المعدل من المفطومين فعلًا بس */"),
 ("prev=due;total+=n;soon+=n;end=Math.max(due,T)}","prev=due;soon+=n}if(active)end=T;"),
])
run('index.html',[
 ("'</span></summary><div class=\"mu\">أنتجت '+x.total+' أرنب'+(x.soon?' (منهم '+x.soon+' لسه معاها)':'')+' في '","'</span></summary><div class=\"mu\">فطمت '+x.total+' أرنب في '"),
 ("' · آخر فطام من '+Core.dys(x.since):'')+'</div>","' · آخر فطام من '+Core.dys(x.since):'')+(x.soon?' · معاها '+x.soon+' لسه ما اتفطموش (مش محسوبين)':'')+'</div>"),
 ("+'</td><td>'+r1(y.n/(Math.max(1,y.days)/30))+'</td></tr>'","+'</td><td>'+(y.soon?'—':r1(y.n/(Math.max(1,y.days)/30)))+'</td></tr>'"),
 ("const VER='288';","const VER='289';"),
])
w=open('sw.js',encoding='utf-8').read()
w=w.replace("const V='rf-v288'","const V='rf-v289'").replace("/* v288 —","/* v289 — معدل المزرعة = المفطومين فعلًا ÷ المدة لحد النهاردة.\n   v288 —",1)
open('sw.js','w',encoding='utf-8').write(w)
