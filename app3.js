// ===== Laboratório da Maju — parte 3: leituras, perguntas, foco, domingo =====

// ----- LEITURAS -----
$("btnAddRead").onclick = function(){ $("readForm").classList.remove("hidden"); };
$("rCancel").onclick = function(){ $("readForm").classList.add("hidden"); };
$("rSave").onclick = function(){
  var title = $("rTitle").value.trim(); if (!title) { alert("Coloque o título."); return; }
  data.readings.push({id:uidGen(), kind:$("rKind").value, title:title, author:$("rAuthor").value.trim(),
    total:Math.max(1,+$("rTotal").value||1), read:0, goal:$("rGoal").value||"", tag:$("rTag").value.trim(), logs:[]});
  ["rTitle","rAuthor","rTotal","rGoal","rTag"].forEach(function(i){ $(i).value=""; });
  $("readForm").classList.add("hidden"); persist(); toast("📖 Leitura adicionada!");
};
function readCard(r){
  var pct = Math.min(100, Math.round(r.read/r.total*100));
  var st = pct>=100 ? '<span class="status ok">Concluído 🎉</span>' : '<span class="status">Lendo</span>';
  var goal = "";
  if (r.goal && pct<100) {
    var left = daysBetween(today(), r.goal), pagesLeft = r.total - r.read;
    goal = left>0 ? '<small>Meta '+br(r.goal)+' · ~'+Math.ceil(pagesLeft/left)+' pág/dia</small>' : '<small>Meta '+br(r.goal)+'</small>';
  }
  var last = (r.logs||[]).slice(-1)[0];
  return '<div class="card"><div class="row"><b>'+esc(r.title)+'</b>'+st+'</div>'
    + (r.author?'<small>'+esc(r.author)+'</small>':'') + (r.tag?' <span class="tag">'+esc(r.tag)+'</span>':'')
    + '<div class="bar"><div style="width:'+pct+'%"></div></div>'
    + '<div class="row"><small>'+r.read+'/'+r.total+' páginas</small>'+goal+'</div>'
    + (last && last.note ? '<small>📝 '+esc(last.note)+'</small>' : '')
    + '<div class="row"><button class="mini" data-ract="log" data-id="'+r.id+'">+ Registrar leitura</button><button class="mini sec2" data-ract="del" data-id="'+r.id+'">🗑️</button></div></div>';
}
function renderLeituras(){
  var books = data.readings.filter(function(r){ return r.kind==="livro"; });
  var arts = data.readings.filter(function(r){ return r.kind==="artigo"; });
  $("readBooks").innerHTML = books.map(readCard).join("") || '<small>Nenhum livro ainda 🐾</small>';
  $("readArticles").innerHTML = arts.map(readCard).join("") || '<small>Nenhum artigo ainda 🐾</small>';
  var ws = weekStart(0), month = today().slice(0,7), pagesWeek = 0;
  data.readings.forEach(function(r){ (r.logs||[]).forEach(function(l){ if (l.date>=ws) pagesWeek += l.pages; }); });
  var artsMonth = arts.filter(function(r){ return r.doneAt && r.doneAt.slice(0,7)===month; }).length;
  $("readSummary").innerHTML = '<div class="card"><div class="row"><span>📄 <b>'+pagesWeek+'</b> páginas nesta semana</span><span>✅ <b>'+artsMonth+'</b> artigos concluídos no mês</span></div></div>';
}
document.addEventListener("click", function(e){
  var el = e.target.closest("[data-ract]"); if (!el) return;
  var r = data.readings.find(function(x){ return x.id===el.getAttribute("data-id"); }); if (!r) return;
  if (el.getAttribute("data-ract")==="del") {
    if (confirm("Excluir \""+r.title+"\"?")) { data.readings = data.readings.filter(function(x){ return x!==r; }); persist(); }
    return;
  }
  var p = prompt("Quantas páginas você leu agora? (está em "+r.read+"/"+r.total+")"); if (!p) return;
  var pages = Math.max(0, parseInt(p,10)||0);
  var note = prompt("Alguma observação? (opcional)") || "";
  r.read = Math.min(r.total, r.read+pages);
  r.logs = r.logs || []; r.logs.push({date:today(), pages:pages, note:note});
  if (r.read>=r.total && !r.doneAt) { r.doneAt = today(); toast("🎉 Leitura concluída! Gatinho orgulhoso 😻"); }
  else toast("📖 Registrado! 😸");
  persist();
});

// ----- PERGUNTAS (Active Recall) -----
function renderPerguntas(){
  var sel = $("qFilter"), cur = sel.value;
  sel.innerHTML = '<option value="">Todos os materiais</option>' + data.materials.map(function(m){ return '<option value="'+m.id+'">'+esc(m.name)+'</option>'; }).join("");
  sel.value = cur;
  var qs = data.questions.filter(function(q){ return !sel.value || q.mat===sel.value; });
  $("qList").innerHTML = '<div class="card"><b>Banco de perguntas ('+qs.length+')</b>' + qs.map(function(q){
    return '<div class="qitem"><b>'+esc(q.q)+'</b><br><small>'+esc(matOf(q.mat).name)+'</small>'
      + (q.a?'<details><summary class="small">ver resposta</summary>'+esc(q.a)+'</details>':'')
      + ' <button class="mini sec2" data-qact="del" data-id="'+q.id+'">🗑️</button></div>';
  }).join("") + '</div>';
}
$("qFilter").onchange = renderPerguntas;
$("qAdd").onclick = function(){
  if (!data.materials.length) { alert("Adicione um material primeiro."); return; }
  var mat = $("qFilter").value || data.materials[0].id;
  var q = prompt("Pergunta ("+matOf(mat).name+"):"); if (!q) return;
  var a = prompt("Resposta (opcional):") || "";
  data.questions.push({id:uidGen(), mat:mat, q:q, a:a, created:today()}); persist();
};
$("qDraw").onclick = function(){
  var qs = data.questions.filter(function(q){ return !$("qFilter").value || q.mat===$("qFilter").value; });
  if (!qs.length) { $("qDrawn").innerHTML = '<small>Ainda não há perguntas 🐾</small>'; return; }
  var q = qs[Math.floor(Math.random()*qs.length)];
  $("qDrawn").innerHTML = '<div class="task"><b>🧠 '+esc(q.q)+'</b><br><small>Tente responder em voz alta (Feynman) antes de ver!</small>'
    + (q.a?'<details><summary class="small">mostrar resposta</summary>'+esc(q.a)+'</details>':'')+'</div>';
};
document.addEventListener("click", function(e){
  var el = e.target.closest("[data-qact]"); if (!el) return;
  if (confirm("Excluir pergunta?")) { var id=el.getAttribute("data-id"); data.questions = data.questions.filter(function(q){ return q.id!==id; }); persist(); }
});

// ----- FOCO (timer gradual) -----
var tState = {running:false, endAt:0, remaining:0, startedLen:0, iv:null};
function fmt(s){ s=Math.max(0,Math.round(s)); return pad(Math.floor(s/60))+":"+pad(s%60); }
function renderFoco(){
  var f = data.focus;
  if (!tState.running && !tState.remaining) $("timer").textContent = fmt(f.len*60);
  var sel = $("focusMat"), cur = sel.value;
  sel.innerHTML = '<option value="">Foco geral</option>' + data.materials.map(function(m){ return '<option value="'+m.id+'">'+esc(m.name)+'</option>'; }).join("");
  sel.value = cur;
  $("focusInfo").textContent = "Sessão atual: "+f.len+" min · "+f.full+"/3 sessões completas seguidas para subir +5 min";
  var last = f.sessions.slice(-12), max = Math.max.apply(null, last.map(function(s){ return s.min; }).concat([f.len,1]));
  $("focusChart").innerHTML = last.length ? last.map(function(s){
    return '<div class="b" style="height:'+Math.round(s.min/max*100)+'%;'+(s.full?'':'opacity:.45')+'"><span>'+s.min+'</span></div>';
  }).join("") : '<small>Suas sessões vão aparecer aqui 🐾</small>';
}
function tick(){
  var left = (tState.endAt - Date.now())/1000;
  $("timer").textContent = fmt(left);
  if (left <= 0) finishSession(true);
}
$("tStart").onclick = function(){
  if (tState.running) return;
  if (!tState.remaining) { tState.remaining = data.focus.len*60; tState.startedLen = data.focus.len; }
  tState.endAt = Date.now() + tState.remaining*1000; tState.running = true;
  tState.iv = setInterval(tick, 500);
  $("focusCat").textContent = "🐈"; $("focusCat").classList.add("running");
};
$("tPause").onclick = function(){
  if (!tState.running) return;
  clearInterval(tState.iv); tState.running=false;
  tState.remaining = Math.max(0,(tState.endAt-Date.now())/1000);
  $("focusCat").classList.remove("running");
};
$("tStop").onclick = function(){ if (tState.running || tState.remaining) finishSession(false); };
function finishSession(full){
  clearInterval(tState.iv);
  var f = data.focus, len = tState.startedLen || f.len;
  var leftSec = tState.running ? (tState.endAt-Date.now())/1000 : tState.remaining;
  var doneMin = full ? len : Math.floor((len*60 - Math.max(0,leftSec))/60);
  tState = {running:false, endAt:0, remaining:0, startedLen:0, iv:null};
  $("focusCat").classList.remove("running"); $("focusCat").textContent = "🐱";
  if (doneMin >= 1) f.sessions.push({date:today(), min:doneMin, full:full, mat:$("focusMat").value});
  if (full) {
    f.full++; f.early = 0;
    toast("😻 Sessão completa! "+len+" min de foco.");
    try { new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=").play(); } catch(e){}
    if (f.full >= 3) { f.full = 0; if (confirm("3 sessões completas seguidas! 🐱 Subir o timer para "+(f.len+5)+" min?")) f.len += 5; }
  } else {
    f.early++; f.full = 0;
    if (f.early >= 2 && f.len > 10) { f.early = 0; if (confirm("Tudo bem parar às vezes 😺 Quer voltar o timer para "+(f.len-5)+" min por enquanto?")) f.len -= 5; }
  }
  persist(); renderFoco();
}

// ----- DOMINGO (organização da semana) -----
function renderDomingo(){
  var ws = weekStart(parse(today()).getDay()===0 ? 0 : 0), we = addDays(ws,5);
  // no domingo, weekStart(0) ainda é a semana que está terminando
  var ts = data.tasks.filter(function(t){ return t.date>=ws && t.date<=we; });
  var done = ts.filter(function(t){ return t.done; }).length;
  var pend = data.tasks.filter(function(t){ return t.tag==="Pendente" && !t.done; });
  var reinf = data.tasks.filter(function(t){ return t.tag==="Reforçar"; });
  var focusMin = data.focus.sessions.filter(function(s){ return s.date>=ws; }).reduce(function(a,s){ return a+s.min; },0);
  var revs = data.reviews.filter(function(r){ return r.done && r.doneAt>=ws; }).length;
  var key = ws;
  var h = '<div class="card"><b>Semana de '+br(ws)+'</b>'
    + '<div class="row"><span>✅ '+done+'/'+ts.length+' tarefas</span><span>🔁 '+revs+' revisões</span><span>⏱️ '+focusMin+' min de foco</span><span>🔥 '+streakCount()+' dias</span></div>'
    + '<div class="bar"><div style="width:'+(ts.length?Math.round(done/ts.length*100):0)+'%"></div></div></div>';
  h += '<div class="card"><b>📌 Pendentes</b>' + (pend.length ? pend.map(function(t){ return '<div class="revitem">'+esc(taskLabel(t))+(t.note?' — <small>'+esc(t.note)+'</small>':'')+'</div>'; }).join("") : '<br><small>Nada pendente 😸</small>') + '</div>';
  h += '<div class="card"><b>💪 Para reforçar</b>' + (reinf.length ? reinf.map(function(t){ return '<div class="revitem">'+esc(taskLabel(t))+(t.note?' — <small>'+esc(t.note)+'</small>':'')+'</div>'; }).join("") : '<br><small>Nada marcado 🐾</small>') + '</div>';
  h += '<div class="card"><b>📝 Notas da semana</b><textarea id="weekNote" rows="4" placeholder="O que funcionou? O que muda na próxima semana?">'+esc(data.weekNotes[key]||"")+'</textarea>'
    + '<div class="row"><button id="btnReorg">🐱 Reorganizar atrasados</button></div></div>';
  $("sundaySummary").innerHTML = h;
  $("weekNote").onchange = function(){ data.weekNotes[key] = this.value; persist(); };
  $("btnReorg").onclick = function(){ if (reschedule()) { persist(); toast("😸 Tudo reorganizado!"); } else toast("Nada atrasado, tudo em dia 🐾"); };
}

// ----- ícone de app (tela inicial do celular) -----
(function(){
  var icon = "data:image/svg+xml,"+encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'><rect width='512' height='512' rx='110' fill='#0B1F4B'/><text x='256' y='350' font-size='300' text-anchor='middle'>🐱</text></svg>");
  var manifest = {name:"Laboratório da Maju", short_name:"Lab da Maju", start_url:location.href.split("#")[0], display:"standalone",
    background_color:"#0B1F4B", theme_color:"#0B1F4B", icons:[{src:icon, sizes:"512x512", type:"image/svg+xml", purpose:"any"}]};
  var link = document.createElement("link"); link.rel = "manifest";
  link.href = "data:application/manifest+json,"+encodeURIComponent(JSON.stringify(manifest));
  document.head.appendChild(link);
})();
