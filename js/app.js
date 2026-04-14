/* =====================================================
   app.js  —  BloodBuddy core (storage + auth + notify)
   Load this first on EVERY page.
   ===================================================== */

/* ── Storage ── */
var BB = {
  USERS : 'bb_users',
  SESSION : 'bb_session',
  REQUESTS : 'bb_requests',
  EVENTS : 'bb_events',
  REGS : 'bb_event_regs',

  getUsers    : function(){ return JSON.parse(localStorage.getItem(this.USERS)   || '[]'); },
  saveUsers   : function(d){ localStorage.setItem(this.USERS,   JSON.stringify(d)); },
  getSession  : function(){ return JSON.parse(localStorage.getItem(this.SESSION)  || 'null'); },
  saveSession : function(d){ localStorage.setItem(this.SESSION, JSON.stringify(d)); },
  clearSession: function(){ localStorage.removeItem(this.SESSION); },
  getRequests : function(){ return JSON.parse(localStorage.getItem(this.REQUESTS) || '[]'); },
  saveRequests: function(d){ localStorage.setItem(this.REQUESTS, JSON.stringify(d)); },
  getEvents   : function(){ return JSON.parse(localStorage.getItem(this.EVENTS)   || 'null'); },
  saveEvents  : function(d){ localStorage.setItem(this.EVENTS,  JSON.stringify(d)); },
  getRegs     : function(){ return JSON.parse(localStorage.getItem(this.REGS)     || '[]'); },
  saveRegs    : function(d){ localStorage.setItem(this.REGS,    JSON.stringify(d)); }
};

/* ── Blood compatibility ── */
var COMPAT = {
  'A+' : ['A+','A-','O+','O-'],
  'A-' : ['A-','O-'],
  'B+' : ['B+','B-','O+','O-'],
  'B-' : ['B-','O-'],
  'AB+': ['A+','A-','B+','B-','AB+','AB-','O+','O-'],
  'AB-': ['A-','B-','AB-','O-'],
  'O+' : ['O+','O-'],
  'O-' : ['O-']
};

/* ── Toast notifications ── */
function showToast(msg, type, dur) {
  type = type || 'info';
  dur  = dur  || 3500;
  var c = document.getElementById('bb-toasts');
  if (!c) { c = document.createElement('div'); c.id = 'bb-toasts'; document.body.appendChild(c); }

  var colors = {
    success: { border:'#16a34a', icon:'#22c55e', sym:'✓' },
    error  : { border:'#d62828', icon:'#ef4444', sym:'✕' },
    info   : { border:'#3b82f6', icon:'#60a5fa', sym:'ℹ' },
    warning: { border:'#d97706', icon:'#f59e0b', sym:'⚠' }
  };
  var col = colors[type] || colors.info;

  var t = document.createElement('div');
  t.style.cssText = 'display:flex;align-items:flex-start;gap:10px;background:#1a1a2e;border:1px solid '+col.border+';border-left:4px solid '+col.border+';border-radius:10px;padding:13px 15px;box-shadow:0 8px 32px rgba(0,0,0,.35);pointer-events:all;cursor:pointer;opacity:0;transform:translateX(30px);transition:opacity .28s,transform .28s;font-family:"DM Sans",sans-serif;';
  t.innerHTML = '<div style="width:26px;height:26px;border-radius:50%;background:'+col.icon+'22;border:1.5px solid '+col.icon+';display:flex;align-items:center;justify-content:center;color:'+col.icon+';font-weight:800;font-size:.88rem;flex-shrink:0;">'+col.sym+'</div>'
    +'<div style="flex:1;color:#fff;font-size:.9rem;font-weight:500;line-height:1.4;">'+msg+'</div>'
    +'<button onclick="this.parentElement.remove()" style="background:none;border:none;color:rgba(255,255,255,.4);cursor:pointer;font-size:1rem;padding:0;flex-shrink:0;">✕</button>';

  c.appendChild(t);
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ t.style.opacity='1'; t.style.transform='translateX(0)'; }); });

  function dismiss(){ t.style.opacity='0'; t.style.transform='translateX(30px)'; setTimeout(function(){ t.remove(); }, 300); }
  t.addEventListener('click', dismiss);
  var tm = setTimeout(dismiss, dur);
  t._timer = tm;
}

/* ── Auth helpers ── */
function requireAuth() {
  var u = BB.getSession();
  if (!u) { window.location.href = 'login.html'; return null; }
  return u;
}
function requireAdmin() {
  var u = requireAuth();
  if (u && u.role !== 'admin') { window.location.href = 'dashboard.html'; return null; }
  return u;
}
function redirectIfLoggedIn() {
  var u = BB.getSession();
  if (!u) return;
  window.location.href = (u.role === 'admin') ? 'admin.html' : 'dashboard.html';
}

/* ── Update navbar (call on every page after DOM ready) ── */
function updateNav() {
  var u       = BB.getSession();
  var actions = document.querySelector('.nav-actions');
  if (!actions) return;

  if (!u) {
    actions.innerHTML =
      '<a href="login.html"    class="btn-nav-ghost">Login</a>' +
      '<a href="register.html" class="btn-nav">Register</a>';
  } else if (u.role === 'admin') {
    actions.innerHTML =
      '<a href="admin.html" class="btn-nav" style="background:#7c3aed;">⚙ Admin</a>' +
      '<a href="#" class="btn-nav-ghost" id="logoutBtn">Logout</a>';
  } else {
    actions.innerHTML =
      '<a href="dashboard.html" class="btn-nav">Dashboard</a>' +
      '<a href="#" class="btn-nav-ghost" id="logoutBtn">Logout</a>';
  }

  var lb = document.getElementById('logoutBtn');
  if (lb) lb.addEventListener('click', function(e){
    e.preventDefault();
    BB.clearSession();
    showToast('Logged out successfully.', 'info', 2000);
    setTimeout(function(){ window.location.href = 'index.html'; }, 800);
  });
}

/* ── Nav logo SVG ── */
var NAV_LOGO_SVG = '<svg viewBox="0 0 40 40" fill="none"><path d="M20 4C20 4 7 17 7 24.5C7 31.4 13 37 20 37C27 37 33 31.4 33 24.5C33 17 20 4 20 4Z" fill="#d62828"/><line x1="20" y1="17" x2="20" y2="32" stroke="white" stroke-width="2.4" stroke-linecap="round"/><line x1="13" y1="24.5" x2="27" y2="24.5" stroke="white" stroke-width="2.4" stroke-linecap="round"/></svg>';

/* ── Seed demo users (runs once) ── */
function seedDemoData() {
  if (BB.getUsers().length > 0) return;
  var users = [
    {id:1001,firstName:'Ahmad',  lastName:'Razif',   email:'ahmad@demo.com', phone:'+60123456789',bloodType:'A+', state:'Kuala Lumpur',  role:'donor',    status:'approved',password:'password123',createdAt:new Date().toISOString()},
    {id:1002,firstName:'Siti',   lastName:'Norzahra',email:'siti@demo.com',  phone:'+60167890123',bloodType:'O-', state:'Selangor',       role:'donor',    status:'approved',password:'password123',createdAt:new Date().toISOString()},
    {id:1003,firstName:'Raj',    lastName:'Kumar',   email:'raj@demo.com',   phone:'+60112223344',bloodType:'B+', state:'Penang',         role:'donor',    status:'approved',password:'password123',createdAt:new Date().toISOString()},
    {id:1004,firstName:'Mei',    lastName:'Ling',    email:'mei@demo.com',   phone:'+60198765432',bloodType:'AB+',state:'Johor',          role:'recipient',status:'approved',password:'password123',createdAt:new Date().toISOString()},
    {id:1005,firstName:'Hassan', lastName:'Ibrahim', email:'hassan@demo.com',phone:'+60134567890',bloodType:'O+', state:'Selangor',       role:'donor',    status:'pending', password:'password123',createdAt:new Date().toISOString()},
    {id:1006,firstName:'Priya',  lastName:'Devi',    email:'priya@demo.com', phone:'+60156789012',bloodType:'B-', state:'Kuala Lumpur',   role:'donor',    status:'approved',password:'password123',createdAt:new Date().toISOString()}
  ];
  BB.saveUsers(users);
  if (BB.getRequests().length === 0) {
    BB.saveRequests([{id:2001,userId:1004,userName:'Mei Ling',userEmail:'mei@demo.com',bloodType:'AB+',location:'Johor',contact:'+60198765432',note:'Urgent surgery',status:'pending',createdAt:new Date().toISOString()}]);
  }
}

/* Run seed + nav on every page */
document.addEventListener('DOMContentLoaded', function(){
  seedDemoData();
  updateNav();
});
