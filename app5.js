// ===== Laboratório da Maju — parte 5: histórico de leituras com excluir =====
(function(){
  var st = document.createElement("style");
  st.textContent = ".logs{margin-top:6px;border-top:1px solid #e8eefc}"
    + ".logs summary{font-size:13px;cursor:pointer;padding:6px 0}"
    + ".logrow{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid #f0f3fc;font-size:13px}"
    + ".logrow .txt{flex:1}";
  document.head.appendChild(st);
})();

function recalcReading(r){
  var sum = (r.logs||[]).reduce(function(a,l){ return a + (l.pages||0); }, 0);
  r.read = Math.min(r.total, sum);
  if (r.read < r.total) r.doneAt = "";
  else if (!r.doneAt) r.doneAt = today();
}

readCard = function(r){
  var pct = Math.min(100, Math.round(r.read/r.total*100));
  var st = pct>=100 ? '<span class="status ok">Concluído 🎉</span>' : '<span class="status">Lendo</span>';
  var goal = "";
  if (r.goal && pct<100) {
    var left = daysBetween(today(), r.goal), pagesLeft = r.total - r.read;
    goal = left>0 ? '<small>Meta '+br(r.goal)+' · ~'+Math.ceil(pagesLeft/left)+' pág/dia</small>' : '<small>Meta '+br(r.goal)+'</small>';
  }
  var logs = r.logs || [], acc = 0, rows = "";
  logs.forEach(function(l, i){
    var from = acc + 1; acc += (l.pages||0);
    rows += '<div class="logrow"><span class="txt"><b>'+br(l.date)+'</b> · pág. '+from+'–'+acc+' ('+l.pages+')'
      + (l.note ? '<br>📝 '+esc(l.note) : '') + '</span>'
      + '<button class="mini sec2" data-lact="dellog" data-id="'+r.id+'" data-i="'+i+'">🗑️</button></div>';
  });
  var hist = logs.length
    ? '<details class="logs"><summary>📚 Histórico ('+logs.length+' registro'+(logs.length===1?'':'s')+')</summary>'+rows+'</details>'
    : '';
  return '<div class="card"><div class="row"><b>'+esc(r.title)+'</b>'+st+'</div>'
    + (r.author?'<small>'+esc(r.author)+'</small>':'') + (r.tag?' <span class="tag">'+esc(r.tag)+'</span>':'')
    + '<div class="bar"><div style="width:'+pct+'%"></div></div>'
    + '<div class="row"><small>'+r.read+'/'+r.total+' páginas</small>'+goal+'</div>'
    + hist
    + '<div class="row"><button class="mini" data-ract="log" data-id="'+r.id+'">+ Registrar leitura</button><button class="mini sec2" data-ract="del" data-id="'+r.id+'">🗑️</button></div></div>';
};

document.addEventListener("click", function(e){
  var el = e.target.closest("[data-lact]"); if (!el) return;
  var r = data.readings.find(function(x){ return x.id===el.getAttribute("data-id"); }); if (!r) return;
  var i = +el.getAttribute("data-i"), l = (r.logs||[])[i]; if (!l) return;
  if (!confirm("Excluir o registro de "+br(l.date)+" ("+l.pages+" páginas)?")) return;
  r.logs.splice(i, 1);
  recalcReading(r);
  persist();
  toast("Registro excluído 🐾");
});

if (loaded) renderLeituras();
