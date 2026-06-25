// ============================================
// SCRIPTLY AI — LANDING PAGE JS
// ============================================

// ---- PARTICLES ----
var canvas = document.getElementById('particleCanvas');
var ctx = canvas.getContext('2d');
var particles = [];
var COLORS = ['#a855f7','#f97316','#ec4899','#f59e0b','#06b6d4'];

function resizeCanvas(){
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function mkP(){
  return{
    x:Math.random()*canvas.width,
    y:Math.random()*canvas.height,
    vx:(Math.random()-.5)*.35,
    vy:(Math.random()-.5)*.35,
    r:Math.random()*1.8+.4,
    color:COLORS[Math.floor(Math.random()*COLORS.length)],
    alpha:Math.random()*.45+.1,
    life:Math.random()*250+120,
    age:0
  };
}
for(var i=0;i<75;i++) particles.push(mkP());

function animP(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  for(var i=0;i<particles.length;i++){
    var p=particles[i];
    p.x+=p.vx; p.y+=p.vy; p.age++;
    var lr=p.age/p.life;
    var a=lr<.1?p.alpha*(lr/.1):lr>.8?p.alpha*(1-(lr-.8)/.2):p.alpha;
    var hex=Math.floor(a*255).toString(16).padStart(2,'0');
    ctx.beginPath();
    ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
    ctx.fillStyle=p.color+hex;
    ctx.fill();
    for(var j=i+1;j<particles.length;j++){
      var q=particles[j];
      var dx=p.x-q.x,dy=p.y-q.y;
      var d=Math.sqrt(dx*dx+dy*dy);
      if(d<110){
        ctx.beginPath();
        ctx.moveTo(p.x,p.y);
        ctx.lineTo(q.x,q.y);
        var la=Math.floor((1-d/110)*.1*255).toString(16).padStart(2,'0');
        ctx.strokeStyle=p.color+la;
        ctx.lineWidth=.4;
        ctx.stroke();
      }
    }
    if(p.age>=p.life||p.x<-10||p.x>canvas.width+10||p.y<-10||p.y>canvas.height+10){
      particles[i]=mkP();
    }
  }
  requestAnimationFrame(animP);
}
animP();

// ---- ENERGY INTRO ----
var intro = document.getElementById('energyIntro');
var page  = document.getElementById('landingPage');
setTimeout(function(){
  intro.classList.add('out');
  page.classList.add('show');
}, 2800);

// ---- THEME ----
var htmlEl = document.documentElement;
var tt = document.getElementById('themeToggle');
if(tt) tt.addEventListener('click', function(){
  htmlEl.dataset.theme = htmlEl.dataset.theme === 'dark' ? 'light' : 'dark';
});

// ---- LOCAL DATA ----
function getUsers(){ try{ return JSON.parse(localStorage.getItem('sa_users')) || []; }catch(e){ return []; } }
function saveUsers(u){ localStorage.setItem('sa_users', JSON.stringify(u)); }
function hashPassword(pw){
  var hash = 0;
  for(var i=0;i<pw.length;i++){ var chr=pw.charCodeAt(i); hash=((hash<<5)-hash)+chr; hash|=0; }
  return 'h_'+Math.abs(hash).toString(36);
}

// ---- LOGIN MODAL ----
var _loginModal = document.getElementById('loginModal');
function openLoginModal(){
  if(_loginModal) _loginModal.classList.add('open');
  document.body.style.overflow='hidden';
}
function closeLoginModal(){
  if(_loginModal) _loginModal.classList.remove('open');
  document.body.style.overflow='';
}
if(_loginModal) _loginModal.addEventListener('click',function(e){
  if(e.target===this) closeLoginModal();
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape') closeLoginModal();
});

// ---- TAB SWITCH ----
function switchTab(tab){
  var fL=document.getElementById('fLogin');
  var fS=document.getElementById('fSignup');
  var tA=document.getElementById('tabA');
  var tB=document.getElementById('tabB');
  if(!fL || !fS || !tA || !tB) return;
  if(tab==='login'){
    fL.classList.remove('hidden'); fS.classList.add('hidden');
    tA.classList.add('active');    tB.classList.remove('active');
  } else {
    fS.classList.remove('hidden'); fL.classList.add('hidden');
    tB.classList.add('active');    tA.classList.remove('active');
  }
}

// ---- LOGIN FORM ----
var _loginBtn = document.querySelector('#fLogin .btn-form');
if(_loginBtn) _loginBtn.addEventListener('click', function(e){
  e.preventDefault();
  var _emailEl = document.querySelector('#fLogin input[type="email"]');
  var _passEl = document.querySelector('#fLogin input[type="password"]');
  if(!_emailEl || !_passEl) return;
  var email = _emailEl.value.trim();
  var pass = _passEl.value;
  if(!email || !pass){ alert('Please fill in all fields.'); return; }
  var users = getUsers();
  var user = users.find(function(u){ return u.email === email; });
  if(!user || user.pass !== hashPassword(pass)){ alert('Invalid email or password.'); return; }
  localStorage.setItem('sa_profile', JSON.stringify({name: user.name, email: user.email, plan: 'Free plan', avatar: user.name.charAt(0).toUpperCase()}));
  window.location.href = 'app.html';
});

// ---- SIGNUP FORM ----
var _signupBtn = document.querySelector('#fSignup .btn-form');
if(_signupBtn) _signupBtn.addEventListener('click', function(e){
  e.preventDefault();
  var _nEl = document.querySelector('#fSignup input[type="text"]');
  var _eEl = document.querySelector('#fSignup input[type="email"]');
  var _pEl = document.querySelector('#fSignup input[type="password"]');
  if(!_nEl || !_eEl || !_pEl) return;
  var name = _nEl.value.trim();
  var email = _eEl.value.trim();
  var pass = _pEl.value;
  if(!name || !email || !pass){ alert('Please fill in all fields.'); return; }
  var users = getUsers();
  if(users.find(function(u){ return u.email === email; })){ alert('An account with this email already exists.'); return; }
  users.push({name: name, email: email, pass: hashPassword(pass)});
  saveUsers(users);
  localStorage.setItem('sa_profile', JSON.stringify({name: name, email: email, plan: 'Free plan', avatar: name.charAt(0).toUpperCase()}));
  window.location.href = 'app.html';
});

// ---- QUICK SIGN-IN BTNS ----
document.querySelectorAll('.btn-quick-signin').forEach(function(btn){
  btn.addEventListener('click', function(e){
    e.preventDefault();
    var name = prompt('Enter your name:');
    if(!name || !name.trim()) return;
    name = name.trim();
    var email = prompt('Enter your email address:');
    if(!email || !email.trim() || !email.includes('@')) { alert('Please enter a valid email.'); return; }
    email = email.trim().toLowerCase();
    var pass = prompt('Create a password (min 4 characters):');
    if(!pass || pass.trim().length < 4) { alert('Password must be at least 4 characters.'); return; }
    pass = pass.trim();
    var users = getUsers();
    var existing = users.find(function(u){ return u.email === email; });
    if(!existing){
      users.push({name: name, email: email, pass: hashPassword(pass)});
      saveUsers(users);
    } else {
      if(existing.pass !== hashPassword(pass)){ alert('Account exists with different password. Use login form.'); return; }
      name = existing.name;
    }
    localStorage.setItem('sa_profile', JSON.stringify({name: name, email: email, plan: 'Free plan', avatar: name.charAt(0).toUpperCase()}));
    window.location.href = 'app.html';
  });
});

// ---- SCROLL REVEAL ----
var ro = new IntersectionObserver(function(entries){
  entries.forEach(function(e){
    if(e.isIntersecting){ e.target.classList.add('visible'); ro.unobserve(e.target); }
  });
},{threshold:.1});
document.querySelectorAll('.reveal').forEach(function(el){ ro.observe(el); });
