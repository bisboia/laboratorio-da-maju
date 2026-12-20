// ===== Laboratório da Maju — parte 6: capítulos/módulos com seções/aulas (com botões) + capas dos livros =====

// ---------- CAPÍTULOS / MÓDULOS ----------
function parseStruct(txt){
  var g = "", out = [];
  String(txt||"").split(/\r?\n/).forEach(function(l){
    l = l.trim(); if (!l) return;
    if (l.charAt(0) === "#") { g = l.replace(/^#+\s*/, ""); return; }
    out.push({name:l, group:g});
  });
  return out;
}
function structText(items){
  var g = null, s = [];
  (items||[]).forEach(function(it){
    if (it.group !== g) { g = it.group; s.push(g ? "# "+g : "#"); }
    s.push(it.name);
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

// ----- editor com botões -----
var sModel = []; // [{name:"Cap. 2", secs:["2A ...","2B ..."]}]
function modelFromItems(items){
  var out = [], cur = null;
  (items||[]).forEach(function(it){
    if (!it.group) { out.push({name:it.name, secs:[]}); cur = null; return; }
    if (!cur || cur.name !== it.group) { cur = {name:it.group, secs:[]}; out.push(cur); }
    cur.secs.push(it.name);
  });
  return out;
}
function syncStruct(){
  var lines = [];
  sModel.forEach(function(c){
    var name = (c.name||"").trim();
    var secs = c.secs.map(function(s){ return (s||"").trim(); }).filter(function(s){ return s; });
    if (secs.length) { lines.push(name ? "# "+name : "#"); secs.forEach(function(s){ lines.push(s); }); }
    else if (name) { lines.push("#"); lines.push(name); }
  });
  $("fStruct").value = lines.join("\n");
  $("fStruct").oninput();
}
function renderBuilder(){
  var h = "";
  sModel.forEach(function(c, i){
    h += '<div class="sb-ch"><div class="sb-row">'
      + '<input data-b="ch" data-i="'+i+'" value="'+esc(c.name)+'" placeholder="Capítulo ou módulo (ex.: Cap. 2 Primeira Lei)">'
      + '<button type="button" class="mini sec2" data-b="delch" data-i="'+i+'" title="Excluir capítulo">🗑️</button></div>';
    c.secs.forEach(function(s, j){
      h += '<div class="sb-row sb-sec">↳ <input data-b="sec" data-i="'+i+'" data-j="'+j+'" value="'+esc(s)+'" placeholder="Seção ou aula (ex.: 2A Energia interna)">'
        + '<button type="button" class="mini sec2" data-b="delsec" data-i="'+i+'" data-j="'+j+'" title="Excluir seção">✕</button></div>';
    });
    h += '<button type="button" class="mini sec2 sb-add" data-b="addsec" data-i="'+i+'">+ Seção / aula</button></div>';
  });
  h += '<button type="button" class="mini" data-b="addch">+ Capítulo / módulo</button>';
  $("sBuilder").innerHTML = h;
}

(function(){
  var st = document.createElement("style");
  st.textContent = ".card.book{display:flex;gap:12px;align-items:flex-start}"
    + ".cover{width:72px;height:108px;object-fit:cover;border-radius:6px;box-shadow:0 3px 10px rgba(0,0,0,.3);flex-shrink:0;cursor:pointer;background:#e8eefc}"
    + ".cover.ph{display:flex;align-items:center;justify-content:center;font-size:30px}"
    + ".bookbody{flex:1;min-width:0}"
    + ".sb-ch{border:1px solid #cdd8f5;border-radius:12px;padding:8px 10px;margin:6px 0;background:#f4f7ff}"
    + ".sb-row{display:flex;gap:6px;align-items:center}"
    + ".sb-row input{margin:3px 0}"
    + ".sb-sec{margin-left:16px;font-size:14px}"
    + ".sb-add{margin:4px 0 0 16px}";
  document.head.appendChild(st);

  var fUnitsBox = $("fUnits").parentElement;
  var box = document.createElement("div");
  box.className = "fld full";
  box.style.gridColumn = "1/-1";
  box.innerHTML = '<label>Estrutura (opcional): capítulos ou módulos, com as seções ou aulas dentro</label>'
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
    if (it.length) { $("fUnits").value = it.length; $("fFirst").value = 1; $("fStructInfo").textContent = it.length+" itens no total: o app divide sozinho."; }
    else $("fStructInfo").textContent = "";
  };

  $("sBuilder").addEventListener("input", function(e){
    var el = e.target, b = el.getAttribute("data-b"); if (!b) return;
    var i = +el.getAttribute("data-i");
    if (b === "ch") sModel[i].name = el.value;
    if (b === "sec") sModel[i].secs[+el.getAttribute("data-j")] = el.value;
    syncStruct();
  });
  $("sBuilder").addEventListener("click", function(e){
    var el = e.target.closest("[data-b]"); if (!el || el.tagName === "INPUT") return;
    var b = el.getAttribute("data-b"), i = +el.getAttribute("data-i"), focusSel = null;
    if (b === "addch") { sModel.push({name:"", secs:[]}); focusSel = '[data-b="ch"][data-i="'+(sModel.length-1)+'"]'; }
    if (b === "addsec") { sModel[i].secs.push(""); focusSel = '[data-b="sec"][data-i="'+i+'"][data-j="'+(sModel[i].secs.length-1)+'"]'; }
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
  $("fStructInfo").textContent = m && m.items && m.items.length ? m.items.length+" itens no total" : "";
  if (m && !m.minPerUnit) $("fMin").value = "";
};

$("save").onclick = function(){
  var mode = $("fMode").value;
  var items = parseStruct($("fStruct").value);
  var minRaw = +$("fMin").value || 0;
  if (mode === "deadline" && !$("fDeadline").value) { alert("Coloque a data da prova/meta."); return; }
  if (mode === "minutes" && !minRaw) { alert("Para dividir por minutos por dia, preencha os minutos por unidade. Ou escolha 'Quantidade por dia'."); return; }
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
    var tm = m.minPerUnit ? " · ~"+t.min+" min" : "";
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
