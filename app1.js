// ===== Laboratório da Maju — parte 1: base, login, materiais e cronograma =====
var firebaseConfig = {
  apiKey: "AIzaSyC8tygAAFeuuA9_-6eHm6pe_61GT6VUCHE",
  authDomain: "laboratorio-da-maju.firebaseapp.com",
  projectId: "laboratorio-da-maju",
  storageBucket: "laboratorio-da-maju.firebasestorage.app",
  messagingSenderId: "447353640438",
  appId: "1:447353640438:web:5def37c4b42eea473363d7"
};
firebase.initializeApp(firebaseConfig);
var auth = firebase.auth(), db = firebase.firestore();
var uid = null, weekOffset = 0, editingId = null, loaded = false;
var data = emptyData();

function emptyData(){
  return {materials:[], tasks:[], reviews:[], questions:[], readings:[], minDays:[],
          weekNotes:{}, focus:{len:20, full:0, early:0, sessions:[]}};
}
function $(id){ return document.getElementById(id); }
var DAYS = ["Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];
function pad(n){ return (n<10?"0":"")+n; }
function iso(d){ return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
function parse(s){ var p=String(s).split("-"); return new Date(+p[0], +p[1]-1, +p[2], 12); }
function br(s){ return (typeof s==="string"?parse(s):s).toLocaleDateString("pt-BR"); }
function today(){ return iso(new Date()); }
function addDays(s,n){ var d=parse(s); d.setDate(d.getDate()+n); return iso(d); }
function firstWork(s){ return parse(s).getDay()===0 ? addDays(s,1) : s; }
function nextWork(s){ return firstWork(addDays(s,1)); }
function daysBetween(a,b){ return Math.round((parse(b)-parse(a))/864e5); }
function esc(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function uidGen(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function workdays(from,to){ var out=[], d=from; while(d<=to){ if(parse(d).getDay()!==0) out.push(d); d=addDays(d,1);} return out; }
function weekStart(off){ var d=new Date(); d.setHours(12,0,0,0); var dow=d.getDay()||7; d.setDate(d.getDate()-dow+1+(off||0)*7); return iso(d); }

var toastTimer=null;
function toast(msg){ var t=$("toast"); t.textContent=msg; t.classList.remove("hidden"); clearTimeout(toastTimer); toastTimer=setTimeout(function(){t.classList.add("hidden");},2600); }

// ----- login -----
$("btnLogin").onclick = function(){
  auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(function(e){ alert("Erro no login: "+e.message); });
};
$("btnLogout").onclick = function(){ auth.signOut(); };
auth.onAuthStateChanged(function(u){
  uid = u ? u.uid : null;
  $("app").classList.toggle("hidden", !u);
  $("loggedOut").classList.toggle("hidden", !!u);
  $("btnLogin").classList.toggle("hidden", !!u);
  $("btnLogout").classList.toggle("hidden", !u);
  $("streak").classList.toggle("hidden", !u);
  if (!u) return;
  db.collection("usuarios").doc(uid).onSnapshot(function(s){
    var d = s.exists ? s.data() : {};
    var base = emptyData();
    for (var k in base) if (d[k] === undefined) d[k] = base[k];
    if (!d.focus.sessions) d.focus.sessions = [];
    data = d;
    if (!loaded) { loaded = true; if (reschedule()) { persist(); showMsg("🐱 Reorganizei as tarefas que ficaram para trás. Sem culpa, seguimos daqui!"); } }
    renderAll();
  }, function(e){ alert("Erro ao carregar: "+e.message); });
});
function persist(){ if(uid) db.collection("usuarios").doc(uid).set(data).catch(function(e){ alert("Erro ao salvar: "+e.message); }); }
function showMsg(t){ var m=$("msg"); m.textContent=t; m.classList.remove("hidden"); setTimeout(function(){m.classList.add("hidden");},9000); }

// ----- abas -----
document.querySelectorAll(".tab").forEach(function(b){
  b.onclick = function(){
    document.querySelectorAll(".tab").forEach(function(x){ x.classList.toggle("on", x===b); });
    ["estudos","leituras","perguntas","foco","domingo"].forEach(function(n){ $("tab-"+n).classList.toggle("hidden", n!==b.getAttribute("data-tab")); });
  };
});

// ----- cronograma -----
function minEach(m){ return m.minPerUnit*(1+(m.pract||0)/100); }
function buildTasks(m, startUnit, startDate){
  var remaining = m.firstUnit + m.units - startUnit;  // unidades que faltam
  if (remaining <= 0) return;
  var perDay;
  if (m.mode==="perDay") perDay = Math.max(1, m.value);
  else if (m.mode==="minutes") perDay = Math.max(1, Math.floor(m.value/minEach(m)));
  else {
    var days = workdays(firstWork(startDate), m.deadline || startDate);
    var study = Math.max(1, days.length - 2);
    perDay = Math.ceil(remaining/study);
  }
  var d = firstWork(startDate), u = startUnit;
  while (u < m.firstUnit + m.units) {
    var n = Math.min(perDay, m.firstUnit + m.units - u);
    data.tasks.push({id:uidGen(), mat:m.id, date:d, from:u, to:u+n-1, min:Math.round(n*minEach(m)), done:false, doneAt:"", note:"", tag:""});
    u += n; d = nextWork(d);
  }
}
// tarefas atrasadas: reorganiza a partir de hoje, sem julgamento
function reschedule(){
  var t = today(), changed = false;
  data.materials.forEach(function(m){
    var und = data.tasks.filter(function(x){ return x.mat===m.id && !x.done; }).sort(function(a,b){ return a.from-b.from; });
    if (!und.some(function(x){ return x.date < t; })) return;
    var d = firstWork(t);
    und.forEach(function(x){ x.date = d; d = nextWork(d); });
    changed = true;
  });
  return changed;
}

// ----- formulário de material -----
function setMode(){
  var mode=$("fMode").value;
  $("boxDeadline").classList.toggle("hidden", mode!=="deadline");
  $("boxValue").classList.toggle("hidden", mode==="deadline");
  $("lblValue").textContent = mode==="minutes" ? "Minutos por dia" : "Quantidade por dia";
}
$("fMode").onchange = setMode;
$("btnAdd").onclick = function(){ openForm(null); };
$("cancel").onclick = function(){ $("form").classList.add("hidden"); editingId=null; };

function openForm(m){
  editingId = m ? m.id : null;
  $("formTitle").textContent = m ? "Editar material" : "Novo material";
  $("fName").value = m ? m.name : "";
  $("fType").value = m ? m.type : "livro";
  $("fUnitKind").value = m && m.unitLabel ? m.unitLabel : "cap.";
  $("fUnits").value = m ? m.units : "";
  $("fFirst").value = m ? (m.firstUnit||1) : 1;
  $("fMin").value = m ? m.minPerUnit : "";
  $("fPract").value = m ? m.pract : 50;
  $("fMode").value = m ? m.mode : "perDay";
  $("fValue").value = m ? m.value : "";
  $("fDeadline").value = m ? (m.deadline||"") : "";
  $("fStart").value = today();
  setMode();
  $("form").classList.remove("hidden");
  $("form").scrollIntoView({behavior:"smooth"});
}

$("save").onclick = function(){
  var mode = $("fMode").value;
  if (mode==="deadline" && !$("fDeadline").value) { alert("Coloque a data da prova/meta."); return; }
  var m = {
    id: editingId || uidGen(),
    name: $("fName").value.trim() || "Material",
    type: $("fType").value,
    unitLabel: $("fUnitKind").value,
    units: Math.max(1, +$("fUnits").value || 1),
    firstUnit: Math.max(1, +$("fFirst").value || 1),
    minPerUnit: Math.max(1, +$("fMin").value || 30),
    pract: Math.max(0, +$("fPract").value || 0),
    mode: mode,
    value: Math.max(1, +$("fValue").value || 1),
    deadline: mode==="deadline" ? $("fDeadline").value : "",
    start: $("fStart").value || today()
  };
  var startUnit = m.firstUnit;
  if (editingId) {
    // mantém o que já foi feito, refaz só o que falta
    var done = data.tasks.filter(function(t){ return t.mat===m.id && t.done; });
    done.forEach(function(t){ if (t.to+1 > startUnit) startUnit = t.to+1; });
    data.tasks = data.tasks.filter(function(t){ return !(t.mat===m.id && !t.done); });
    data.materials = data.materials.map(function(x){ return x.id===m.id ? m : x; });
  } else {
    data.materials.push(m);
  }
  buildTasks(m, startUnit, editingId ? (m.start > today() ? m.start : today()) : m.start);
  editingId = null;
  $("form").classList.add("hidden");
  persist();
  toast("😸 Cronograma pronto!");
};

function deleteMaterial(id){
  var m = data.materials.find(function(x){ return x.id===id; });
  if (!m || !confirm("Excluir \""+m.name+"\" e todas as tarefas dele?")) return;
  data.materials = data.materials.filter(function(x){ return x.id!==id; });
  var ids = data.tasks.filter(function(t){ return t.mat===id; }).map(function(t){ return t.id; });
  data.tasks = data.tasks.filter(function(t){ return t.mat!==id; });
  data.reviews = data.reviews.filter(function(r){ return ids.indexOf(r.task)<0; });
  persist();
}
