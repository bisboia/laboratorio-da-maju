// ===== Laboratório da Maju — parte 6: capítulos/módulos, seções/aulas com duração, importar texto, capas =====

// ---------- ESTRUTURA ----------
// Formato de texto: "# Módulo" e, embaixo, uma aula por linha com a duração no fim (ex.: "Aula 1 Intro | 12:30").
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

// ----- cronograma usando a duração real das aulas -----
var _buildTasks6 = buildTasks;
buildTasks = function(m, startUnit, startDate){
  if (!hasDur(m)) { _buildTasks6(m, startUnit, startDate); return; }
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

// ----- editor com botões -----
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
// curso online: abre o importar sozinho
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
    + ".sb-add{margin:4px 0 0 16px}";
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

if (loaded) renderAll();
