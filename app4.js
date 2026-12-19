// ===== Laboratório da Maju — parte 4: quadradinhos, fonte, colunas, modo mínimo, ícone de app =====
(function(){
  // troca o "modo app" antigo pelo arquivo manifest.json de verdade + ícone do gatinho
  document.querySelectorAll('link[rel="manifest"]').forEach(function(l){ l.remove(); });
  function addLink(rel, href, sizes){ var l=document.createElement("link"); l.rel=rel; l.href=href; if(sizes) l.sizes=sizes; document.head.appendChild(l); }
  addLink("manifest", "manifest.json");
  addLink("apple-touch-icon", "icon-192.png");
  document.querySelectorAll('link[rel="icon"]').forEach(function(l){ l.remove(); });
  addLink("icon", "icon-192.png", "192x192");

  // fonte Nunito
  var f = document.createElement("link");
  f.rel = "stylesheet";
  f.href = "https://fonts.googleapis.com/css2?family=Nunito:wght@500;600;700;800&display=swap";
  document.head.appendChild(f);

  var st = document.createElement("style");
  st.textContent =
    "*{font-family:'Nunito',system-ui,sans-serif !important}"
    + "body,p,small,span,label,input,select,textarea,div{font-weight:600}"
    + "h1,h3,b,.tab,button{font-weight:700}"
    + "h1{font-weight:800}"
    + "#form,#readForm{display:grid;grid-template-columns:repeat(3,1fr);gap:4px 12px;align-items:end}"
    + "#form .full,#readForm .full{grid-column:1/-1}"
    + "#form .fld label,#readForm .fld label{margin-top:2px}"
    + "@media(max-width:700px){#form,#readForm{grid-template-columns:repeat(2,1fr)}}"
    + "[data-act=addQ],[data-tab=perguntas],#tab-perguntas{display:none !important}"
    + ".heat{display:flex;gap:3px;overflow-x:auto;padding:6px 0}"
    + ".heat .col{display:flex;flex-direction:column;gap:3px}"
    + ".heat .sq{width:13px;height:13px;border-radius:3px;background:#e8eefc}"
    + ".heat .l1{background:#b9c8f0}.heat .l2{background:#7c96d8}.heat .l3{background:#3b5aa8}.heat .l4{background:#0B1F4B}"
    + ".heat .sun{opacity:.35}.heat .fut{visibility:hidden}"
    + ".legend{display:flex;gap:3px;align-items:center;font-size:11px}"
    + ".legend i{width:11px;height:11px;border-radius:3px;display:inline-block}";
  document.head.appendChild(st);

  ["form","readForm"].forEach(function(fid){
    var form = $(fid), kids = Array.prototype.slice.call(form.children), i = 0;
    while (i < kids.length) {
      var el = kids[i];
      if (el.tagName === "LABEL" && kids[i+1] && /INPUT|SELECT/.test(kids[i+1].tagName)) {
        var box = document.createElement("div"); box.className = "fld";
        form.insertBefore(box, el); box.appendChild(el); box.appendChild(kids[i+1]);
        i += 2; continue;
      }
      if (el.tagName === "B" || el.classList.contains("row")) el.classList.add("full");
      else if (el.tagName === "DIV") el.classList.add("fld");
      i++;
    }
  });
  var dl = $("boxDeadline").querySelector("small"); if (dl) dl.style.display = "block";

  var box = document.createElement("div");
  box.id = "habitCard";
  $("tab-estudos").insertBefore(box, $("tab-estudos").firstChild);
})();

function dayMinutes(d){
  var m = 0;
  data.tasks.forEach(function(t){ if (t.doneAt===d) m += t.min; });
  data.reviews.forEach(function(r){ if (r.doneAt===d) m += reviewMin(r); });
  data.focus.sessions.forEach(function(s){ if (s.date===d && !s.mat) m += s.min; });
  data.readings.forEach(function(r){ (r.logs||[]).forEach(function(l){ if (l.date===d) m += l.pages*2; }); });
  if (!m && data.minDays.indexOf(d)>=0) m = 10;
  return m;
}
function level(m){ return m<=0?0 : m<20?1 : m<60?2 : m<120?3 : 4; }

function renderHabits(){
  var weeks = window.innerWidth < 600 ? 17 : 30;
  var start = addDays(weekStart(0), -7*(weeks-1));
  var t = today(), h = "", total = 0, active = 0;
  for (var w=0; w<weeks; w++){
    h += '<div class="col">';
    for (var i=0; i<7; i++){
      var d = addDays(start, w*7+i);
      if (d > t) { h += '<div class="sq fut"></div>'; continue; }
      var m = dayMinutes(d); total += m; if (m>0) active++;
      h += '<div class="sq l'+level(m)+(i===6?' sun':'')+'" title="'+br(d)+': ~'+m+' min"></div>';
    }
    h += '</div>';
  }
  $("habitCard").innerHTML = '<div class="card"><div class="row"><b>🟦 Meus quadradinhos</b><small>'+active+' dias ativos · ~'+Math.round(total/60)+' h</small></div>'
    + '<div class="heat">'+h+'</div>'
    + '<div class="row"><small>Cada quadradinho é um dia (seg a dom, de cima para baixo).</small>'
    + '<span class="legend">menos <i style="background:#e8eefc"></i><i style="background:#b9c8f0"></i><i style="background:#7c96d8"></i><i style="background:#3b5aa8"></i><i style="background:#0B1F4B"></i> mais</span></div></div>';
}

function updateMinButton(){
  var on = data.minDays.indexOf(today()) >= 0;
  $("btnMin").textContent = on ? "😸 Modo mínimo ativo (clique para desfazer)" : "😿 Dia difícil? Modo mínimo";
}
$("btnMin").onclick = function(){
  var d = today();
  if (parse(d).getDay()===0) { toast("Hoje é domingo, dia de descanso 😺"); return; }
  var i = data.minDays.indexOf(d);
  if (i >= 0) { data.minDays.splice(i,1); toast("Modo mínimo desativado 🐾"); }
  else { data.minDays.push(d); toast("😸 Modo mínimo ativado: 10 minutinhos e o dia está salvo!"); }
  persist();
};

var _renderAllOld = renderAll;
renderAll = function(){ _renderAllOld(); renderHabits(); updateMinButton(); };
if (loaded) { renderHabits(); updateMinButton(); }
