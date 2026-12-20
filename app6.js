// ===== Laboratório da Maju — parte 6: estrutura com aulas/duração, importar, capas, modo mínimo ajustável, foco (timer/cronômetro + recall + descanso), revisões ajustáveis =====

// ---------- ESTRUTURA ----------
function readDur(s){
  var m = String(s).match(/^(.*?)\s*(?:\||–|-|·)?\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\s*$/);
  if (m && (m[2] || m[3])) {
    var h = m[2] ? +m[2] : 0, mi = +m[3], se = +m[4];
    return {name: m[1].trim(), min: Math.max(1, Math.round(h*60 + mi + se/60))};
  }
  var k = String(s).match(/^(.*?)\s*(?:\||–|-|·)?\s*(?:(\d+)\s*h)?\s*(\d+)\s*min\.?\s*$/i);
  if (k && k[3]) return {name: k[1].trim(), min: (k[2] ? +k[2]*60 : 0) + +k[3]};
  return {name: String(s).trim(), min: 0};
}
function parseStruct(txt){
  var g = "", out = [];
  String(txt||"").split(/\r?\n/).forEach(function(l){
    l = l.trim(); if (!l) return;
    if (l.charAt(0) === "#") { g = l.replace(/^#+\s*/, ""); return; }
    var d = readDur(l);
    if (!d.name && d.min && out.length) { out[out.length-1].min = d.min; return; }
    if (!d.name) return;
    out.push({name:d.name, group:g, min:d.min});
  });
  return out;
}
function fmtDur(min){ return min ? " | " + Math.floor(min/60) + ":" + pad(min%60) + ":00" : ""; }
function structText(items){
  var g = null, s = [];
  (items||[]).forEach(function(it){
    if (it.group !== g) { g = it.group; s.push(g ? "# "+g : "#"); }
    s.push(it.name + fmtDur(it.min));
  });
  return s.join("\n");
}
function titleFor(m, t){
  if (!m || !m.items || !m.items.length) return "";
  var a = m.items.slice(t.from-1, t.to); if (!a.length) return "";
  var groups = [];
  a.forEach(function(x){ if (x.group && groups.indexOf(x.group) < 0) groups.push(x.group); });
  return (groups.length ? groups.join(" / ")+" · " : "") + a.map(function(x){ return x.name; }).join(" + ");
}
function hasDur(m){ return !!(m && m.items && m.items.some(function(x){ return x.min; })); }

var _buildTasks6 = buildTasks;
buildTasks = function(m, startUnit, startDate){
  if (!hasDur(m) && m.mode !== "deadline") { _buildTasks6(m, startUnit, startDate); return; }
  var f = 1 + (m.pract||0)/100;
  var list = m.items.slice(startUnit-1); if (!list.length) return;
  var dur = list.map(function(x){ return (x.min || m.minPerUnit || 10) * f; });
  var days = [], cur = [], sum = 0, budget;
  function push(){ if (cur.length) days.push(cur); cur = []; sum = 0; }
  if (m.mode === "perDay") {
    list.forEach(function(x,i){ cur.push(i); if (cur.length >= Math.max(1, m.value)) push(); });
  } else {
    if (m.mode === "minutes") budget = Math.max(5, m.value);
    else {
      var total = dur.reduce(function(a,b){ return a+b; }, 0);
      var nd = Math.max(1, workdays(firstWork(startDate), m.deadline || startDate).length - 2);
      budget = total / nd;
    }
    dur.forEach(function(d,i){
      if (cur.length && sum + d > budget * 1.1) push();
      cur.push(i); sum += d;
    });
  }
  push();
  var day = firstWork(startDate);
  days.forEach(function(g){
    var mins = g.reduce(function(a,i){ return a + dur[i]; }, 0);
    data.tasks.push({id:uidGen(), mat:m.id, date:day, from:startUnit+g[0], to:startUnit+g[g.length-1],
      min:Math.round(mins), done:false, doneAt:"", note:"", tag:""});
    day = nextWork(day);
  });
};

var sModel = [];
function modelFromItems(items){
  var out = [], cur = null;
  (items||[]).forEach(function(it){
    var g = it.group || "";
    if (!cur || cur.name !== g) { cur = {name:g, secs:[]}; out.push(cur); }
    cur.secs.push({name:it.name, min:it.min||0});
  });
  return out;
}
function syncStruct(){
  var lines = [];
  sModel.forEach(function(c){
    var name = (c.name||"").trim();
    var secs = c.secs.filter(function(s){ return (s.name||"").trim(); });
    if (secs.length) {
      lines.push(name ? "# "+name : "#");
      secs.forEach(function(s){ lines.push(s.name.trim() + fmtDur(+s.min||0)); });
    } else if (name) { lines.push("#"); lines.push(name); }
  });
  $("fStruct").value = lines.join("\n");
  $("fStruct").oninput();
}
function renderBuilder(){
  var h = "";
  sModel.forEach(function(c, i){
    h += '<div class="sb-ch"><div class="sb-row">'
      + '<input data-b="ch" data-i="'+i+'" value="'+esc(c.name)+'" placeholder="Capítulo ou módulo (ex.: Módulo 2 Funções)">'
      + '<button type="button" class="mini sec2" data-b="delch" data-i="'+i+'" title="Excluir">🗑️</button></div>';
    c.secs.forEach(function(s, j){
      h += '<div class="sb-row sb-sec">↳ <input data-b="sec" data-i="'+i+'" data-j="'+j+'" value="'+esc(s.name)+'" placeholder="Seção ou aula">'
        + '<input class="sb-min" type="number" min="0" data-b="min" data-i="'+i+'" data-j="'+j+'" value="'+(s.min||"")+'" placeholder="min">'
        + '<button type="button" class="mini sec2" data-b="delsec" data-i="'+i+'" data-j="'+j+'" title="Excluir">✕</button></div>';
    });
    h += '<button type="button" class="mini sec2 sb-add" data-b="addsec" data-i="'+i+'">+ Seção / aula</button></div>';
  });
  h += '<div class="sb-row"><button type="button" class="mini" data-b="addch">+ Capítulo / módulo</button>'
    + '<button type="button" class="mini sec2" data-b="imp">📥 Importar texto</button></div>'
    + '<div id="sImp" class="hidden"><small>Cole aqui o texto que o Claude converteu:</small>'
    + '<textarea id="sImpTxt" rows="7" placeholder="# Módulo 1 Introdução\nAula 1 Boas-vindas | 3:20\nAula 2 Instalação | 12:05\n# Módulo 2 Funções\nAula 3 Funções básicas | 18:40"></textarea>'
    + '<div class="sb-row"><button type="button" class="mini" data-b="impok">Aplicar</button><button type="button" class="mini sec2" data-b="impx">Cancelar</button></div></div>';
  $("sBuilder").innerHTML = h;
}
function autoImp(){
  var box = $("sImp"); if (!box) return;
  if ($("fType").value === "curso" && !sModel.length) box.classList.remove("hidden");
  else if ($("fType").value !== "curso" && !$("sImpTxt").value.trim()) box.classList.add("hidden");
}

(function(){
  var st = document.createElement("style");
  st.textContent = ".card.book{display:flex;gap:12px;align-items:flex-start}"
    + ".cover{width:72px;height:108px;object-fit:cover;border-radius:6px;box-shadow:0 3px 10px rgba(0,0,0,.3);flex-shrink:0;cursor:pointer;background:#e8eefc}"
    + ".cover.ph{display:flex;align-items:center;justify-content:center;font-size:30px}"
    + ".bookbody{flex:1;min-width:0}"
    + ".sb-ch{border:1px solid #cdd8f5;border-radius:12px;padding:8px 10px;margin:6px 0;background:#f4f7ff}"
    + ".sb-row{display:flex;gap:6px;align-items:center;margin-top:4px}"
    + ".sb-row input{margin:3px 0}"
    + ".sb-sec{margin-left:16px;font-size:14px}"
    + ".sb-min{width:72px !important;flex-shrink:0}"
    + ".sb-add{margin:4px 0 0 16px}"
    + ".seg{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-bottom:6px}"
    + ".seg .fm{background:#e8eefc;color:#0B1F4B}.seg .fm.on{background:#0B1F4B;color:#fff}"
    + "#fzCard{border:3px solid transparent;transition:border-color .3s}"
    + "#fzCard.study{border-color:#0B1F4B}#fzCard.recall{border-color:#6a4bc4}#fzCard.rest{border-color:#2e8b6f}"
    + "#fzCard.recall .timer{color:#6a4bc4}#fzCard.rest .timer{color:#2e8b6f}"
    + "#fzPhase{font-weight:800;font-size:15px;margin-top:4px}"
    + "#fzWhat{font-weight:800;font-size:18px;margin:2px 0 8px}";
  document.head.appendChild(st);

  var fUnitsBox = $("fUnits").parentElement;
  var box = document.createElement("div");
  box.className = "fld full";
  box.style.gridColumn = "1/-1";
  box.innerHTML = '<label>Estrutura (opcional): capítulos ou módulos, com as seções ou aulas dentro. Em cursos, coloque os minutos de cada aula.</label>'
    + '<div id="sBuilder"></div>'
    + '<textarea id="fStruct" style="display:none"></textarea>'
    + '<small id="fStructInfo"></small>';
  fUnitsBox.parentElement.insertBefore(box, fUnitsBox);

  var ml = $("fMin").previousElementSibling;
  if (ml && ml.tagName === "LABEL") ml.textContent = "Minutos por unidade (opcional)";
  $("fMin").placeholder = "Deixe vazio se não souber";

  var o = document.createElement("option"); o.value = "seção"; o.textContent = "Seções";
  $("fUnitKind").appendChild(o);

  $("fStruct").oninput = function(){
    var it = parseStruct($("fStruct").value);
    if (it.length) {
      $("fUnits").value = it.length; $("fFirst").value = 1;
      var tot = it.reduce(function(a,x){ return a + (x.min||0); }, 0);
      $("fStructInfo").textContent = it.length + " itens" + (tot ? " · " + Math.floor(tot/60) + "h" + pad(tot%60) + " de vídeo" : "") + ": o app divide sozinho.";
    } else $("fStructInfo").textContent = "";
  };

  $("fType").addEventListener("change", function(){
    if ($("fType").value === "curso") $("fUnitKind").value = "aula";
    autoImp();
  });

  $("sBuilder").addEventListener("input", function(e){
    var el = e.target, b = el.getAttribute("data-b"); if (!b) return;
    var i = +el.getAttribute("data-i"), j = +el.getAttribute("data-j");
    if (b === "ch") sModel[i].name = el.value;
    if (b === "sec") sModel[i].secs[j].name = el.value;
    if (b === "min") sModel[i].secs[j].min = Math.max(0, +el.value || 0);
    syncStruct();
  });
  $("sBuilder").addEventListener("click", function(e){
    var el = e.target.closest("[data-b]"); if (!el || el.tagName === "INPUT" || el.tagName === "TEXTAREA") return;
    var b = el.getAttribute("data-b"), i = +el.getAttribute("data-i"), focusSel = null;
    if (b === "imp") { $("sImp").classList.toggle("hidden"); $("sImpTxt").focus(); return; }
    if (b === "impx") { $("sImpTxt").value = ""; $("sImp").classList.add("hidden"); return; }
    if (b === "impok") {
      var items = parseStruct($("sImpTxt").value);
      if (!items.length) { alert("Não encontrei aulas no texto 🐾"); return; }
      sModel = modelFromItems(items);
      if ($("fType").value === "curso") $("fUnitKind").value = "aula";
      renderBuilder(); syncStruct();
      toast("📥 " + items.length + " aulas importadas!");
      return;
    }
    if (b === "addch") { sModel.push({name:"", secs:[]}); focusSel = '[data-b="ch"][data-i="'+(sModel.length-1)+'"]'; }
    if (b === "addsec") { sModel[i].secs.push({name:"", min:0}); focusSel = '[data-b="sec"][data-i="'+i+'"][data-j="'+(sModel[i].secs.length-1)+'"]'; }
    if (b === "delch") { if ((sModel[i].secs.length || sModel[i].name) && !confirm("Excluir este capítulo e as seções dele?")) return; sModel.splice(i,1); }
    if (b === "delsec") sModel[i].secs.splice(+el.getAttribute("data-j"), 1);
    renderBuilder(); syncStruct();
    if (focusSel) { var f = $("sBuilder").querySelector(focusSel); if (f) f.focus(); }
  });
  sModel = []; renderBuilder();
})();

var _openForm6 = openForm;
openForm = function(m){
  _openForm6(m);
  $("fStruct").value = m && m.items ? structText(m.items) : "";
  sModel = modelFromItems(m && m.items ? m.items : []);
  renderBuilder();
  if (m && m.items && m.items.length) $("fStruct").oninput(); else $("fStructInfo").textContent = "";
  if (m && !m.minPerUnit) $("fMin").value = "";
  autoImp();
};

$("save").onclick = function(){
  var mode = $("fMode").value;
  var items = parseStruct($("fStruct").value);
  var minRaw = +$("fMin").value || 0;
  var durOk = hasDur({items:items});
  if (mode === "deadline" && !$("fDeadline").value) { alert("Coloque a data da prova/meta."); return; }
  if (mode === "minutes" && !minRaw && !durOk) { alert("Para dividir por minutos por dia, coloque a duração das aulas ou os minutos por unidade. Ou escolha 'Quantidade por dia'."); return; }
  var m = {
    id: editingId || uidGen(),
    name: $("fName").value.trim() || "Material",
    type: $("fType").value,
    unitLabel: $("fUnitKind").value,
    units: items.length || Math.max(1, +$("fUnits").value || 1),
    firstUnit: items.length ? 1 : Math.max(1, +$("fFirst").value || 1),
    minPerUnit: minRaw,
    pract: Math.max(0, +$("fPract").value || 0),
    mode: mode,
    value: Math.max(1, +$("fValue").value || 1),
    deadline: mode === "deadline" ? $("fDeadline").value : "",
    start: $("fStart").value || today(),
    items: items
  };
  var startUnit = m.firstUnit;
  if (editingId) {
    var done = data.tasks.filter(function(t){ return t.mat === m.id && t.done; });
    done.forEach(function(t){ if (t.to+1 > startUnit) startUnit = t.to+1; });
    data.tasks = data.tasks.filter(function(t){ return !(t.mat === m.id && !t.done); });
    data.materials = data.materials.map(function(x){ return x.id === m.id ? m : x; });
  } else {
    data.materials.push(m);
  }
  buildTasks(m, startUnit, editingId ? (m.start > today() ? m.start : today()) : m.start);
  data.tasks.forEach(function(t){ if (t.mat === m.id) t.title = titleFor(m, t); });
  editingId = null;
  $("form").classList.add("hidden");
  persist();
  toast("😸 Cronograma pronto!");
};

var _taskLabel6 = taskLabel;
taskLabel = function(t){
  var m = matOf(t.mat), ti = t.title || titleFor(m, t);
  return ti ? m.name+" · "+ti : _taskLabel6(t);
};

var _renderWeek6 = renderWeek;
renderWeek = function(){
  _renderWeek6();
  document.querySelectorAll('#week input[data-act="toggle"]').forEach(function(cb){
    var t = findTask(cb.getAttribute("data-id")); if (!t) return;
    var m = matOf(t.mat), box = cb.closest(".task"); if (!box) return;
    var sm = box.querySelector("small"); if (!sm) return;
    var ti = t.title || titleFor(m, t);
    var tm = (m.minPerUnit || hasDur(m)) ? " · ~"+t.min+" min" : "";
    if (ti) sm.textContent = ti + tm;
    else if (!m.minPerUnit) sm.textContent = (m.unitLabel||"")+" "+t.from+(t.to > t.from ? "–"+t.to : "");
  });
  var mins = minGoal();
  document.querySelectorAll("#week .note").forEach(function(n){
    if (/Modo mínimo/.test(n.textContent)) n.textContent = "😿➡️😸 Modo mínimo: " + mins + " min já contam!";
  });
};

// ---------- CAPAS DOS LIVROS ----------
var coverFetching = {};
function fetchCover(r){
  if (coverFetching[r.id]) return;
  coverFetching[r.id] = 1;
  var q = "intitle:" + encodeURIComponent(r.title) + (r.author ? "+inauthor:" + encodeURIComponent(r.author) : "");
  fetch("https://www.googleapis.com/books/v1/volumes?q=" + q + "&maxResults=10&printType=books")
    .then(function(res){ return res.json(); })
    .then(function(j){
      var url = "";
      (j.items || []).some(function(it){
        var il = it.volumeInfo && it.volumeInfo.imageLinks;
        if (il && (il.thumbnail || il.smallThumbnail)) {
          url = (il.thumbnail || il.smallThumbnail).replace("http://", "https://").replace("&edge=curl", "");
          return true;
        }
        return false;
      });
      var x = data.readings.find(function(y){ return y.id === r.id; });
      if (x) { x.cover = url || "none"; persist(); }
    })
    .catch(function(){ delete coverFetching[r.id]; });
}
var _readCard6 = readCard;
readCard = function(r){
  var html = _readCard6(r);
  if (r.kind !== "livro") return html;
  if (!r.cover) fetchCover(r);
  var img = (r.cover && r.cover !== "none")
    ? '<img class="cover" src="' + esc(r.cover) + '" alt="" data-cact="cover" data-id="' + r.id + '" title="Toque para trocar a capa">'
    : '<div class="cover ph" data-cact="cover" data-id="' + r.id + '" title="Toque para escolher a capa">📕</div>';
  return html.replace('<div class="card">', '<div class="card book">' + img + '<div class="bookbody">') + '</div>';
};
document.addEventListener("click", function(e){
  var el = e.target.closest("[data-cact]"); if (!el) return;
  var r = data.readings.find(function(x){ return x.id === el.getAttribute("data-id"); }); if (!r) return;
  var url = prompt("Cole o link de uma imagem da capa.\nOu deixe vazio e clique OK para buscar de novo automaticamente.", "");
  if (url === null) return;
  url = url.trim();
  if (url) { r.cover = url; persist(); toast("📕 Capa trocada!"); }
  else { r.cover = ""; delete coverFetching[r.id]; persist(); }
});

// ---------- MODO MÍNIMO AJUSTÁVEL ----------
function minGoal(){ return (data && +data.minMinutes) || 10; }
dayMinutes = function(d){
  var m = 0;
  data.tasks.forEach(function(t){ if (t.doneAt===d) m += t.min; });
  data.reviews.forEach(function(r){ if (r.doneAt===d) m += reviewMin(r); });
  data.focus.sessions.forEach(function(s){ if (s.date===d && !s.mat) m += s.min; });
  data.readings.forEach(function(r){ (r.logs||[]).forEach(function(l){ if (l.date===d) m += l.pages*2; }); });
  if (!m && data.minDays.indexOf(d)>=0) m = minGoal();
  return m;
};
(function(){
  var b = document.createElement("button");
  b.id = "btnMinCfg"; b.className = "sec"; b.type = "button";
  b.title = "Ajustar o tempo do modo mínimo"; b.textContent = "⚙️";
  $("btnMin").insertAdjacentElement("afterend", b);
  b.onclick = function(){
    var v = prompt("Quantos minutos contam no modo mínimo?", minGoal());
    if (v === null) return;
    v = Math.round(+v);
    if (!v || v < 1 || v > 300) { alert("Coloque um número entre 1 e 300 🐾"); return; }
    data.minMinutes = v; persist();
    toast("⚙️ Modo mínimo agora é de " + v + " min");
  };
})();
updateMinButton = function(){
  var on = data.minDays.indexOf(today()) >= 0, mins = minGoal();
  $("btnMin").textContent = on ? "😸 Modo mínimo ativo: " + mins + " min (clique para desfazer)" : "😿 Dia difícil? Modo mínimo (" + mins + " min)";
};
$("btnMin").onclick = function(){
  var d = today();
  if (parse(d).getDay()===0) { toast("Hoje é domingo, dia de descanso 😺"); return; }
  var i = data.minDays.indexOf(d);
  if (i >= 0) { data.minDays.splice(i,1); toast("Modo mínimo desativado 🐾"); }
  else { data.minDays.push(d); toast("😸 Modo mínimo ativado: " + minGoal() + " minutinhos e o dia está salvo!"); }
  persist();
};

// ---------- REVISÕES: espaçada ou até a prova, com intervalos ajustáveis ----------
function revCfg(){
  if (!data.revCfg) data.revCfg = {intervals:[1,3,7,15,30], cap:20};
  if (!data.revCfg.intervals || !data.revCfg.intervals.length) data.revCfg.intervals = [1,3,7,15,30];
  if (!data.revCfg.cap) data.revCfg.cap = 20;
  return data.revCfg;
}
function noSunday(d){ return parse(d).getDay()===0 ? addDays(d,-1) : d; }
scheduleReviews = function(t){
  var cfg = revCfg(), m = matOf(t.mat), base = today(), dates = [];
  var iv = cfg.intervals.slice().sort(function(a,b){ return a-b; });
  if (m.deadline && m.deadline > addDays(base, 2)) {
    var final = noSunday(addDays(m.deadline, -2)), span = daysBetween(base, final);
    var gaps = iv.slice(), last = gaps[gaps.length-1];
    while (last < span) { last *= 2; gaps.push(last); }
    gaps.forEach(function(k){ if (k < span - 1) dates.push(firstWork(addDays(base, k))); });
    dates.push(final);
  } else {
    iv.forEach(function(k){ dates.push(firstWork(addDays(base, k))); });
  }
  dates.filter(function(d, i){ return dates.indexOf(d) === i; }).forEach(function(d){
    data.reviews.push({id:uidGen(), task:t.id, mat:t.mat, label:taskLabel(t), due:d, done:false, doneAt:""});
  });
};
var _renderReviews6 = renderReviews;
renderReviews = function(){ REVIEW_CAP = revCfg().cap; _renderReviews6(); };
(function(){
  var b = document.createElement("button");
  b.id = "btnRevCfg"; b.className = "sec"; b.type = "button";
  b.title = "Ajustar revisões"; b.textContent = "🔁⚙️";
  $("btnMinCfg").insertAdjacentElement("afterend", b);
  b.onclick = function(){
    var cfg = revCfg();
    var v = prompt("Intervalos da revisão espaçada, em dias, separados por vírgula.\nCom data de prova, eles continuam crescendo até 2 dias antes da prova.", cfg.intervals.join(", "));
    if (v !== null) {
      var arr = v.split(/[,; ]+/).map(function(x){ return Math.round(+x); }).filter(function(x){ return x > 0 && x <= 365; });
      if (arr.length) cfg.intervals = arr.sort(function(a,b){ return a-b; });
      else alert("Não entendi os números 🐾 Ex.: 1, 3, 7, 15, 30");
    }
    var c = prompt("Máximo de minutos de revisão por dia:", cfg.cap);
    if (c !== null) { c = Math.round(+c); if (c >= 5 && c <= 240) cfg.cap = c; else alert("Coloque entre 5 e 240 🐾"); }
    persist(); toast("🔁 Revisões ajustadas! Valem para as próximas tarefas concluídas.");
  };
})();

function fcfg(){
  var f = data.focus;
  if (!f.len) f.len = 20;
  if (!f.recall) f.recall = 5;
  if (!f.rest) f.rest = 5;
  if (!f.restCrono) f.restCrono = 5;
  if (!f.mode) f.mode = "timer";
  if (!f.sessions) f.sessions = [];
  return f;
}
var fz = {phase:"idle", running:false, endAt:0, remaining:0, startAt:0, elapsed:0, studyMin:0, startedLen:0, iv:null};

function focusTargetName(v){
  if (!v) return "";
  if (v.indexOf("r:") === 0) { var r = data.readings.find(function(x){ return x.id === v.slice(2); }); return r ? "📖 " + r.title : ""; }
  var m = data.materials.find(function(x){ return x.id === v; }); return m ? (m.type === "curso" ? "💻 " : "📚 ") + m.name : "";
}

(function(){
  $("tab-foco").innerHTML =
    '<div class="card center" id="fzCard">'
    + '<div class="seg"><button class="fm" data-fm="timer">⏱️ Timer</button><button class="fm" data-fm="crono">⏲️ Cronômetro</button><button class="mini sec2" data-fz="cfg" title="Ajustar tempos">⚙️</button></div>'
    + '<div id="fzPhase"></div><div id="fzCat" class="cat big">🐱</div><div id="fzTime" class="timer">20:00</div>'
    + '<div id="fzWhat"></div>'
    + '<select id="fzMat"></select>'
    + '<div class="row centerrow"><button data-fz="start" id="fzStart">▶ Começar</button><button class="sec2" data-fz="pause">⏸ Pausar</button>'
    + '<button class="sec2" data-fz="next" id="fzNext">⏭️ Próxima</button><button class="sec2" data-fz="stop">⏹ Encerrar</button></div>'
    + '<p class="small" id="fzInfo"></p></div>'
    + '<div class="card"><b>Seu foco crescendo 📈</b><div id="focusChart" class="chart"></div></div>';

  $("tab-foco").addEventListener("click", function(e){
    var m = e.target.closest("[data-fm]");
    if (m) {
      if (fz.phase !== "idle") { toast("Termine o ciclo antes de trocar 🐾"); return; }
      fcfg().mode = m.getAttribute("data-fm"); persist(); fzRender(); return;
    }
    var b = e.target.closest("[data-fz]"); if (!b) return;
    var a = b.getAttribute("data-fz");
    if (a === "start") fzStart();
    if (a === "pause") fzPause();
    if (a === "next") fzAdvance();
    if (a === "stop") fzStop();
    if (a === "cfg") fzConfig();
  });
  $("fzMat").addEventListener("change", function(){
    fcfg().lastMat = this.value;
    $("fzWhat").textContent = focusTargetName(this.value);
    persist();
  });
})();

function fzCountdown(min){ fz.remaining = min*60; fz.endAt = Date.now() + fz.remaining*1000; fz.running = true; }
function fzTick(){ clearInterval(fz.iv); fz.iv = setInterval(fzShow, 500); }
function fzPing(msg){ toast(msg); try { if (navigator.vibrate) navigator.vibrate([200,100,200]); } catch(e){} }
function fzElapsedMs(){ return fz.elapsed + (fz.running ? Date.now() - fz.startAt : 0); }

function fzShow(){
  if (fz.phase === "idle") return;
  var s;
  if (fz.phase === "study" && fcfg().mode === "crono") s = fzElapsedMs()/1000;
  else {
    s = fz.running ? (fz.endAt - Date.now())/1000 : fz.remaining;
    if (s <= 0 && fz.running) { fzAdvance(); return; }
  }
  $("fzTime").textContent = fmt(s);
}

function fzRender(){
  var f = fcfg();
  document.querySelectorAll("#tab-foco .fm").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-fm") === f.mode); });
  var card = $("fzCard"); card.className = "card center " + (fz.phase === "idle" ? "" : fz.phase);
  var ph = {
    idle: f.mode === "timer"
      ? "Ciclo: " + f.len + " min de estudo · " + f.recall + " de recall · " + f.rest + " de descanso"
      : "Estude até sentir que parou de render · " + f.recall + " de recall · " + f.restCrono + " de descanso",
    study: "📚 Focando" + (fz.running ? "" : " (pausado)"),
    recall: "🧠 Active Recall: explique em voz alta o que você viu" + (fz.running ? "" : " (pausado)"),
    rest: "😴 Descanso" + (fz.running ? "" : " (pausado)")
  };
  $("fzPhase").textContent = ph[fz.phase];
  $("fzCat").textContent = fz.phase === "rest" ? "😺💤" : fz.phase === "recall" ? "🙀" : fz.phase === "study" ? "🐈" : "🐱";
  $("fzCat").classList.toggle("running", fz.running && fz.phase === "study");
  $("fzStart").textContent = fz.phase === "idle" ? "▶ Começar" : "▶ Continuar";
  $("fzNext").classList.toggle("hidden", fz.phase === "idle");
  $("fzNext").textContent = (fz.phase === "study" && f.mode === "crono") ? "✋ Parei de render" : "⏭️ Próxima";
  if (fz.phase === "idle") $("fzTime").textContent = f.mode === "timer" ? fmt(f.len*60) : "00:00";
  else fzShow();
  $("fzInfo").textContent = f.mode === "timer"
    ? "Timer de estudo: " + f.len + " min · " + (f.full||0) + "/3 sessões completas seguidas para subir +5 min"
    : "No cronômetro, o tempo conta para cima. Quando cansar, toque em ✋ Parei de render.";

  var sel = $("fzMat"), cur = sel.value || f.lastMat || "";
  var mats = data.materials.map(function(m){ return '<option value="'+m.id+'">'+(m.type==="curso"?"💻 ":"📚 ")+esc(m.name)+'</option>'; }).join("");
  var reads = data.readings.filter(function(r){ return r.read < r.total; }).map(function(r){ return '<option value="r:'+r.id+'">📖 '+esc(r.title)+'</option>'; }).join("");
  sel.innerHTML = '<option value="">Foco geral</option>'
    + (mats ? '<optgroup label="Estudos">' + mats + '</optgroup>' : '')
    + (reads ? '<optgroup label="Leituras">' + reads + '</optgroup>' : '');
  sel.value = cur; if (sel.value !== cur) sel.value = "";
  sel.disabled = fz.phase !== "idle";
  $("fzWhat").textContent = focusTargetName(sel.value);

  var last = f.sessions.slice(-12), max = Math.max.apply(null, last.map(function(s){ return s.min; }).concat([f.len,1]));
  $("focusChart").innerHTML = last.length ? last.map(function(s){
    return '<div class="b" title="'+esc(focusTargetName(s.mat) || "Foco geral")+'" style="height:'+Math.round(s.min/max*100)+'%;'+(s.full?'':'opacity:.45')+'"><span>'+s.min+'</span></div>';
  }).join("") : '<small>Suas sessões vão aparecer aqui 🐾</small>';
}
renderFoco = fzRender;

function fzStart(){
  var f = fcfg();
  if (fz.running) return;
  if (fz.phase === "idle") {
    fz.phase = "study";
    if (f.mode === "timer") { fz.startedLen = f.len; fzCountdown(f.len); }
    else { fz.elapsed = 0; fz.startAt = Date.now(); fz.running = true; }
  } else {
    if (fz.phase === "study" && f.mode === "crono") fz.startAt = Date.now();
    else fz.endAt = Date.now() + fz.remaining*1000;
    fz.running = true;
  }
  fzTick(); fzRender();
}
function fzPause(){
  if (!fz.running) return;
  if (fz.phase === "study" && fcfg().mode === "crono") fz.elapsed += Date.now() - fz.startAt;
  else fz.remaining = Math.max(0, (fz.endAt - Date.now())/1000);
  fz.running = false; clearInterval(fz.iv); fzRender();
}
function fzStudyResult(){
  var f = fcfg();
  if (f.mode === "crono") return {min: Math.round(fzElapsedMs()/60000), full: true};
  var rem = fz.running ? (fz.endAt - Date.now())/1000 : fz.remaining;
  var full = rem <= 1;
  return {min: full ? fz.startedLen : Math.floor((fz.startedLen*60 - Math.max(0, rem))/60), full: full};
}
function fzRecord(r){
  var f = fcfg();
  if (r.min >= 1) f.sessions.push({date:today(), min:r.min, full:r.full, mat:$("fzMat").value});
  if (f.mode === "timer") {
    if (r.full) {
      f.full = (f.full||0) + 1; f.early = 0;
      if (f.full >= 3) { f.full = 0; if (confirm("3 sessões completas seguidas! 🐱 Subir o estudo para " + (f.len+5) + " min?")) f.len += 5; }
    } else {
      f.early = (f.early||0) + 1; f.full = 0;
      if (f.early >= 2 && f.len > 10) { f.early = 0; if (confirm("Tudo bem parar às vezes 😺 Quer voltar o estudo para " + (f.len-5) + " min por enquanto?")) f.len -= 5; }
    }
  }
  persist();
}
function fzAdvance(){
  var f = fcfg();
  if (fz.phase === "study") {
    var r = fzStudyResult(); fz.studyMin = r.min; fzRecord(r);
    fz.phase = "recall"; fzCountdown(f.recall);
    fzPing("🧠 Hora do Active Recall: explique o que você viu!");
  } else if (fz.phase === "recall") {
    var rest = f.mode === "crono" ? f.restCrono : f.rest;
    fz.phase = "rest"; fzCountdown(rest);
    fzPing("😴 Descanso de " + rest + " min");
  } else if (fz.phase === "rest") {
    fzReset(); fzPing("😸 Ciclo completo! Bora mais um?"); fzRender(); return;
  } else return;
  fzTick(); fzRender();
}
function fzStop(){
  if (fz.phase === "idle") return;
  if (fz.phase === "study") fzRecord(fzStudyResult());
  fzReset(); fzRender();
}
function fzReset(){
  clearInterval(fz.iv);
  fz = {phase:"idle", running:false, endAt:0, remaining:0, startAt:0, elapsed:0, studyMin:0, startedLen:0, iv:null};
}
function fzConfig(){
  var f = fcfg();
  function ask(label, cur){
    var v = prompt(label, cur); if (v === null) return null;
    v = Math.round(+v);
    if (!v || v < 1 || v > 300) { alert("Coloque um número entre 1 e 300 🐾"); return null; }
    return v;
  }
  var v;
  if ((v = ask("Minutos de estudo no timer:", f.len)) !== null) f.len = v;
  if ((v = ask("Minutos de Active Recall:", f.recall)) !== null) f.recall = v;
  if ((v = ask("Minutos de descanso no timer:", f.rest)) !== null) f.rest = v;
  if ((v = ask("Minutos de descanso no cronômetro:", f.restCrono)) !== null) f.restCrono = v;
  persist(); fzRender(); toast("⚙️ Tempos ajustados!");
}

if (loaded) renderAll();

(function(){
function L(id, t){
var e = document.getElementById(id); if (!e) return;
var l = e.previousElementSibling;
if (l && l.tagName === "LABEL") l.textContent = t;
}
L("fName", "O que vou estudar");
L("fType", "Tipo");
L("fUnitKind", "Estudar por");
L("fUnits", "Total");
L("fFirst", "Começo na");
L("fMin", "Minutos em cada uma (opcional)");
L("fPract", "Tempo extra pra exercícios (%)");
L("fMode", "Como distribuir");
L("fDeadline", "Terminar até");
L("fStart", "Primeiro dia");
})();
