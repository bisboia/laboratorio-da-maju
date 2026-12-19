// ===== Laboratório da Maju — parte 2: planner, revisões, modo mínimo, sequência =====
var REVIEW_CAP = 20; // minutos máximos de revisão por dia

function renderAll(){
  renderEstudos();
  if (typeof renderLeituras==="function") renderLeituras();
  if (typeof renderPerguntas==="function") renderPerguntas();
  if (typeof renderFoco==="function") renderFoco();
  if (typeof renderDomingo==="function") renderDomingo();
  renderStreak();
}
function matOf(id){ return data.materials.find(function(x){ return x.id===id; }) || {name:"(material)", unitLabel:""}; }
function taskLabel(t){ var m=matOf(t.mat); return m.name+" · "+(m.unitLabel||"")+" "+t.from+(t.to>t.from?"–"+t.to:""); }

// ----- materiais (progresso + contagem) -----
function materialStatus(m){
  var ts = data.tasks.filter(function(t){ return t.mat===m.id; });
  var ok = ts.filter(function(t){ return t.done; }).length;
  var pct = ts.length ? Math.round(ok/ts.length*100) : 0;
  var last = ts.filter(function(t){ return !t.done; }).map(function(t){ return t.date; }).sort().pop();
  var st = {pct:pct, cls:"ok", txt:"Em dia 🐾"};
  if (pct===100) st.txt = "Concluído 🎉";
  else if (m.deadline && last && last > addDays(m.deadline,-1)) { st.cls="warn"; st.txt="Apertado: que tal aumentar o ritmo?"; }
  var ahead = ts.filter(function(t){ return t.done && t.date > today(); }).length;
  if (ahead && pct<100) st.txt = "Adiantada ✨";
  return st;
}
function renderMaterials(){
  var h = "";
  data.materials.forEach(function(m){
    var st = materialStatus(m);
    var cd = "";
    if (m.deadline) { var dl = daysBetween(today(), m.deadline); cd = dl>=0 ? "⏳ Faltam "+dl+" dia"+(dl===1?"":"s")+" · "+br(m.deadline) : "Meta em "+br(m.deadline); }
    h += '<div class="card"><div class="row"><b>'+(m.type==="livro"?"📖 ":"💻 ")+esc(m.name)+'</b><span class="status '+st.cls+'">'+st.txt+'</span></div>'
      + '<div class="bar"><div style="width:'+st.pct+'%"></div></div>'
      + '<div class="row"><small>'+st.pct+'% · '+m.units+' '+esc(m.unitLabel||"")+'</small><small>'+cd+'</small></div>'
      + '<div class="row"><button class="mini sec2" data-act="editMat" data-id="'+m.id+'">✏️ Editar</button><button class="mini sec2" data-act="delMat" data-id="'+m.id+'">🗑️ Excluir</button></div></div>';
  });
  $("materials").innerHTML = h || '<div class="card center"><div class="cat">🐱</div><small>Adicione seu primeiro material para o gatinho montar seu cronograma.</small></div>';
}

// ----- revisões espaçadas com teto diário -----
function scheduleReviews(t){
  [1,3,7].forEach(function(k){
    data.reviews.push({id:uidGen(), task:t.id, mat:t.mat, label:taskLabel(t), due:firstWork(addDays(today(),k)), done:false, doneAt:""});
  });
}
function reviewMin(r){ var t=data.tasks.find(function(x){ return x.id===r.task; }); return t && t.tag==="Reforçar" ? 10 : 5; }
function todaysReviews(){
  var due = data.reviews.filter(function(r){ return !r.done && r.due <= today(); });
  due.sort(function(a,b){
    var ra = reviewMin(a)===10?0:1, rb = reviewMin(b)===10?0:1;
    return ra-rb || (a.due<b.due?-1:a.due>b.due?1:0);
  });
  var out=[], sum=0;
  due.forEach(function(r){ var mm=reviewMin(r); if (sum+mm<=REVIEW_CAP || !out.length){ out.push(r); sum+=mm; } });
  return {list:out, later:due.length-out.length, min:sum};
}
function renderReviews(){
  var tr = todaysReviews();
  var doneToday = data.reviews.filter(function(r){ return r.done && r.doneAt===today(); }).length;
  if (!tr.list.length && !doneToday) { $("reviews").innerHTML=""; return; }
  var h = '<div class="card"><div class="row"><b>🔁 Revisões de hoje</b><small>máx. '+REVIEW_CAP+' min · ~'+tr.min+' min</small></div>';
  tr.list.forEach(function(r){
    h += '<div class="revitem"><input type="checkbox" data-act="review" data-id="'+r.id+'"> <span>'+esc(r.label)+(reviewMin(r)===10?' <span class="tag on">Reforçar</span>':'')+'</span></div>';
  });
  if (!tr.list.length) h += '<small>Revisões de hoje feitas! 😸</small>';
  if (tr.later) h += '<small>'+tr.later+' revisão(ões) ficaram para os próximos dias, sem acumular.</small>';
  $("reviews").innerHTML = h+'</div>';
}

// ----- planner semanal -----
function renderWeek(){
  var base = weekStart(weekOffset);
  $("weekLabel").textContent = "Semana de "+br(base);
  var h = "";
  DAYS.forEach(function(name,i){
    var key = addDays(base,i);
    var ts = data.tasks.filter(function(t){ return t.date===key; });
    var minTot = ts.reduce(function(s,t){ return s+t.min; },0);
    h += '<div class="card day'+(key===today()?' today':'')+'"><h3><span>'+name+' <small>'+br(key)+'</small></span><small>'+(minTot?'~'+minTot+' min':'')+'</small></h3>';
    if (data.minDays.indexOf(key)>=0) h += '<div class="note" style="color:#fff">😿➡️😸 Modo mínimo: 10 min já contam!</div>';
    if (!ts.length) h += '<small>Livre 🐾</small>';
    ts.forEach(function(t){
      var m = matOf(t.mat);
      h += '<div class="task'+(t.done?' done':'')+'">'
        + '<label style="margin:0;font-weight:400"><input type="checkbox" data-act="toggle" data-id="'+t.id+'"'+(t.done?' checked':'')+'> <b>'+esc(m.name)+'</b></label>'
        + '<small>'+esc(m.unitLabel||"")+' '+t.from+(t.to>t.from?'–'+t.to:'')+' · ~'+t.min+' min</small><br>'
        + '<button class="tag'+(t.tag==="Pendente"?' on':'')+'" data-act="tag" data-v="Pendente" data-id="'+t.id+'">Pendente</button>'
        + '<button class="tag'+(t.tag==="Reforçar"?' on':'')+'" data-act="tag" data-v="Reforçar" data-id="'+t.id+'">Reforçar</button>'
        + '<button class="tag" data-act="addQ" data-id="'+t.id+'">❓ Pergunta</button>'
        + '<textarea placeholder="Observações" data-act="note" data-id="'+t.id+'">'+esc(t.note)+'</textarea></div>';
    });
    h += '</div>';
  });
  h += '<div class="card day"><h3>Domingo</h3><div class="cat">😺💤</div><small>Folga! Só a organização da semana na aba Domingo.</small></div>';
  $("week").innerHTML = h;
}
function renderEstudos(){ renderMaterials(); renderReviews(); renderWeek(); }

// ----- sequência (streak) -----
function activeDay(d){
  return data.tasks.some(function(t){ return t.doneAt===d; }) || data.minDays.indexOf(d)>=0
    || data.reviews.some(function(r){ return r.doneAt===d; })
    || data.focus.sessions.some(function(s){ return s.date===d; })
    || data.readings.some(function(r){ return (r.logs||[]).some(function(l){ return l.date===d; }); });
}
function streakCount(){
  var d = today(), n = 0;
  if (parse(d).getDay()===0 || !activeDay(d)) d = addDays(d,-1);
  for (var i=0;i<400;i++){
    if (parse(d).getDay()===0) { d = addDays(d,-1); continue; }
    if (!activeDay(d)) break;
    n++; d = addDays(d,-1);
  }
  return n;
}
function renderStreak(){ var n=streakCount(); $("streak").textContent = "🔥 "+n+" dia"+(n===1?"":"s"); }

// ----- ações -----
$("prev").onclick = function(){ weekOffset--; renderWeek(); };
$("next").onclick = function(){ weekOffset++; renderWeek(); };
$("btnMin").onclick = function(){
  var d = today();
  if (parse(d).getDay()===0) { toast("Hoje é domingo, dia de descanso 😺"); return; }
  if (data.minDays.indexOf(d)<0) data.minDays.push(d);
  persist(); toast("😸 Modo mínimo ativado: 10 minutinhos e o dia está salvo!");
};
function findTask(id){ return data.tasks.find(function(t){ return t.id===id; }); }

document.addEventListener("click", function(e){
  var el = e.target.closest("[data-act]"); if (!el) return;
  var act = el.getAttribute("data-act"), id = el.getAttribute("data-id");
  if (act==="editMat") { openForm(data.materials.find(function(x){ return x.id===id; })); return; }
  if (act==="delMat") { deleteMaterial(id); return; }
  if (act==="review") {
    var r = data.reviews.find(function(x){ return x.id===id; });
    if (r) { r.done=true; r.doneAt=today(); persist(); toast("🔁 Revisado! 😸"); }
    return;
  }
  var t = findTask(id);
  if (act==="toggle" && t) {
    t.done = el.checked; t.doneAt = t.done ? today() : "";
    data.reviews = data.reviews.filter(function(r){ return !(r.task===t.id && !r.done); });
    if (t.done) { scheduleReviews(t); toast("😸 Boa, Maju! Mais um passo."); }
    persist();
  }
  if (act==="tag" && t) { var v=el.getAttribute("data-v"); t.tag = t.tag===v ? "" : v; persist(); }
  if (act==="addQ" && t) {
    var q = prompt("Pergunta sobre "+taskLabel(t)+":"); if (!q) return;
    var a = prompt("Resposta (opcional, pode deixar em branco):") || "";
    data.questions.push({id:uidGen(), mat:t.mat, q:q, a:a, created:today()});
    persist(); toast("❓ Pergunta guardada no banco!");
  }
});
document.addEventListener("change", function(e){
  var el = e.target; if (el.getAttribute("data-act")!=="note") return;
  var t = findTask(el.getAttribute("data-id")); if (t) { t.note = el.value; persist(); }
});
