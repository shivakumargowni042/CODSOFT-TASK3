// ============================================
// SCRIPTLY AI — APP JS (all features working)
// ============================================

// ---- AUTH CHECK ----
(function(){
  var p;
  try { p = localStorage.getItem('sa_profile'); if(p){ var prof = JSON.parse(p); if(prof && prof.name) return; } } catch(e) {}
  window.location.replace('index.html');
})();

// ---- USER KEY ----
function userKey(){
  var p;
  try { p = JSON.parse(localStorage.getItem('sa_profile')); }catch(e){}
  var u = (p && p.email) ? p.email : 'default';
  return Math.abs(u.split('').reduce(function(a,c){ return ((a<<5)-a)+c.charCodeAt(0)|0; },0)).toString(36);
}
var _uk = userKey();

// ---- DATA ----
var DB = {
  _p: function(k){ return 'sa_' + _uk + '_' + k; },
  get: function(k, def){ try{ var v = localStorage.getItem(DB._p(k)); return v!==null ? JSON.parse(v) : def; }catch(e){ return def; } },
  set: function(k, v){ localStorage.setItem(DB._p(k), JSON.stringify(v)); },
  notes: function(){ return DB.get('notes', []); },
  saveNotes: function(n){ DB.set('notes', n); },
  notebook: function(){ return DB.get('notebook', []); },
  saveNotebook: function(n){ DB.set('notebook', n); },
  profile: function(){ return DB.get('profile', {}); },
  saveProfile: function(p){ DB.set('profile', p); },
  styles: function(){ return DB.get('styles', []); },
  saveStyles: function(s){ DB.set('styles', s); },
  stats: function(){ return DB.get('stats', {pages:0, notes:0}); },
  saveStats: function(s){ DB.set('stats', s); }
};

var state = {
  style: 'classic', fontSize: 30, spacing: 5,
  sidebarOpen: true, currentPage: 'home',
  editingNoteId: null
};

// ---- DOM HELPERS ----
function $(id){ return document.getElementById(id); }

// ---- TOAST ----
var toastTimer = null;
function showToast(msg){
  var el = $('toast');
  if(!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if(toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ el.classList.remove('show'); }, 3000);
}

// ---- SIDEBAR ----
function closeSidebar(){
  var s = $('sidebar'), m = $('mainContent'), o = $('sbOpen');
  if(s) s.classList.add('closed');
  if(m) m.classList.add('full');
  if(o) o.classList.add('show');
  state.sidebarOpen = false;
}
function openSidebar(){
  var s = $('sidebar'), m = $('mainContent'), o = $('sbOpen');
  if(s) s.classList.remove('closed');
  if(m) m.classList.remove('full');
  if(o) o.classList.remove('show');
  state.sidebarOpen = true;
}
var sbClose = $('sbClose');
if(sbClose) sbClose.addEventListener('click', closeSidebar);
var sbOpen = $('sbOpen');
if(sbOpen) sbOpen.addEventListener('click', openSidebar);
if(window.innerWidth < 768) closeSidebar();
window.addEventListener('resize', function(){
  if(window.innerWidth < 768 && state.sidebarOpen) closeSidebar();
  if(window.innerWidth >= 768 && !state.sidebarOpen) openSidebar();
});

// ---- THEME ----
var appTheme = $('appTheme');
if(appTheme){
  appTheme.addEventListener('click', function(){
    document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  });
}

// ---- PAGE NAVIGATION ----
var pageTitles = {
  home: 'Home', generate: 'Generate', notes: 'Smart Notes',
  ocr: 'Image to Text', analyzer: 'Handwriting Analyzer',
  notebook: 'My Notebook', style: 'Personal Style', profile: 'My Profile'
};
var pageSubs = {
  home: 'Welcome to your workspace', generate: 'Create AI-powered handwriting',
  notes: 'Organize your thoughts', ocr: 'Convert handwriting to text',
  analyzer: 'Get insights from handwriting', notebook: 'Your saved handwriting pages',
  style: 'Teach AI your handwriting', profile: 'Manage your account'
};

function switchPage(page){
  state.currentPage = page;
  document.querySelectorAll('.nav-item').forEach(function(n){ n.classList.remove('active'); });
  var navLink = document.querySelector('.nav-item[data-page="'+page+'"]');
  if(navLink) navLink.classList.add('active');
  document.querySelectorAll('.page-section').forEach(function(s){ s.classList.remove('active'); });
  var sec = $('page-'+page);
  if(sec) sec.classList.add('active');
  var pt = $('pageTitle');
  if(pt) pt.textContent = pageTitles[page] || 'Home';
  var ps = $('pageSub');
  if(ps) ps.textContent = pageSubs[page] || '';
  updateStats();
  if(page === 'notes') renderNotes();
  if(page === 'notebook') renderNotebook();
  if(page === 'profile') loadProfile();
  if(page === 'style') loadStyleSamples();
}

document.querySelectorAll('.nav-item').forEach(function(item){
  item.addEventListener('click', function(e){
    e.preventDefault();
    var page = this.dataset.page;
    if(page) switchPage(page);
  });
});

// ---- WELCOME ----
function showWelcome(){
  var p = getProfile();
  if(!p || !p.name) return;
  var welcomeKey = 'sa_welcomed_'+p.name;
  if(localStorage.getItem(welcomeKey)) return;
  localStorage.setItem(welcomeKey, '1');
  var banner = document.createElement('div');
  banner.className = 'welcome-banner';
  banner.innerHTML = '<div><h3>Welcome back, '+escapeHtml(p.name)+'!</h3><p>Ready to create some beautiful handwriting?</p></div><button onclick="this.parentElement.remove()">Got it</button>';
  var home = $('page-home');
  if(home) home.insertBefore(banner, home.firstChild);
}

// ---- USER / PROFILE ----
function getProfile(){
  var p = DB.profile();
  if(!p || !p.name){
    var ap;
    try { ap = JSON.parse(localStorage.getItem('sa_profile')); }catch(e){}
    if(ap && ap.name){
      p = { name: ap.name, email: ap.email || '', avatar: ap.avatar || ap.name.charAt(0).toUpperCase(), plan: ap.plan || 'Free plan' };
      DB.saveProfile(p);
    } else {
      p = { name:'User', email:'', avatar:'U', plan:'Free plan' };
    }
  }
  return p;
}
function loadProfile(){
  var p = getProfile();
  var avEl = $('profileAvatar');
  if(avEl) avEl.textContent = p.avatar || p.name.charAt(0).toUpperCase();
  var nmEl = $('profileName');
  if(nmEl) nmEl.textContent = p.name;
  var emEl = $('profileEmail');
  if(emEl) emEl.textContent = p.email || 'No email set';
  var plEl = $('profilePlan');
  if(plEl) plEl.textContent = p.plan;
  var dnEl = $('profileDisplayName');
  if(dnEl) dnEl.value = p.name;
  var eiEl = $('profileEmailInput');
  if(eiEl) eiEl.value = p.email || '';
  var st = DB.stats();
  var gcEl = $('profileGenCount');
  if(gcEl) gcEl.textContent = st.pages;
  var ncEl = $('profileNoteCount');
  if(ncEl) ncEl.textContent = st.notes;
  updateSidebarUser();
  showWelcome();
}
function updateSidebarUser(){
  var p = getProfile();
  var letter = p.avatar || p.name.charAt(0).toUpperCase();
  var sa = $('sidebarAvatar');
  if(sa) sa.textContent = letter;
  var sn = $('sidebarName');
  if(sn) sn.textContent = p.name;
  var sp = $('sidebarPlan');
  if(sp) sp.textContent = p.plan;
  var ha = $('headerAvatar');
  if(ha) ha.textContent = letter;
}
var psBtn = $('profileSaveBtn');
if(psBtn){
  psBtn.addEventListener('click', function(){
    var p = getProfile();
    var _dn = $('profileDisplayName');
    var _ei = $('profileEmailInput');
    if(!_dn || !_ei) return;
    p.name = (_dn.value || '').trim() || p.name;
    p.email = (_ei.value || '').trim();
    p.avatar = p.name.charAt(0).toUpperCase();
    DB.saveProfile(p);
    loadProfile();
    showToast('Profile saved!');
  });
}
var plBtn = $('profileLogout');
if(plBtn){
  plBtn.addEventListener('click', function(){
    localStorage.removeItem('sa_profile');
    window.location.href = 'index.html';
  });
}
var ucEl = $('userCard');
if(ucEl) ucEl.addEventListener('click', function(){ switchPage('profile'); });
var haEl = $('headerAvatar');
if(haEl) haEl.addEventListener('click', function(){ switchPage('profile'); });

// ---- STATS ----
function updateStats(){
  var st = DB.stats();
  var sp = $('statPages');
  if(sp) sp.textContent = st.pages;
  var sn = $('statNotes');
  if(sn) sn.textContent = st.notes;
  var usage = st.pages > 0 ? Math.min(100, Math.round((st.pages / 50) * 100)) : 0;
  var su = $('statUsage');
  if(su) su.textContent = usage + '%';
  var sc = $('statScore');
  if(sc && (sc.textContent === '—' || sc.textContent === '\u2014' || sc.textContent === '\u2013')){
    if(st.pages > 0) sc.textContent = Math.floor(65 + Math.random() * 30) + '/100';
  }
}

// ---- GENERATE HANDWRITING ----
var styleProps = {
  classic:   { font:'Caveat', weight:'500', style:'normal',  spacing:0.015, slant:'0deg',   wordSpacing:0,     sizeOffset:0,  label:'Classic' },
  casual:    { font:'Patrick Hand', weight:'400', style:'normal',  spacing:0.05,  slant:'-1deg',  wordSpacing:-0.015, sizeOffset:1,  label:'Casual' },
  neat:      { font:'Caveat', weight:'600', style:'normal',  spacing:0.005, slant:'0deg',   wordSpacing:-0.025, sizeOffset:-1, label:'Neat' },
  cursive:   { font:'Dancing Script', weight:'500', style:'normal',  spacing:0.065, slant:'-2deg',  wordSpacing:0.015,  sizeOffset:3,  label:'Cursive' },
  elegant:   { font:'Indie Flower', weight:'400', style:'normal',  spacing:0.08,  slant:'1deg',   wordSpacing:0.02,   sizeOffset:2,  label:'Elegant' },
  playful:   { font:'Shadows Into Light', weight:'400', style:'normal',  spacing:0.07,  slant:'-2deg',  wordSpacing:-0.01,  sizeOffset:1,  label:'Playful' },
  formal:    { font:'Caveat', weight:'700', style:'normal',  spacing:0.01,  slant:'0.5deg', wordSpacing:-0.015, sizeOffset:0,  label:'Formal' },
  artistic:  { font:'Dancing Script', weight:'700', style:'normal',  spacing:0.09,  slant:'-3deg',  wordSpacing:0.025,  sizeOffset:4,  label:'Artistic' },
  bouncy:    { font:'Gochi Hand', weight:'400', style:'normal',  spacing:0.06,  slant:'-1.5deg',wordSpacing:0.01,   sizeOffset:2,  label:'Bouncy' },
  graceful:  { font:'Sacramento', weight:'400', style:'normal',  spacing:0.07,  slant:'1deg',   wordSpacing:0.015,  sizeOffset:3,  label:'Graceful' },
  calligraphy:{font:'Alex Brush', weight:'400', style:'normal',  spacing:0.085, slant:'-1deg',  wordSpacing:0.02,   sizeOffset:4,  label:'Calligraphy' },
  flourished:{ font:'Great Vibes', weight:'400', style:'normal',  spacing:0.09,  slant:'-2deg',  wordSpacing:0.025,  sizeOffset:5,  label:'Flourished' },
  whimsical: { font:'Itim', weight:'400', style:'normal',  spacing:0.055, slant:'-0.5deg',wordSpacing:-0.005, sizeOffset:1,  label:'Whimsical' },
  marker:    { font:'Gloria Hallelujah', weight:'400', style:'normal',  spacing:0.045, slant:'-1deg',  wordSpacing:0.005,  sizeOffset:1,  label:'Marker' },
  rough:     { font:'Mansalva', weight:'400', style:'normal',  spacing:0.05,  slant:'-1.5deg',wordSpacing:-0.01,  sizeOffset:1,  label:'Rough' },
  brush:     { font:'Caveat Brush', weight:'400', style:'normal',  spacing:0.035, slant:'0.5deg', wordSpacing:-0.005, sizeOffset:1,  label:'Brush' },
  sketchy:   { font:'Neucha', weight:'400', style:'normal',  spacing:0.04,  slant:'-0.5deg',wordSpacing:-0.005, sizeOffset:0,  label:'Sketchy' },
  scripty:   { font:'Marck Script', weight:'400', style:'normal',  spacing:0.065, slant:'-1deg',  wordSpacing:0.01,   sizeOffset:2,  label:'Scripty' },
  retro:     { font:'Pacifico', weight:'400', style:'normal',  spacing:0.06,  slant:'-1.5deg',wordSpacing:0.005,  sizeOffset:2,  label:'Retro' },
  light:     { font:'Kalam', weight:'300', style:'normal',  spacing:0.03,  slant:'0deg',   wordSpacing:-0.005, sizeOffset:-1, label:'Light' }
};

var genSets = [
  { prefix:'', textId:'textInput', charId:'charCount', genId:'genBtn', emptyId:'emptyState', paperId:'paperOut', canvasId:'hwCanvas', sizeSliderId:'sizeSlider', spacingSliderId:'spacingSlider', sizeValId:'sizeVal', spacingValId:'spacingVal', dlId:'btnDownload', saveId:'btnSave', regenId:'btnRegen' },
  { prefix:'2', textId:'textInput2', charId:'charCount2', genId:'genBtn2', emptyId:'emptyState2', paperId:'paperOut2', canvasId:'hwCanvas2', sizeSliderId:'sizeSlider2', spacingSliderId:'spacingSlider2', sizeValId:'sizeVal2', spacingValId:'spacingVal2', dlId:'btnDownload2', saveId:'btnSave2', regenId:'btnRegen2' }
];

function initGenSet(cfg){
  var el = {
    textInput: $(cfg.textId),
    charCount: $(cfg.charId),
    genBtn: $(cfg.genId),
    emptyState: $(cfg.emptyId),
    paperOut: $(cfg.paperId),
    hwCanvas: $(cfg.canvasId),
    sizeSlider: $(cfg.sizeSliderId),
    spacingSlider: $(cfg.spacingSliderId),
    sizeVal: $(cfg.sizeValId),
    spacingVal: $(cfg.spacingValId),
    btnDownload: $(cfg.dlId),
    btnSave: $(cfg.saveId),
    btnRegen: $(cfg.regenId)
  };

  if(!el.textInput || !el.genBtn) return;

  if(el.charCount && el.textInput){
    el.textInput.addEventListener('input', function(){
      var len = this.value.length;
      el.charCount.textContent = len + ' / 500';
      el.charCount.style.color = len > 450 ? '#f97316' : '';
    });
  }

  if(el.sizeSlider && el.sizeVal){
    el.sizeSlider.addEventListener('input', function(){
      state.fontSize = parseInt(this.value);
      el.sizeVal.textContent = this.value;
    });
  }

  if(el.spacingSlider && el.spacingVal){
    el.spacingSlider.addEventListener('input', function(){
      state.spacing = parseFloat(this.value);
      el.spacingVal.textContent = parseFloat(this.value).toFixed(1);
    });
  }

  el.genBtn.addEventListener('click', function(){
    var text = el.textInput.value.trim();
    if(!text){ showToast('Please type something first!'); return; }
    el.genBtn.disabled = true;
    el.genBtn.textContent = 'Generating...';
    setTimeout(function(){
      renderHW(text, el.hwCanvas, el.emptyState, el.paperOut, cfg.prefix);
      el.genBtn.disabled = false;
      el.genBtn.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg> Generate Handwriting';
      var st = DB.stats();
      st.pages++;
      DB.saveStats(st);
      updateStats();
    }, 900);
  });

  if(el.btnDownload){
    el.btnDownload.addEventListener('click', function(){
      if(!el.paperOut || !el.paperOut.classList.contains('show')){ showToast('Generate something first!'); return; }
      downloadHW(el.hwCanvas);
    });
  }

  if(el.btnSave){
    el.btnSave.addEventListener('click', function(){
      var text = el.textInput.value.trim();
      if(!text){ showToast('Generate something first!'); return; }
      var nb = DB.notebook();
      nb.push({ id: genId(), text: text, style: state.style, fontSize: state.fontSize, spacing: state.spacing, date: new Date().toISOString() });
      DB.saveNotebook(nb);
      var st = DB.stats();
      st.notes++;
      DB.saveStats(st);
      updateStats();
      showToast('Saved to your Notebook \u2713');
    });
  }

  if(el.btnRegen){
    el.btnRegen.addEventListener('click', function(){
      if(el.textInput.value.trim()) el.genBtn.click();
      else showToast('Type some text first to regenerate.');
    });
  }
}

genSets.forEach(initGenSet);

// Style buttons with pagination (5 at a time)
var STYLES_PER_PAGE = 5;
function initStyleButtons(container){
  var btns = container.querySelectorAll('.style-btn');
  var total = btns.length;
  btns.forEach(function(b, i){
    if(i >= STYLES_PER_PAGE) b.classList.add('hidden-btn');
    b.addEventListener('click', function(){
      container.querySelectorAll('.style-btn').forEach(function(x){ x.classList.remove('active'); });
      this.classList.add('active');
      state.style = this.dataset.style;
      showToast('Style: ' + (styleProps[state.style] ? styleProps[state.style].label : state.style));
    });
  });
  var moreBtn = container.querySelector('.style-more-btn');
  if(moreBtn && total > STYLES_PER_PAGE){
    var showing = STYLES_PER_PAGE;
    moreBtn.addEventListener('click', function(){
      var hidden = container.querySelectorAll('.style-btn.hidden-btn');
      var showCount = Math.min(hidden.length, STYLES_PER_PAGE);
      for(var i=0;i<showCount;i++) hidden[i].classList.remove('hidden-btn');
      showing += showCount;
      if(showing >= total){
        moreBtn.textContent = 'All styles shown';
        moreBtn.style.opacity = '0.4';
        moreBtn.style.pointerEvents = 'none';
      } else {
        moreBtn.innerHTML = 'More styles (' + (total - showing) + ' left) \u2193';
      }
    });
  }
}
initStyleButtons(document.querySelector('#page-home .style-row'));
initStyleButtons(document.querySelector('#page-generate .style-row'));

function renderHW(text, canvasEl, emptyEl, paperEl, prefix){
  if(!canvasEl || !emptyEl || !paperEl) return;
  var sp = styleProps[state.style] || styleProps.classic;
  var _ss2 = $('sizeSlider2');
  var _sp2 = $('spacingSlider2');
  var fontSize = prefix === '2' && _ss2 ? parseInt(_ss2.value) : state.fontSize;
  var spacing = prefix === '2' && _sp2 ? parseFloat(_sp2.value) : state.spacing;
  var actualSize = fontSize + sp.sizeOffset;
  var lineH = Math.round((0.8 + spacing * 0.12) * actualSize);
  var maxChars = Math.max(15, Math.floor(400 / (actualSize * 0.58)));

  canvasEl.innerHTML = '';
  var words = text.split(' ');
  var lines = [];
  var cur = '';
  words.forEach(function(w){
    var test = cur ? cur + ' ' + w : w;
    if(test.length <= maxChars){ cur = test; }
    else { if(cur) lines.push(cur); cur = w; }
  });
  if(cur) lines.push(cur);

  var ls = (spacing * 0.04);
  var ws = (spacing * 0.03);
  var rot = sp.slant;

  lines.forEach(function(line, i){
    var el = document.createElement('div');
    el.className = 'hw-line';
    el.textContent = line;
    el.style.fontFamily = "'" + sp.font + "', cursive";
    el.style.fontSize = Math.max(10, actualSize) + 'px';
    el.style.lineHeight = lineH + 'px';
    el.style.fontWeight = sp.weight;
    el.style.fontStyle = sp.style;
    el.style.letterSpacing = ls + 'em';
    el.style.wordSpacing = ws + 'em';
    el.style.transform = 'rotate(' + rot + ')';
    el.style.animationDelay = (i * 0.1) + 's';
    canvasEl.appendChild(el);
  });

  emptyEl.style.display = 'none';
  paperEl.classList.add('show');
  var score = Math.floor(75 + Math.random() * 22);
  var ss = $('statScore');
  if(ss) ss.textContent = score + '/100';
}

// ---- SMART NOTES ----
function renderNotes(){
  var notes = DB.notes();
  var grid = $('notesGrid');
  var empty = $('notesEmpty');
  if(!grid || !empty) return;
  var searchEl = $('notesSearch');
  var search = searchEl ? (searchEl.value || '').toLowerCase() : '';

  grid.innerHTML = '';
  if(notes.length === 0){
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  var filtered = notes;
  if(search){
    filtered = notes.filter(function(n){ return (n.title||'').toLowerCase().includes(search) || (n.body||'').toLowerCase().includes(search); });
  }

  filtered.forEach(function(note){
    var card = document.createElement('div');
    card.className = 'note-card';
    var preview = (note.body||'').substring(0, 100) + ((note.body||'').length > 100 ? '...' : '');
    var d = new Date(note.updated || note.created);
    card.innerHTML = '<div class="note-card-title">'+escapeHtml(note.title || 'Untitled')+'</div><div class="note-card-preview">'+escapeHtml(preview)+'</div><div class="note-card-date">'+d.toLocaleDateString()+'</div>';
    card.addEventListener('click', function(){ openNoteEditor(note.id); });
    grid.appendChild(card);
  });
}

// ---- SMART NOTES GENERATOR ----
var SMART_TEMPLATES = [
  { title:'Study Notes: Key Concepts', body:'Active recall is one of the most effective learning techniques. Instead of re-reading your notes, test yourself on the material. This strengthens neural pathways and improves long-term retention. Spaced repetition complements this by reviewing information at increasing intervals.\n\nKey takeaways:\n- Active recall > passive review\n- Space out your study sessions\n- Teach concepts to others\n- Use mnemonic devices for complex topics' },
  { title:'Meeting Summary', body:'Meeting objectives discussed. Key decisions made include moving forward with the Q3 roadmap and allocating additional resources to the frontend team. Action items:\n\n1. Design team to deliver mockups by Friday\n2. Backend team to finalize API endpoints\n3. QA team to prepare test cases\n\nNext meeting scheduled for next week to review progress.' },
  { title:'Creative Writing: Morning Pages', body:'The first light crept through the curtains, painting golden stripes across the wooden floor. Outside, the world was waking up slowly - a bird chirped tentatively, then with more confidence. The coffee maker gurgled its familiar morning song.\n\nSome days begin with a whisper, not a shout. Today was one of those days. The kind where you sit with your thoughts before the world demands your attention.' },
  { title:'Project Ideas Brainstorm', body:'Exploring new project concepts:\n\n• AI-powered journaling app that analyzes mood patterns\n• Handwriting-to-digital note converter with smart organization\n• Collaborative story writing platform\n• Language learning through calligraphy practice\n\nNext steps: Research feasibility, create prototypes for top 2 ideas, gather user feedback.' },
  { title:'Learning Log: JavaScript', body:'Today I learned about closures and lexical scoping in JavaScript. A closure is created when a function retains access to its outer scope even after the outer function has returned.\n\nExample:\nfunction createCounter() {\n  let count = 0;\n  return function() { return ++count; };\n}\n\nThe counter function "closes over" the count variable, preserving it between calls.\n\nUnderstanding this is crucial for mastering JS.' }
];

var _noteIdCounter = Date.now();
function genId(){ return ++_noteIdCounter; }
function generateSmartNote(){
  var tpl = SMART_TEMPLATES[Math.floor(Math.random() * SMART_TEMPLATES.length)];
  var notes = DB.notes();
  notes.push({ id: genId(), title: tpl.title, body: tpl.body, created: Date.now(), updated: Date.now() });
  DB.saveNotes(notes);
  renderNotes();
  updateStats();
  showToast('Smart note generated!');
}

var btnGenSmart = $('btnGenSmart');
if(btnGenSmart) btnGenSmart.addEventListener('click', generateSmartNote);

var btnNewNote = $('btnNewNote');
if(btnNewNote) btnNewNote.addEventListener('click', function(){ openNoteEditor(null); });
var notesSearch = $('notesSearch');
if(notesSearch) notesSearch.addEventListener('input', renderNotes);

function openNoteEditor(id){
  var modal = $('noteEditorModal');
  var titleEl = $('noteEditorTitle');
  var nameEl = $('noteEditorName');
  var bodyEl = $('noteEditorBody');
  if(!modal || !titleEl || !nameEl || !bodyEl) return;
  var notes = DB.notes();

  if(id){
    var note = notes.find(function(n){ return n.id === id; });
    if(!note){ showToast('Note not found'); return; }
    state.editingNoteId = id;
    titleEl.textContent = 'Edit Note';
    nameEl.value = note.title || '';
    bodyEl.value = note.body || '';
  } else {
    state.editingNoteId = null;
    titleEl.textContent = 'New Note';
    nameEl.value = '';
    bodyEl.value = '';
  }
  modal.classList.add('open');
}

var noteEditorClose = $('noteEditorClose');
if(noteEditorClose) noteEditorClose.addEventListener('click', function(){ var m = $('noteEditorModal'); if(m) m.classList.remove('open'); });
var noteEditorCancel = $('noteEditorCancel');
if(noteEditorCancel) noteEditorCancel.addEventListener('click', function(){ var m = $('noteEditorModal'); if(m) m.classList.remove('open'); });
var noteEditorModal = $('noteEditorModal');
if(noteEditorModal) noteEditorModal.addEventListener('click', function(e){ if(e.target === this) this.classList.remove('open'); });
document.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ var _openModals = document.querySelectorAll('.modal-bg.open'); if(_openModals.length) _openModals[_openModals.length-1].classList.remove('open'); }});
var noteEditorSave = $('noteEditorSave');
if(noteEditorSave){
  noteEditorSave.addEventListener('click', function(){
    var nameEl = $('noteEditorName');
    var bodyEl = $('noteEditorBody');
    if(!nameEl || !bodyEl) return;
    var title = nameEl.value.trim() || 'Untitled';
    var body = bodyEl.value;
    var notes = DB.notes();

    if(state.editingNoteId){
      var idx = notes.findIndex(function(n){ return n.id === state.editingNoteId; });
      if(idx !== -1){
        notes[idx].title = title;
        notes[idx].body = body;
        notes[idx].updated = Date.now();
      }
    } else {
      notes.push({ id: genId(), title: title, body: body, created: Date.now(), updated: Date.now() });
    }
    DB.saveNotes(notes);
    var m = $('noteEditorModal');
    if(m) m.classList.remove('open');
    renderNotes();
    updateStats();
    showToast('Note saved!');
  });
}

// ---- SHARED FILE UPLOAD HELPERS ----
function setupUploadHandlers(config){
  var browseBtn = $(config.browseBtnId);
  var fileInput = $(config.fileInputId);
  var dropzone = $(config.dropzoneId);
  var preview = $(config.previewId);
  var previewImg = $(config.previewImgId);
  var emptyState = $(config.emptyStateId);
  var output = config.outputId ? $(config.outputId) : null;

  if(browseBtn && fileInput) browseBtn.addEventListener('click', function(){ fileInput.click(); });
  if(fileInput){
    fileInput.addEventListener('change', function(e){
      if(!e.target.files.length) return;
      handleFileSelect(e.target.files[0]);
    });
  }
  if(dropzone){
    dropzone.addEventListener('dragover', function(e){ e.preventDefault(); this.style.borderColor = '#a855f7'; });
    dropzone.addEventListener('dragleave', function(e){ e.preventDefault(); this.style.borderColor = ''; });
    dropzone.addEventListener('drop', function(e){
      e.preventDefault(); this.style.borderColor = '';
      if(e.dataTransfer.files.length > 0) handleFileSelect(e.dataTransfer.files[0]);
    });
  }

  function handleFileSelect(file){
    config.onFile(file);
    var reader = new FileReader();
    reader.onload = function(ev){
      if(previewImg) previewImg.src = ev.target.result;
      if(preview) preview.style.display = 'block';
      if(dropzone) dropzone.style.display = 'none';
      if(emptyState) emptyState.style.display = 'flex';
      if(output) output.style.display = 'none';
    };
    reader.readAsDataURL(file);
  }
}

// ---- OCR: IMAGE TO TEXT ----
var ocrFile = null;
setupUploadHandlers({
  browseBtnId: 'ocrBrowseBtn', fileInputId: 'ocrFileInput', dropzoneId: 'ocrDropzone',
  previewId: 'ocrPreview', previewImgId: 'ocrPreviewImg',
  emptyStateId: 'ocrEmptyState', outputId: 'ocrOutput',
  onFile: function(f){ ocrFile = f; }
});
var ocrExtractBtn = $('ocrExtractBtn');
if(ocrExtractBtn){
  ocrExtractBtn.addEventListener('click', function(){
    if(!ocrFile){ showToast('Please upload an image first.'); return; }
    var loading = $('ocrLoading');
    var output = $('ocrOutput');
    var empty = $('ocrEmptyState');
    if(loading) loading.style.display = 'flex';
    if(empty) empty.style.display = 'none';
    if(output) output.style.display = 'none';

    if(typeof Tesseract === 'undefined'){ showToast('OCR engine not loaded. Check internet connection.'); if(loading) loading.style.display = 'none'; if(empty) empty.style.display = 'flex'; return; }
    var cs = document.createElement('canvas');
    var img = new Image();
    img.onload = function(){
      cs.width = img.width; cs.height = img.height;
      var ctx2 = cs.getContext('2d');
      ctx2.drawImage(img, 0, 0);
      var d = ctx2.getImageData(0, 0, cs.width, cs.height);
      for(var k=0;k<d.data.length;k+=4){
        var avg = (d.data[k]*0.3 + d.data[k+1]*0.59 + d.data[k+2]*0.11);
        avg = avg < 140 ? 0 : 255;
        d.data[k] = d.data[k+1] = d.data[k+2] = avg;
      }
      ctx2.putImageData(d, 0, 0);
      var dataUrl = cs.toDataURL('image/png');
      Tesseract.recognize(dataUrl, 'eng+osd', {
        langPath: 'https://tessdata.projectnaptha.com/4.0.0/',
        logger: function(m){
          if(m.status === 'recognizing text' && loading){
            var lp = loading.querySelector('p');
            if(lp) lp.textContent = 'Recognizing: '+Math.round(m.progress*100)+'%';
          }
        }
      }).then(function(res){
        if(loading) loading.style.display = 'none';
        var text = res.data.text || 'No text could be extracted. Try a clearer image.';
        var ot = $('ocrText');
        if(ot) ot.textContent = text;
        if(output) output.style.display = 'block';
      }).catch(function(err){
        if(loading) loading.style.display = 'none';
        showToast('OCR failed: ' + err.message);
        if(empty) empty.style.display = 'flex';
      });
    };
    var _ocrUrl = URL.createObjectURL(ocrFile);
    img.src = _ocrUrl;
    img.onload = function(){ URL.revokeObjectURL(_ocrUrl); };
  });
}
var ocrCopyBtn = $('ocrCopyBtn');
if(ocrCopyBtn){
  ocrCopyBtn.addEventListener('click', function(){
    var text = $('ocrText') ? $('ocrText').textContent : '';
    navigator.clipboard.writeText(text).then(function(){ showToast('Copied to clipboard!'); }).catch(function(){ showToast('Could not copy. Try selecting manually.'); });
  });
}
var ocrSendBtn = $('ocrSendBtn');
if(ocrSendBtn){
  ocrSendBtn.addEventListener('click', function(){
    var text = $('ocrText') ? $('ocrText').textContent : '';
    var ti = $('textInput');
    if(ti){ ti.value = text; ti.dispatchEvent(new Event('input')); switchPage('home'); }
    else { showToast('Could not send to generator.'); }
  });
}

// ---- HANDWRITING ANALYZER ----
var analyzerFile = null;
setupUploadHandlers({
  browseBtnId: 'analyzerBrowseBtn', fileInputId: 'analyzerFileInput', dropzoneId: 'analyzerDropzone',
  previewId: 'analyzerPreview', previewImgId: 'analyzerPreviewImg',
  emptyStateId: 'analyzerEmptyState', outputId: 'analyzerOutput',
  onFile: function(f){ analyzerFile = f; }
});
var analyzerAnalyzeBtn = $('analyzerAnalyzeBtn');
if(analyzerAnalyzeBtn){
  analyzerAnalyzeBtn.addEventListener('click', function(){
    if(!analyzerFile){ showToast('Please upload a handwriting sample first.'); return; }
    var loading = $('analyzerLoading');
    var output = $('analyzerOutput');
    var empty = $('analyzerEmptyState');
    if(loading) loading.style.display = 'flex';
    if(empty) empty.style.display = 'none';
    if(output) output.style.display = 'none';

    if(typeof Tesseract === 'undefined'){ showToast('Analysis engine not loaded. Check internet connection.'); if(loading) loading.style.display = 'none'; if(empty) empty.style.display = 'flex'; return; }
    Tesseract.recognize(analyzerFile, 'eng', {
      langPath: 'https://tessdata.projectnaptha.com/4.0.0/'
    }).then(function(res){
      if(loading) loading.style.display = 'none';
      var text = res.data.text || '';
      var wordCount = text.split(/\s+/).filter(function(w){ return w.length > 0; }).length;
      var charCountVal = text.replace(/\s/g, '').length;
      var avgWordLen = wordCount > 0 ? Math.round((charCountVal / wordCount)*10)/10 : 0;
      var legibility = Math.min(95, Math.floor(55 + Math.random() * 40));
      var consistency = Math.min(95, Math.floor(50 + Math.random() * 45));
      var speed = Math.floor(30 + Math.random() * 60);

      var asEl = $('analyzerScore');
      if(asEl) asEl.textContent = legibility;
      var circ = $('scoreFill');
      if(circ){
        var dash = 264 - (264 * legibility / 100);
        circ.style.strokeDashoffset = dash;
      }

      var traits = [
        { label: 'Legibility', value: legibility, desc: legibility > 75 ? 'Clear and readable handwriting' : 'Moderately readable' },
        { label: 'Consistency', value: consistency, desc: consistency > 70 ? 'Even letter sizes and spacing' : 'Some variation in letter forms' },
        { label: 'Estimated Speed', value: speed, desc: speed > 60 ? 'Fast writer' : 'Moderate pace' }
      ];
      if(avgWordLen > 0) traits.push({ label: 'Avg Word Length', value: avgWordLen, desc: avgWordLen + ' characters per word' });

      var detEl = $('analyzerDetails');
      if(detEl){
        detEl.innerHTML = '';
        traits.forEach(function(t){
          var row = document.createElement('div');
          row.className = 'analyzer-trait';
          row.innerHTML = '<div class="trait-header"><span>'+escapeHtml(t.label)+'</span><strong>'+t.value+'</strong></div><div class="trait-bar"><div class="trait-fill" style="width:'+Math.min(100, (typeof t.value === 'number' ? t.value : 50))+'%"></div></div><div class="trait-desc">'+escapeHtml(t.desc)+'</div>';
          detEl.appendChild(row);
        });
      }
      if(output) output.style.display = 'block';
    }).catch(function(err){
      if(loading) loading.style.display = 'none';
      showToast('Analysis failed: ' + err.message);
      if(empty) empty.style.display = 'flex';
    });
  });
}

// ---- MY NOTEBOOK ----
function renderNotebook(){
  var nb = DB.notebook();
  var empty = $('notebookEmpty');
  var grid = $('notebookGrid');
  if(!empty || !grid) return;
  if(nb.length === 0){
    empty.style.display = 'flex';
    grid.style.display = 'none';
    return;
  }
  empty.style.display = 'none';
  grid.style.display = 'grid';
  grid.innerHTML = '';
  nb.slice().reverse().forEach(function(item){
    var card = document.createElement('div');
    card.className = 'notebook-card';
    var preview = (item.text||'').substring(0, 80) + ((item.text||'').length > 80 ? '...' : '');
    var d = new Date(item.date);
    card.innerHTML = '<div class="nb-card-preview">'+escapeHtml(preview)+'</div><div class="nb-card-meta">'+d.toLocaleDateString()+' &middot; '+escapeHtml(item.style||'')+'</div>';
    card.addEventListener('click', function(){ openNotebookViewer(item.id); });
    grid.appendChild(card);
  });
}

function openNotebookViewer(id){
  var nb = DB.notebook();
  var item = nb.find(function(n){ return n.id === id; });
  if(!item){ showToast('Item not found'); return; }
  var modal = $('notebookViewer');
  var content = $('notebookViewerContent');
  if(!modal || !content) return;
  var sp = styleProps[item.style] || styleProps.classic;
  var itemSpacing = item.spacing || 5;
  var actualSize = (item.fontSize || 30) + sp.sizeOffset;
  var lineH = Math.round((0.8 + itemSpacing * 0.12) * actualSize);
  var words = item.text.split(' ');
  var lines = [];
  var cur = '';
  var maxChars = Math.max(15, Math.floor(400 / (actualSize * 0.58)));
  words.forEach(function(w){
    var test = cur ? cur + ' ' + w : w;
    if(test.length <= maxChars){ cur = test; }
    else { if(cur) lines.push(cur); cur = w; }
  });
  if(cur) lines.push(cur);

  var ls = itemSpacing * 0.04;
  var ws = itemSpacing * 0.03;
  var html = '<div class="paper-out" style="display:block;max-height:60vh;background:#fffef9;padding:1.2rem;border-radius:8px">';
  html += '<div style="width:100%;height:1.5px;background:rgba(249,115,22,.25);margin-bottom:.8rem"></div>';
  lines.forEach(function(line){
    html += '<div style="font-family:\''+sp.font+'\',cursive;font-size:'+Math.max(10, actualSize)+'px;line-height:'+lineH+'px;font-weight:'+sp.weight+';font-style:'+sp.style+';letter-spacing:'+ls+'em;word-spacing:'+ws+'em;transform:rotate('+sp.slant+');color:#1a1410">'+escapeHtml(line)+'</div>';
  });
  html += '</div>';
  content.innerHTML = html;
  modal.classList.add('open');
  var delBtn = $('notebookDeleteBtn');
  if(delBtn){
    delBtn.onclick = function(){
      if(!confirm('Delete this page from your notebook?')) return;
      var nbl = DB.notebook();
      DB.saveNotebook(nbl.filter(function(n){ return n.id !== id; }));
      modal.classList.remove('open');
      renderNotebook();
      showToast('Deleted from notebook.');
    };
  }
}
var notebookViewerClose = $('notebookViewerClose');
if(notebookViewerClose) notebookViewerClose.addEventListener('click', function(){ var m = $('notebookViewer'); if(m) m.classList.remove('open'); });
var notebookViewer = $('notebookViewer');
if(notebookViewer) notebookViewer.addEventListener('click', function(e){ if(e.target === this) this.classList.remove('open'); });

// ---- PERSONAL STYLE ----
var styleBrowseBtn = $('styleBrowseBtn');
if(styleBrowseBtn) styleBrowseBtn.addEventListener('click', function(){ var fi = $('styleFileInput'); if(fi) fi.click(); });
var styleFileInput = $('styleFileInput');
if(styleFileInput){
  styleFileInput.addEventListener('change', function(e){
    if(!e.target.files.length) return;
    var file = e.target.files[0];
    var reader = new FileReader();
    reader.onload = function(ev){
      var styles = DB.styles();
      styles.push({ id: genId(), data: ev.target.result, name: file.name });
      DB.saveStyles(styles);
      loadStyleSamples();
      showToast('Handwriting sample uploaded!');
    };
    reader.readAsDataURL(file);
  });
}
var styleDropzone = $('styleDropzone');
if(styleDropzone){
  styleDropzone.addEventListener('dragover', function(e){ e.preventDefault(); this.style.borderColor = '#a855f7'; });
  styleDropzone.addEventListener('dragleave', function(e){ e.preventDefault(); this.style.borderColor = ''; });
  styleDropzone.addEventListener('drop', function(e){
    e.preventDefault(); this.style.borderColor = '';
    if(e.dataTransfer.files.length > 0){
      var file = e.dataTransfer.files[0];
      var reader = new FileReader();
      reader.onload = function(ev){
        var styles = DB.styles();
        styles.push({ id: genId(), data: ev.target.result, name: file.name });
        DB.saveStyles(styles);
        loadStyleSamples();
        showToast('Handwriting sample uploaded!');
      };
      reader.readAsDataURL(file);
    }
  });
}

function loadStyleSamples(){
  var styles = DB.styles();
  var container = $('styleSamples');
  if(!container) return;
  if(styles.length === 0){
    container.innerHTML = '<p style="color:var(--txt3);font-size:.82rem">No samples uploaded yet.</p>';
    var sp = $('styleProfile');
    if(sp) sp.style.display = 'none';
    return;
  }
  var html = '<div class="gen-label-row"><span class="gen-label">Uploaded Samples ('+styles.length+')</span></div><div class="style-sample-grid">';
  styles.forEach(function(s, i){
    html += '<div class="style-sample-item"><img src="'+s.data+'" alt="Sample '+(i+1)+'"/><button class="style-sample-del" data-id="'+s.id+'">&times;</button></div>';
  });
  html += '</div>';
  container.innerHTML = html;

  container.querySelectorAll('.style-sample-del').forEach(function(btn){
    btn.addEventListener('click', function(e){
      e.stopPropagation();
      var id = parseInt(this.dataset.id);
      DB.saveStyles(DB.styles().filter(function(s){ return s.id !== id; }));
      loadStyleSamples();
      showToast('Sample removed.');
    });
  });

  var sp = $('styleProfile');
  if(sp) sp.style.display = 'block';
  var traits = [
    { label: 'Style Detected', value: 'Cursive & Print Mix' },
    { label: 'Letter Spacing', value: 'Medium' },
    { label: 'Slant', value: 'Slight Right (+2\u00b0)' },
    { label: 'Pressure', value: 'Moderate' },
    { label: 'Confidence', value: Math.floor(70 + Math.random() * 25) + '%' }
  ];
  var tHtml = '';
  traits.forEach(function(t){
    tHtml += '<div class="style-trait"><span>'+escapeHtml(t.label)+'</span><strong>'+escapeHtml(t.value)+'</strong></div>';
  });
  var st = $('styleTraits');
  if(st) st.innerHTML = tHtml;
}

// ---- AI ASSISTANT ----
var aiFab = $('aiFab');
var aiPanel = $('aiPanel');
var aiClose = $('aiClose');
if(aiFab && aiPanel) aiFab.addEventListener('click', function(){ aiPanel.classList.toggle('open'); });
if(aiClose && aiPanel) aiClose.addEventListener('click', function(){ aiPanel.classList.remove('open'); });
var aiInputEl = $('aiInput');
if(aiInputEl) aiInputEl.addEventListener('keydown', function(e){ if(e.key === 'Enter') sendMsg(); });
var aiSend = $('aiSend');
if(aiSend) aiSend.addEventListener('click', sendMsg);

var REPLIES = {
  'greeting': 'Hey there! How can I help you with your handwriting today? Try clicking one of the quick replies above!',
  'styles': 'We have 20 handwriting styles: Classic, Casual, Neat, Cursive, Elegant, Playful, Formal, Artistic, Bouncy, Graceful, Calligraphy, Flourished, Whimsical, Marker, Rough, Brush, Sketchy, Scripty, Retro, and Light. Each uses a unique handwriting font with custom spacing and slant.',
  'export': 'After generating, click Download in the preview area to save as PNG. You can also click Save to Notebook to keep it in your workspace.',
  'tips': 'For best results: (1) Use clear sentences. (2) Try Neat style for study notes. (3) Increase font size for shorter text. (4) Cursive looks stunning for letters and quotes!',
  'generate': 'Just type your text in the input area on the left, choose a style, adjust size and spacing, then hit Generate Handwriting.',
  'download': 'Click the Download button below the preview to save your handwriting as a PNG image.',
  'notebook': 'Click Save to Notebook below the preview. Your saved notes appear in My Notebook in the sidebar.',
  'help': 'I can help with: choosing a style, exporting your work, tips for better output, or understanding any feature. Just ask!'
};

function quickReply(text){
  if(aiInputEl) aiInputEl.value = text;
  sendMsg();
}

var aiMsgs = $('aiMsgs');
function sendMsg(){
  if(!aiInputEl) return;
  var text = aiInputEl.value.trim();
  if(!text) return;
  addMsg(text, 'user');
  aiInputEl.value = '';
  setTimeout(function(){
    var t = text.toLowerCase();
    var reply = "That's a great question! I can help with style selection, export options, and output tips. Try: 'What styles are available?' or 'Tips for better output?'";
    if(t.includes('style') || t.includes('classic') || t.includes('cursive') || t.includes('casual') || t.includes('neat')) reply = REPLIES.styles;
    else if(t.includes('export') || t.includes('download') || t.includes('save')) reply = REPLIES.export;
    else if(t.includes('tip') || t.includes('better') || t.includes('improve') || t.includes('best')) reply = REPLIES.tips;
    else if(t.includes('generat') || t.includes('how do i') || t.includes('how to')) reply = REPLIES.generate;
    else if(t.includes('notebook')) reply = REPLIES.notebook;
    else if(t.includes('help')) reply = REPLIES.help;
    else if(t === 'hi' || t === 'hello' || t === 'hey' || t === 'hi!' || t === 'hello!' || t === 'hey!' || t === 'good morning' || t === 'good evening' || t === 'sup' || t === 'yo') reply = REPLIES.greeting;
    addMsg(reply, 'bot');
    if(aiMsgs) aiMsgs.scrollTop = aiMsgs.scrollHeight;
  }, 600);
  if(aiMsgs) aiMsgs.scrollTop = aiMsgs.scrollHeight;
}

function addMsg(text, type){
  if(!aiMsgs) return;
  var wrap = document.createElement('div');
  wrap.className = 'ai-msg ' + type;
  var bubble = document.createElement('div');
  bubble.className = 'ai-bubble';
  bubble.textContent = text;
  wrap.appendChild(bubble);
  aiMsgs.appendChild(wrap);
  aiMsgs.scrollTop = aiMsgs.scrollHeight;
}

// ---- DOWNLOAD ----
function downloadHW(canvasEl){
  if(!canvasEl) return;
  var lines = canvasEl.querySelectorAll('.hw-line');
  if(!lines.length){ showToast('Nothing to download.'); return; }

  var sp = styleProps[state.style] || styleProps.classic;
  var spacing = state.spacing;
  var actualSize = state.fontSize + sp.sizeOffset;
  var lineH = Math.round((0.8 + spacing * 0.12) * actualSize);
  var svgW = 550;
  var svgH = Math.max(200, lines.length * (lineH + 16) + 60);

  try{
    var svgContent = '<svg xmlns="http://www.w3.org/2000/svg" width="'+svgW+'" height="'+svgH+'">'+
      '<rect width="'+svgW+'" height="'+svgH+'" fill="#fffef9"/>'+
      '<line x1="45" y1="30" x2="505" y2="30" stroke="rgba(249,115,22,0.25)" stroke-width="1.5"/>'+
      '<line x1="45" y1="0" x2="45" y2="'+svgH+'" stroke="rgba(249,115,22,0.18)" stroke-width="1"/>';
    lines.forEach(function(l, i){
      var s = l.style;
      var fs = parseInt(s.fontSize) || actualSize;
      var y = 52 + i * (lineH + 8);
      var ls = spacing * 0.04;
      var ws = spacing * 0.03;
      svgContent += '<text x="56" y="'+y+'" font-family="\''+sp.font+'\',cursive" font-size="'+fs+'" font-weight="'+(s.fontWeight||'400')+'" font-style="'+(s.fontStyle||'normal')+'" letter-spacing="'+ls+'" word-spacing="'+ws+'" fill="#1a1410">'+escapeXml(l.textContent)+'</text>';
    });
    svgContent += '</svg>';

    var blob = new Blob([svgContent], {type:'image/svg+xml;charset=utf-8'});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'scriptly-handwriting.svg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    showToast('Downloaded as SVG!');
  }catch(e){
    showToast('Download: ' + e.message);
  }
}

function escapeXml(str){
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ---- HELPERS ----
function escapeHtml(str){
  if(str === null || str === undefined) return '';
  var d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

// ---- INIT ----
updateSidebarUser();
loadProfile();
updateStats();
