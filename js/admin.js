/* =====================================================
   admin.js  —  Admin panel
   Requires: app.js
   ===================================================== */

document.addEventListener('DOMContentLoaded', function(){
  var u = requireAdmin();
  if (!u) return;

  renderAdminStats();
  renderUsersTable();
  renderRequestsTable();

  /* Tabs */
  document.querySelectorAll('.admin-tab-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      document.querySelectorAll('.admin-tab-btn').forEach(function(b){ b.classList.remove('active'); });
      document.querySelectorAll('.admin-tab-pane').forEach(function(p){ p.classList.remove('active'); });
      btn.classList.add('active');
      var pane = document.getElementById('atab-'+btn.dataset.tab);
      if (pane) pane.classList.add('active');
    });
  });

  /* Search */
  var us = document.getElementById('userSearch');
  if (us) us.addEventListener('input', function(){ renderUsersTable(us.value.toLowerCase()); });
  var rs = document.getElementById('reqSearch');
  if (rs) rs.addEventListener('input', function(){ renderRequestsTable(rs.value.toLowerCase()); });

  /* Clear data */
  var cb = document.getElementById('clearBtn');
  if (cb) cb.addEventListener('click', function(){
    if (!confirm('Delete ALL data? This cannot be undone.')) return;
    [BB.USERS,BB.SESSION,BB.REQUESTS,BB.EVENTS,BB.REGS].forEach(function(k){ localStorage.removeItem(k); });
    showToast('All data cleared. Reloading…','info');
    setTimeout(function(){ location.reload(); },1200);
  });

  window.addEventListener('storage', function(){
    renderAdminStats();
    renderUsersTable();
    renderRequestsTable();
  });
  setInterval(function(){
    renderAdminStats();
    renderUsersTable();
    renderRequestsTable();
  }, 15000);
});

function renderAdminStats(){
  var el = document.getElementById('adminStats');
  if (!el) return;
  var users = BB.getUsers();
  var reqs  = BB.getRequests();
  var pend  = users.filter(function(u){ return u.status==='pending'; }).length;
  var appr  = users.filter(function(u){ return u.status==='approved'; }).length;
  var preqs = reqs.filter(function(r){ return r.status==='pending'; }).length;
  el.innerHTML =
    astat('👥','#60a5fa',users.length,'Total Users')+
    astat('⏳','#f59e0b',pend,       'Pending Approval')+
    astat('✅','#22c55e',appr,       'Approved Users')+
    astat('🩸','#d62828',reqs.length,'Total Requests')+
    astat('📋','#f59e0b',preqs,      'Pending Requests');
}
function astat(ic,col,num,lbl){
  return '<div class="astat"><div class="astat-icon" style="color:'+col+'">'+ic+'</div><div class="astat-num">'+num+'</div><div class="astat-lbl">'+lbl+'</div></div>';
}

function renderUsersTable(filter){
  var tbody = document.getElementById('usersTbody');
  if (!tbody) return;
  var users = BB.getUsers();
  if (filter) users = users.filter(function(u){
    return (u.firstName+' '+u.lastName+' '+u.email+' '+u.bloodType).toLowerCase().indexOf(filter)!==-1;
  });
  if (users.length===0){ tbody.innerHTML='<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--muted);">No users found.</td></tr>'; return; }
  tbody.innerHTML = users.map(function(u){
    var status = '<span class="status-pill s-'+u.status+'">'+u.status+'</span>';
    var acts   = '';
    if (u.status==='pending'){
      acts = '<button class="act-btn act-approve" data-id="'+u.id+'" data-action="approved">Approve</button>'+
             '<button class="act-btn act-reject"  data-id="'+u.id+'" data-action="rejected">Reject</button>';
    } else if (u.status==='approved'){
      acts = '<button class="act-btn act-reject" data-id="'+u.id+'" data-action="rejected">Revoke</button>';
    } else {
      acts = '<button class="act-btn act-approve" data-id="'+u.id+'" data-action="approved">Re-approve</button>';
    }
    return '<tr><td><strong>'+u.firstName+' '+u.lastName+'</strong></td><td>'+u.email+'</td>'+
      '<td><span class="blood-chip">'+u.bloodType+'</span></td><td>'+u.state+'</td>'+
      '<td>'+u.role+'</td><td>'+status+'</td><td class="act-cell">'+acts+'</td></tr>';
  }).join('');

  tbody.querySelectorAll('.act-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      var id     = parseInt(btn.dataset.id);
      var action = btn.dataset.action;
      var users2 = BB.getUsers();
      var idx    = users2.findIndex(function(x){ return x.id===id; });
      if (idx===-1) return;
      users2[idx].status = action;
      BB.saveUsers(users2);
      showToast('User '+action+'.', action==='approved'?'success':'error');
      renderAdminStats();
      renderUsersTable(filter);
    });
  });
}

function renderRequestsTable(filter){
  var tbody = document.getElementById('reqsTbody');
  if (!tbody) return;
  var reqs = BB.getRequests().slice().sort(function(a,b){ return b.createdAt.localeCompare(a.createdAt); });
  if (filter) reqs = reqs.filter(function(r){
    return (r.bloodType+' '+r.location+' '+r.userName).toLowerCase().indexOf(filter)!==-1;
  });
  if (reqs.length===0){ tbody.innerHTML='<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--muted);">No requests found.</td></tr>'; return; }
  tbody.innerHTML = reqs.map(function(r){
    var d    = new Date(r.createdAt).toLocaleDateString('en-MY',{day:'numeric',month:'short',year:'numeric'});
    var st   = '<span class="status-pill s-'+r.status+'">'+r.status+'</span>';
    var acts = r.status==='pending' ?
      '<button class="act-btn act-approve" data-id="'+r.id+'" data-action="approved">Approve</button>'+
      '<button class="act-btn act-reject"  data-id="'+r.id+'" data-action="rejected">Reject</button>' : '';
    return '<tr><td>'+r.userName+'</td><td><span class="blood-chip">'+r.bloodType+'</span></td>'+
      '<td>'+r.location+'</td><td>'+r.contact+'</td><td>'+d+'</td><td>'+st+'</td><td class="act-cell">'+acts+'</td></tr>';
  }).join('');

  tbody.querySelectorAll('.act-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      var id     = parseInt(btn.dataset.id);
      var action = btn.dataset.action;
      var reqs2  = BB.getRequests();
      var idx    = reqs2.findIndex(function(x){ return x.id===id; });
      if (idx===-1) return;
      reqs2[idx].status = action;
      BB.saveRequests(reqs2);
      showToast('Request '+action+'.', action==='approved'?'success':'error');
      renderAdminStats();
      renderRequestsTable(filter);
    });
  });
}
