/* ============================================================
   习概通关 · 主逻辑
   ============================================================ */

const KEY = "xg15040_v1";
const state = load();

function load(){
  try{
    const s = JSON.parse(localStorage.getItem(KEY));
    if(s && s.v===1) return s;
  }catch(e){}
  return { v:1, doneGroups:[], wrongPairs:[], wrongQ:[], examBest:0, examTimes:0, groupTries:{} };
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){} }

const $  = s => document.querySelector(s);
const page = $("#page");
const shuffle = a => a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");

/* ---------- 预计得分 ---------- */
function predict(){
  const gp = state.doneGroups.length / GROUPS.length;          // 学习进度
  const ex = state.examBest / EXAM.length;                     // 模考正确率
  let p = 20 + gp*26 + ex*22;
  return Math.max(20, Math.min(88, Math.round(p)));
}

/* ---------- 错题红点 ---------- */
function refreshDot(){
  const n = state.wrongPairs.length + state.wrongQ.length;
  const d = $("#wdot");
  d.textContent = n>99 ? "99+" : n;
  d.classList.toggle("on", n>0);
}

/* ============================================================
   首页
   ============================================================ */
function viewHome(){
  const done = state.doneGroups.length, all = GROUPS.length;
  const p = predict();
  const next = GROUPS.find(g=>!state.doneGroups.includes(g.id));

  page.innerHTML = `
  <div class="top">
    <div class="kicker">15040 · 习概</div>
    <h1>你只需要 62 分</h1>
    <div class="sub">这门课不考你懂不懂，考你记不记得住那几个固定说法。<br>会背的写上去就有分，不会的空着也不多扣。</div>
  </div>

  <div class="card">
    <div class="biglab">按你现在的进度，预计考试得分</div>
    <div class="big">${p} 分</div>
    <div class="muted" style="margin-top:6px">及格线 60 分。每学完一组、每做一次模考，这个数字都会往上走。</div>
  </div>

  <div class="card">
    <h2 style="margin-bottom:4px">62 分是怎么凑出来的</h2>
    <div class="muted" style="margin-bottom:12px">看懂这张图，心里就有底了。</div>
    <div class="scorebar">
      <div class="seg s1"><b>36 分</b><span>选择题·对 18 题</span></div>
      <div class="seg s2"><b>18 分</b><span>简答·各写一半</span></div>
      <div class="seg s3"><b>8 分</b><span>材料题</span></div>
      <div class="seg s4"><b>剩 38 分<br>不用要</b></div>
    </div>
    <div class="passline"><span>60 分及格线在这</span></div>
    <div class="muted" style="margin-top:4px">
      · 选择题 25 题，<b>允许你错 7 题</b><br>
      · 简答题 7 分拆成 3+2+2 给分，<b>每题写出两条就有 5 分</b><br>
      · 材料题第一段照抄材料，<b>接近 5 分白送</b>
    </div>
  </div>

  <div class="card">
    <h2 style="margin-bottom:4px">配对学习进度</h2>
    <div class="muted">把考点按「家族」认亲戚，比一道一道做题快得多。</div>
    <div class="prog"><i style="width:${done/all*100}%"></i></div>
    <div class="muted">已认全 <b style="color:var(--ok)">${done}</b> / ${all} 组</div>
    <button class="btn" id="go">${done===0 ? "从第一组开始" : (next ? "继续学：" + next.name : "全部学完了，去模考")}</button>
  </div>

  ${done>=6 ? `
  <div class="card">
    <h2 style="margin-bottom:4px">可以试试模拟考了</h2>
    <div class="muted">已经学完一半，去做 30 道题看看真实水平。${state.examTimes?`<br>历史最好成绩：<b style="color:var(--ok)">${state.examBest} / ${EXAM.length}</b>`:""}</div>
    <button class="btn ghost" id="goex">进入模拟考</button>
  </div>` : `
  <div class="card">
    <div class="muted">学完 6 组之后，模拟考会自动解锁。<br>现在先别急着做题——<b>先把亲戚认全，做题才有意义。</b></div>
  </div>`}

  <div class="end"><p>今天学一组就够了。</p>一组 5 到 8 对，大概 6 分钟。</div>`;

  $("#go").onclick = ()=> next ? openGroup(next.id) : go("exam");
  if($("#goex")) $("#goex").onclick = ()=> go("exam");
}

/* ============================================================
   配对学习 - 列表
   ============================================================ */
function viewLearn(){
  page.innerHTML = `
  <div class="top">
    <div class="kicker">配对学习</div>
    <h1>给答案找家</h1>
    <div class="sub">不做题。把左边的问法和右边的答案配成对。<br>配完你会发现——原来它们本来就是一家人。</div>
  </div>

  <div class="card">
    <h2 style="margin-bottom:6px">为什么这样练最省力</h2>
    <div class="muted" style="font-size:14.5px;color:var(--tx2)">
      做题是<span class="em">从题目找答案</span>，一道一道来，做完就忘。<br><br>
      这里是<span class="em">从答案认亲戚</span>：同一个答案，考试会换好几种问法来问你。你把这一家人认全，不管它下次换哪种问法，你都认得。<br><br>
      还能顺手治一个大毛病：<b>同一个考点，去年答案在 D，今年在 B</b>。背字母一定翻车，认亲戚就不会。
    </div>
  </div>

  <div class="glist">
    ${GROUPS.map(g=>{
      const d = state.doneGroups.includes(g.id);
      return `<div class="gitem ${d?"done":""}" data-id="${g.id}">
        <div class="gic">${d?"✓":g.icon}</div>
        <div class="gtx"><b>${g.name}</b><span>${g.pairs.length} 对 · ${d?"已认全":"未开始"}</span></div>
        <div class="gar">›</div>
      </div>`;
    }).join("")}
  </div>
  <div class="end"><p>一天一组，十二天认全。</p>不用赶，慢一点记得牢。</div>`;

  page.querySelectorAll(".gitem").forEach(n=>{
    n.onclick = ()=> openGroup(n.dataset.id);
  });
}

/* ============================================================
   配对学习 - 单组
   ============================================================ */
function openGroup(id){
  const g = GROUPS.find(x=>x.id===id);
  const L = g.pairs.map((p,i)=>({t:p[0],id:i}));
  const R = shuffle(g.pairs.map((p,i)=>({t:p[1],id:i})));

  page.innerHTML = `
  <div class="top">
    <div class="kicker">${g.icon} 第 ${GROUPS.indexOf(g)+1} 组 / ${GROUPS.length}</div>
    <h1>${g.name}</h1>
    <div class="sub">${g.why}</div>
  </div>

  <div class="card">
    <div class="hintbar"><b>提示：</b>${g.hint}</div>
    <div class="cols">
      <div class="col"><div class="ch">考试这样问</div>
        ${L.map(x=>`<div class="it l" data-id="${x.id}">${x.t}</div>`).join("")}</div>
      <div class="col"><div class="ch">答案在这</div>
        ${R.map(x=>`<div class="it r" data-id="${x.id}">${x.t}</div>`).join("")}</div>
    </div>
    <div class="msg" id="msg">点左边一个，再点右边配对的那个</div>
  </div>

  <div id="reveal" style="display:none">
    <div class="card">
      <div class="take"><em>你学到的</em>${g.take}</div>
      ${g.more? `<div class="fam"><div class="fh">顺手带走的</div>
        ${g.more.map(m=>`<div class="fr"><i>${m[0]}</i><span>${m[1]}</span></div>`).join("")}</div>`:""}
    </div>
    <div class="card">
      <div class="muted" id="scoreline"></div>
      <button class="btn" id="nextg"></button>
      <button class="btn ghost" id="redo">这一组再配一遍</button>
    </div>
  </div>`;

  let pick=null, got=0, err=0;
  const msg = $("#msg");
  const wrongSet = new Set();

  page.querySelectorAll(".it.l").forEach(n=>{
    n.onclick=()=>{
      if(n.classList.contains("ok"))return;
      page.querySelectorAll(".it.pick").forEach(m=>m.classList.remove("pick"));
      n.classList.add("pick"); pick=n;
      msg.className="msg"; msg.textContent="现在点右边它的搭档";
    };
  });

  page.querySelectorAll(".it.r").forEach(n=>{
    n.onclick=()=>{
      if(n.classList.contains("ok"))return;
      if(!pick){ msg.className="msg"; msg.textContent="先点左边一个"; return; }
      if(n.dataset.id===pick.dataset.id){
        n.classList.add("ok"); pick.classList.remove("pick"); pick.classList.add("ok");
        got++; pick=null;
        msg.className="msg";
        msg.innerHTML = got<g.pairs.length ? `<b>配对成功</b> · 还剩 ${g.pairs.length-got} 对` : "";
        if(got===g.pairs.length) finish();
      }else{
        err++; wrongSet.add(+pick.dataset.id);
        n.classList.add("bad"); setTimeout(()=>n.classList.remove("bad"),320);
        msg.className="msg err";
        msg.innerHTML = "<b>不是这个</b> · 再看看左边那句在问什么";
      }
    };
  });

  function finish(){
    // 记录错题
    wrongSet.forEach(i=>{
      const key = g.id+"-"+i;
      if(!state.wrongPairs.some(w=>w.k===key)){
        state.wrongPairs.push({k:key, g:g.id, gn:g.name, q:g.pairs[i][0], a:g.pairs[i][1]});
      }
    });
    if(!state.doneGroups.includes(g.id)) state.doneGroups.push(g.id);
    state.groupTries[g.id] = (state.groupTries[g.id]||0)+1;
    save(); refreshDot();

    const idx = GROUPS.indexOf(g), nxt = GROUPS[idx+1];
    $("#scoreline").innerHTML = err===0
      ? "<b style='color:var(--ok);font-size:16px'>一次全对，这一家人你认全了。</b><br>没有进错题本的内容。"
      : `中间试错 ${err} 次，很正常。<br>配错过的 ${wrongSet.size} 条已经进了<b>错题本</b>，过两天它会回来找你。`;

    const btn = $("#nextg");
    btn.textContent = nxt ? "下一组：" + nxt.name : "十二组全部认全，去模考";
    btn.onclick = ()=> nxt ? openGroup(nxt.id) : go("exam");
    $("#redo").onclick = ()=> openGroup(g.id);
    $("#reveal").style.display = "block";
    setTimeout(()=>$("#reveal").scrollIntoView({behavior:"smooth",block:"start"}),260);
  }
  window.scrollTo(0,0);
}

/* ============================================================
   错题本
   ============================================================ */
function viewWrong(){
  const n = state.wrongPairs.length + state.wrongQ.length;
  if(n===0){
    page.innerHTML = `
    <div class="top"><div class="kicker">错题本</div><h1>这里是空的</h1>
      <div class="sub">配错的词条、做错的题，都会自动跑到这里来。</div></div>
    <div class="blank"><div class="bi">◎</div>目前一条都没有。<br>去配对学习或者模拟考，<br>错过的东西会自己回来找你。</div>`;
    return;
  }
  page.innerHTML = `
  <div class="top">
    <div class="kicker">错题本</div>
    <h1>错过的都在这</h1>
    <div class="sub">一共 ${n} 条。看懂一条就点「记住了」，它会从这里消失。<br><span class="muted">别一次清完，每天清三五条就好。</span></div>
  </div>
  ${state.wrongPairs.map((w,i)=>`
    <div class="wcard" data-t="p" data-i="${i}">
      <div class="muted" style="margin-bottom:5px">${w.gn}</div>
      <div class="wq">${w.q}</div>
      <div class="wa">→ ${w.a}</div>
      <div class="wact">
        <button class="pri" data-act="ok">记住了</button>
        <button data-act="go">回去再配一遍</button>
      </div>
    </div>`).join("")}
  ${state.wrongQ.map((w,i)=>`
    <div class="wcard" data-t="q" data-i="${i}">
      <div class="muted" style="margin-bottom:5px">模拟考 · ${w.t}</div>
      <div class="wq">${w.s}</div>
      <div class="wa">正确答案：${w.a}<small>${w.e}</small></div>
      <div class="wact"><button class="pri" data-act="ok">记住了</button></div>
    </div>`).join("")}
  <div class="end"><p>错题清空的那天，你就稳了。</p></div>`;

  page.querySelectorAll(".wcard").forEach(c=>{
    c.querySelectorAll("button").forEach(b=>{
      b.onclick=()=>{
        const t=c.dataset.t, i=+c.dataset.i;
        if(b.dataset.act==="ok"){
          if(t==="p") state.wrongPairs.splice(i,1); else state.wrongQ.splice(i,1);
          save(); refreshDot(); viewWrong();
        }else{
          openGroup(state.wrongPairs[i].g); setTab("learn");
        }
      };
    });
  });
}

/* ============================================================
   模拟考
   ============================================================ */
function viewExam(){
  const done = state.doneGroups.length;
  if(done<6){
    page.innerHTML = `
    <div class="top"><div class="kicker">模拟考</div><h1>还没解锁</h1>
      <div class="sub">学完 6 组再来。现在做题只会打击信心，没有别的用。</div></div>
    <div class="card">
      <div class="muted">已学完 <b style="color:var(--ok)">${done}</b> / 6 组</div>
      <div class="prog"><i style="width:${Math.min(100,done/6*100)}%"></i></div>
      <button class="btn" id="gl">去配对学习</button>
    </div>`;
    $("#gl").onclick=()=>go("learn");
    return;
  }
  page.innerHTML = `
  <div class="top">
    <div class="kicker">模拟考</div>
    <h1>${EXAM.length} 道选择题</h1>
    <div class="sub">不限时，答完立刻看解析。<br>做错的会自动进错题本，不用你记。</div>
  </div>
  <div class="card">
    <div class="muted">
      真实考试是 25 题里对 18 题就够（36 分）。<br>
      这里 ${EXAM.length} 题，<b style="color:var(--ok)">对 ${Math.round(EXAM.length*0.72)} 题以上</b>就说明你的选择题已经过关了。
      ${state.examTimes?`<br><br>你考过 ${state.examTimes} 次，最好成绩 <b style="color:var(--ok)">${state.examBest} / ${EXAM.length}</b>`:""}
    </div>
    <button class="btn" id="start">开始</button>
  </div>`;
  $("#start").onclick=runExam;
}

function runExam(){
  const qs = shuffle(EXAM.slice());
  let i=0, right=0;
  const wrongs=[];

  function render(){
    const q = qs[i];
    const opts = shuffle(q.o.map((t,k)=>({t,k})));   // 选项每次打乱
    page.innerHTML = `
    <div class="top" style="padding-top:24px">
      <div class="qbar"><span>第 ${i+1} / ${qs.length} 题</span><span>已答对 ${right}</span></div>
      <div class="prog"><i style="width:${i/qs.length*100}%"></i></div>
    </div>
    <div class="card">
      <div style="font-size:17px;font-weight:650;line-height:1.7;margin-bottom:14px">${q.s}</div>
      <div id="ops">${opts.map((o,j)=>`<div class="opt" data-k="${o.k}"><s>${"ABCD"[j]}</s><span>${o.t}</span></div>`).join("")}</div>
      <div id="ex"></div>
    </div>`;
    let locked=false;
    page.querySelectorAll(".opt").forEach(n=>{
      n.onclick=()=>{
        if(locked)return; locked=true;
        const k=+n.dataset.k, ok=(k===q.a);
        page.querySelectorAll(".opt").forEach(m=>{
          const mk=+m.dataset.k;
          if(mk===q.a) m.classList.add("right");
          else if(mk===k) m.classList.add("wrong");
          else m.classList.add("dim");
        });
        if(ok) right++; else wrongs.push({s:q.s,a:q.o[q.a],e:q.e,t:q.t});
        $("#ex").innerHTML = `
          <div class="expl"><span class="tag">${q.t}</span><br>${q.e}</div>
          <button class="btn" id="nx">${i<qs.length-1?"下一题":"看结果"}</button>`;
        $("#nx").onclick=()=>{ i++; i<qs.length ? render() : finish(); };
        window.scrollTo({top:document.body.scrollHeight,behavior:"smooth"});
      };
    });
    window.scrollTo(0,0);
  }

  function finish(){
    state.examTimes++;
    if(right>state.examBest) state.examBest=right;
    wrongs.forEach(w=>{ if(!state.wrongQ.some(x=>x.s===w.s)) state.wrongQ.push(w); });
    save(); refreshDot();

    const pct = right/qs.length;
    const est = Math.round(pct*50*0.9);
    let msg;
    if(pct>=0.72) msg = `选择题这块你已经过关了。<br>照这个正确率，真实考试的选择题大概能拿 <b style="color:var(--ok)">${est} 分</b>——目标是 36 分。`;
    else if(pct>=0.5) msg = `一半以上答对了，方向是对的。<br>把错题本清一遍，再考一次，分数会明显往上跳。`;
    else msg = `这次先别看分数。<br>回去把配对学习没学完的组补上，那才是分数的来源。<b>第二遍的成绩才算数。</b>`;

    page.innerHTML = `
    <div class="top" style="text-align:center;padding-top:44px">
      <div class="biglab">本次成绩</div>
      <div class="big">${right} / ${qs.length}</div>
    </div>
    <div class="card"><div class="muted" style="font-size:15px;color:var(--tx2)">${msg}</div></div>
    ${wrongs.length?`<div class="card"><div class="muted">错的 ${wrongs.length} 题已经进了<b>错题本</b>，明天记得去清。</div></div>`:
      `<div class="card"><div class="muted"><b style="color:var(--ok)">全对。</b>没有新的错题。</div></div>`}
    <div class="card">
      <button class="btn" id="again">再考一次</button>
      <button class="btn ghost" id="back">回首页看预计得分</button>
    </div>`;
    $("#again").onclick=runExam;
    $("#back").onclick=()=>go("home");
  }
  render();
}

/* ============================================================
   路由
   ============================================================ */
const VIEWS = { home:viewHome, learn:viewLearn, wrong:viewWrong, exam:viewExam };
function setTab(v){
  document.querySelectorAll(".tabbar button").forEach(b=>b.classList.toggle("on", b.dataset.v===v));
}
function go(v){ setTab(v); VIEWS[v](); window.scrollTo(0,0); }

document.querySelectorAll(".tabbar button").forEach(b=>{
  b.onclick=()=>go(b.dataset.v);
});

refreshDot();
go("home");
