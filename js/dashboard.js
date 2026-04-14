/* =====================================================
   dashboard.js  —  User dashboard
   Requires: app.js
   ===================================================== */

var currentUser = null;

document.addEventListener('DOMContentLoaded', function(){
  currentUser = requireAuth();
  if (!currentUser) return;
  if (currentUser.role === 'admin') { window.location.href = 'admin.html'; return; }

  initTabs();
  renderProfile();
  renderStats();
  renderReqForm();
  renderMyRequests();
  renderDonorMatches(currentUser.bloodType);
  renderMap();
  renderEditProfile();

  /* Real-time: refresh when storage changes (other tab) */
  window.addEventListener('storage', function(){
    currentUser = BB.getSession() || currentUser;
    renderProfile();
    renderStats();
    renderMyRequests();
    renderDonorMatches(currentUser.bloodType);
  });
  setInterval(function(){ renderStats(); renderMyRequests(); }, 30000);

  /* Direct link to tab via hash */
  if (location.hash) {
    var h = location.hash.replace('#','');
    var btn = document.querySelector('.db-tab-btn[data-tab="'+h+'"]');
    if (btn) btn.click();
  }
});

/* ── Tabs ── */
function initTabs(){
  document.querySelectorAll('.db-tab-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      document.querySelectorAll('.db-tab-btn').forEach(function(b){ b.classList.remove('active'); });
      document.querySelectorAll('.db-tab-pane').forEach(function(p){ p.classList.remove('active'); });
      btn.classList.add('active');
      var pane = document.getElementById('tab-'+btn.dataset.tab);
      if (pane) pane.classList.add('active');
    });
  });
}

/* ── Profile ── */
function renderProfile(){
  var el = document.getElementById('profilePanel');
  if (!el) return;
  var u = BB.getSession() || currentUser;
  currentUser = u;
  var init = ((u.firstName||'')[0]+(u.lastName||'')[0]).toUpperCase();
  el.innerHTML =
    '<div class="db-avatar">'+init+'</div>'+
    '<div style="flex:1">'+
      '<div class="db-profile-name">'+u.firstName+' '+u.lastName+'</div>'+
      '<div class="db-badges">'+
        '<span class="db-badge badge-blood">'+u.bloodType+'</span>'+
        '<span class="db-badge badge-role">'+u.role+'</span>'+
        '<span class="db-badge badge-'+u.status+'">'+u.status+'</span>'+
      '</div>'+
      '<div class="db-profile-details">'+
        '<span>✉ '+u.email+'</span>'+
        '<span>📞 '+u.phone+'</span>'+
        '<span>📍 '+u.state+'</span>'+
      '</div>'+
    '</div>'+
    '<button class="db-edit-btn" onclick="goTab(\'profile\')">✏️ Edit Profile</button>';
}

function goTab(name){
  var btn = document.querySelector('.db-tab-btn[data-tab="'+name+'"]');
  if (btn) btn.click();
}

/* ── Stats ── */
function renderStats(){
  var el = document.getElementById('statsRow');
  if (!el) return;
  var u    = BB.getSession() || currentUser;
  var all  = BB.getUsers();
  var reqs = BB.getRequests();
  var mine = reqs.filter(function(r){ return r.userId === u.id; });
  var appr = all.filter(function(x){ return x.role==='donor' && x.status==='approved'; });
  var compat = COMPAT[u.bloodType] || [];
  var matches= appr.filter(function(x){ return compat.indexOf(x.bloodType)!==-1; });
  el.innerHTML =
    stat('👥', all.length,     'Total Users')+
    stat('✅', appr.length,    'Approved Donors')+
    stat('🩸', mine.length,    'My Requests')+
    stat('🔍', matches.length, 'Compatible Donors');
}
function stat(icon,num,lbl){ return '<div class="db-stat"><div class="db-stat-icon">'+icon+'</div><div class="db-stat-num">'+num+'</div><div class="db-stat-lbl">'+lbl+'</div></div>'; }

/* ── Request form ── */
function renderReqForm(){
  var el = document.getElementById('reqFormContainer');
  if (!el) return;
  var u  = BB.getSession() || currentUser;
  var bts = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
  el.innerHTML =
    '<form class="bb-form" id="bloodReqForm">'+
      '<div class="bb-row">'+
        '<div class="bb-grp"><label>Blood Type <span>*</span></label>'+
          '<select class="bb-input" id="req_bt" required>'+
            '<option value="" disabled selected>Select type</option>'+
            bts.map(function(t){ return '<option value="'+t+'"'+(t===u.bloodType?' selected':'')+'>'+t+'</option>'; }).join('')+
          '</select></div>'+
        '<div class="bb-grp"><label>Location <span>*</span></label>'+
          '<input class="bb-input" id="req_loc" type="text" placeholder="e.g. Kuala Lumpur" value="'+u.state+'" required/></div>'+
      '</div>'+
      '<div class="bb-grp"><label>Contact Number <span>*</span></label>'+
        '<input class="bb-input" id="req_con" type="tel" placeholder="+60 12-345 6789" value="'+u.phone+'" required/></div>'+
      '<div class="bb-grp"><label>Note (optional)</label>'+
        '<input class="bb-input" id="req_note" type="text" placeholder="Hospital name, urgency…"/></div>'+
      '<button class="bb-btn" type="submit">🩸 Submit Request</button>'+
    '</form>';

  document.getElementById('bloodReqForm').addEventListener('submit', function(e){
    e.preventDefault();
    var bt  = document.getElementById('req_bt').value;
    var loc = document.getElementById('req_loc').value.trim();
    var con = document.getElementById('req_con').value.trim();
    var note= document.getElementById('req_note').value.trim();
    if (!bt||!loc||!con){ showToast('Please fill all required fields.','error'); return; }

    var u2   = BB.getSession() || currentUser;
    var reqs = BB.getRequests();
    reqs.push({id:Date.now(),userId:u2.id,userName:u2.firstName+' '+u2.lastName,userEmail:u2.email,bloodType:bt,location:loc,contact:con,note:note,status:'pending',createdAt:new Date().toISOString()});
    BB.saveRequests(reqs);
    showToast('Blood request submitted!','success');
    document.getElementById('bloodReqForm').reset();
    renderMyRequests();
    renderStats();
    renderDonorMatches(bt);
  });
}

/* ── My requests ── */
function renderMyRequests(search){
  var el = document.getElementById('myReqList');
  if (!el) return;
  var u    = BB.getSession() || currentUser;
  var reqs = BB.getRequests().filter(function(r){ return r.userId===u.id; }).sort(function(a,b){ return b.createdAt.localeCompare(a.createdAt); });
  if (search) reqs = reqs.filter(function(r){ return r.bloodType.toLowerCase().indexOf(search)!==-1||r.location.toLowerCase().indexOf(search)!==-1; });
  if (reqs.length===0){ el.innerHTML='<div class="db-empty">No requests yet. Submit one above.</div>'; return; }

  var SC = {pending:'#d97706',approved:'#16a34a',rejected:'#d62828'};
  var SB = {pending:'#fef3c7',approved:'#dcfce7',rejected:'#fee2e2'};
  el.innerHTML = '<div class="req-list">'+reqs.map(function(r){
    var d = new Date(r.createdAt).toLocaleDateString('en-MY',{day:'numeric',month:'short',year:'numeric'});
    var delBtn = r.status==='pending' ? '<button class="req-del-btn" data-id="'+r.id+'">🗑 Delete</button>' : '';
    return '<div class="req-card">'+
      '<div class="req-card-top">'+
        '<div class="req-blood">'+r.bloodType+'</div>'+
        '<div class="req-meta"><strong>'+r.bloodType+' Needed</strong><span>📅 '+d+'</span></div>'+
        '<span class="req-status" style="color:'+SC[r.status]+';background:'+SB[r.status]+'">'+cap(r.status)+'</span>'+
      '</div>'+
      '<div class="req-card-body"><span>📍 '+r.location+'</span><span>📞 '+r.contact+'</span>'+(r.note?'<span>📝 '+r.note+'</span>':'')+
      '</div>'+
      (r.status==='pending'?'<div class="req-actions">'+delBtn+'</div>':'')+
    '</div>';
  }).join('')+'</div>';

  el.querySelectorAll('.req-del-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      if (!confirm('Delete this request?')) return;
      var id = parseInt(btn.dataset.id);
      BB.saveRequests(BB.getRequests().filter(function(r){ return r.id!==id; }));
      showToast('Request deleted.','info');
      renderMyRequests(search);
      renderStats();
    });
  });
}

/* ── Donor matches ── */
function renderDonorMatches(bt){
  var el  = document.getElementById('matchList');
  var hd  = document.getElementById('matchHeading');
  if (!el) return;
  var users   = BB.getUsers();
  var compat  = COMPAT[bt] || [];
  var donors  = users.filter(function(u){ return u.role==='donor' && u.status==='approved' && compat.indexOf(u.bloodType)!==-1; });
  if (hd) hd.textContent = 'Compatible Donors for '+bt+' ('+donors.length+' found)';
  if (donors.length===0){ el.innerHTML='<div class="db-empty">No approved compatible donors found for '+bt+'.</div>'; return; }
  var BTC = {'A+':'#e74c3c','A-':'#c0392b','B+':'#3498db','B-':'#2980b9','AB+':'#9b59b6','AB-':'#8e44ad','O+':'#27ae60','O-':'#1a8a4a'};
  el.innerHTML='<div class="match-list">'+donors.map(function(d){
    return '<div class="match-card">'+
      '<div class="match-avatar" style="background:'+(BTC[d.bloodType]||'#d62828')+'">'+d.bloodType+'</div>'+
      '<div class="match-info"><strong>'+d.firstName+' '+d.lastName+'</strong><span>📍 '+d.state+' · 📞 '+d.phone+'</span></div>'+
      '<div class="match-compat">Donates to <strong>'+bt+'</strong></div>'+
    '</div>';
  }).join('')+'</div>';
}

/* ── Map (graceful fallback) ── */
function renderMap(){
  var el = document.getElementById('mapContainer');
  if (!el) return;
  el.innerHTML='<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;"><div style="font-size:2.5rem;">🗺️</div><div style="color:rgba(255,255,255,.6);font-size:.9rem;text-align:center;padding:0 2rem;">Add a Google Maps API key to <code>dashboard.html</code> to activate the interactive map.</div></div>';
  /* Donor list fallback */
  var fb = document.getElementById('mapFallback');
  if (!fb) return;
  var users  = BB.getUsers().filter(function(u){ return u.role==='donor' && u.status==='approved'; });
  var BTC    = {'A+':'#e74c3c','A-':'#c0392b','B+':'#3498db','B-':'#2980b9','AB+':'#9b59b6','AB-':'#8e44ad','O+':'#27ae60','O-':'#1a8a4a'};
  if (users.length===0) return;
  fb.innerHTML = '<div style="font-family:var(--font-head);font-size:1.1rem;color:var(--dark);margin-bottom:.8rem;">All Approved Donors</div>'+
    '<div style="display:flex;flex-direction:column;gap:.7rem;">'+
    users.map(function(d){
      return '<div style="display:flex;align-items:center;gap:12px;padding:10px 14px;background:var(--cream);border-radius:8px;border:1px solid var(--border);">'+
        '<div style="width:40px;height:40px;border-radius:50%;background:'+(BTC[d.bloodType]||'#d62828')+';display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:.82rem;flex-shrink:0;">'+d.bloodType+'</div>'+
        '<div><div style="font-weight:600;font-size:.9rem;color:var(--dark);">'+d.firstName+' '+d.lastName+'</div>'+
        '<div style="font-size:.8rem;color:var(--muted);">📍 '+d.state+' · 📞 '+d.phone+'</div></div>'+
      '</div>';
    }).join('')+
    '</div>';
}

/* ── Edit profile ── */
function renderEditProfile(){
  var el = document.getElementById('editProfileContainer');
  if (!el) return;
  var u  = BB.getSession() || currentUser;
  var sts= ['Kuala Lumpur','Selangor','Penang','Johor','Perak','Sabah','Sarawak','Kedah','Kelantan','Melaka','Negeri Sembilan','Pahang','Perlis','Putrajaya','Terengganu'];
  var bts= ['A+','A-','B+','B-','AB+','AB-','O+','O-'];

  el.innerHTML=
    '<div class="edit-grid">'+
      '<div class="db-card">'+
        '<div class="db-card-title">✏️ Edit Profile</div>'+
        '<form class="bb-form" id="editProfileForm">'+
          '<div class="bb-row">'+
            '<div class="bb-grp"><label>First Name</label><input class="bb-input" id="ep_fn" value="'+u.firstName+'"/></div>'+
            '<div class="bb-grp"><label>Last Name</label><input class="bb-input" id="ep_ln" value="'+u.lastName+'"/></div>'+
          '</div>'+
          '<div class="bb-grp"><label>Phone</label><input class="bb-input" id="ep_ph" value="'+u.phone+'"/></div>'+
          '<div class="bb-row">'+
            '<div class="bb-grp"><label>Blood Type</label><select class="bb-input" id="ep_bt">'+bts.map(function(t){ return '<option'+(t===u.bloodType?' selected':'')+'>'+t+'</option>'; }).join('')+'</select></div>'+
            '<div class="bb-grp"><label>State</label><select class="bb-input" id="ep_st">'+sts.map(function(s){ return '<option'+(s===u.state?' selected':'')+'>'+s+'</option>'; }).join('')+'</select></div>'+
          '</div>'+
          '<div style="display:flex;gap:.8rem;flex-wrap:wrap;">'+
            '<button class="bb-btn" type="submit">💾 Save Changes</button>'+
            '<button class="btn-geo" type="button" id="geoBtn">📍 Auto-detect State</button>'+
          '</div>'+
        '</form>'+
      '</div>'+
      '<div class="db-card">'+
        '<div class="db-card-title">🔒 Change Password</div>'+
        '<form class="bb-form" id="changePwForm">'+
          '<div class="bb-grp"><label>Current Password</label><input class="bb-input" id="cp_cur" type="password" placeholder="••••••••"/></div>'+
          '<div class="bb-grp"><label>New Password</label><input class="bb-input" id="cp_new" type="password" placeholder="Min. 8 characters"/></div>'+
          '<div class="bb-grp"><label>Confirm New Password</label><input class="bb-input" id="cp_cnf" type="password" placeholder="Re-enter new password"/></div>'+
          '<button class="bb-btn" type="submit">🔑 Update Password</button>'+
        '</form>'+
        '<div class="danger-zone">'+
          '<p>⚠️ Delete your account permanently:</p>'+
          '<button class="btn-danger" id="deleteAccBtn">🗑 Delete My Account</button>'+
        '</div>'+
      '</div>'+
    '</div>';

  document.getElementById('editProfileForm').addEventListener('submit', function(e){
    e.preventDefault();
    var users = BB.getUsers();
    var idx   = users.findIndex(function(x){ return x.id===(BB.getSession()||{}).id; });
    if (idx===-1) return;
    users[idx].firstName = document.getElementById('ep_fn').value.trim() || users[idx].firstName;
    users[idx].lastName  = document.getElementById('ep_ln').value.trim() || users[idx].lastName;
    users[idx].phone     = document.getElementById('ep_ph').value.trim() || users[idx].phone;
    users[idx].bloodType = document.getElementById('ep_bt').value;
    users[idx].state     = document.getElementById('ep_st').value;
    BB.saveUsers(users);
    BB.saveSession(users[idx]);
    currentUser = users[idx];
    showToast('Profile updated!','success');
    renderProfile();
    renderStats();
  });

  document.getElementById('changePwForm').addEventListener('submit', function(e){
    e.preventDefault();
    var cur = document.getElementById('cp_cur').value;
    var nw  = document.getElementById('cp_new').value;
    var cnf = document.getElementById('cp_cnf').value;
    var u2  = BB.getSession();
    var users = BB.getUsers();
    var idx   = users.findIndex(function(x){ return x.id===u2.id; });
    if (idx===-1) return;
    if (users[idx].password !== cur){ showToast('Current password incorrect.','error'); return; }
    if (nw.length < 8){ showToast('New password must be at least 8 characters.','error'); return; }
    if (nw !== cnf){ showToast('New passwords do not match.','error'); return; }
    users[idx].password = nw;
    BB.saveUsers(users);
    showToast('Password changed!','success');
    document.getElementById('changePwForm').reset();
  });

  document.getElementById('geoBtn').addEventListener('click', function(){
    if (!navigator.geolocation){ showToast('Geolocation not supported.','warning'); return; }
    showToast('Detecting location…','info',2000);
    navigator.geolocation.getCurrentPosition(function(pos){
      var lat = pos.coords.latitude, lng = pos.coords.longitude;
      var bounds = [
        {s:'Kuala Lumpur',   la:[3.05,3.25],   lo:[101.58,101.75]},
        {s:'Selangor',       la:[2.70,3.90],   lo:[100.95,101.90]},
        {s:'Penang',         la:[5.10,5.55],   lo:[100.15,100.55]},
        {s:'Johor',          la:[1.20,2.45],   lo:[102.60,104.40]},
        {s:'Perak',          la:[3.60,5.80],   lo:[100.30,101.80]},
        {s:'Kelantan',       la:[4.70,6.30],   lo:[101.55,102.60]},
        {s:'Terengganu',     la:[3.80,5.85],   lo:[102.40,103.50]},
        {s:'Pahang',         la:[2.70,4.70],   lo:[101.65,103.60]},
        {s:'Negeri Sembilan',la:[2.45,3.05],   lo:[101.75,102.65]},
        {s:'Melaka',         la:[2.10,2.50],   lo:[101.90,102.60]},
        {s:'Kedah',          la:[5.50,6.70],   lo:[100.00,101.00]},
        {s:'Perlis',         la:[6.30,6.70],   lo:[100.00,100.50]},
        {s:'Putrajaya',      la:[2.88,2.98],   lo:[101.65,101.75]},
        {s:'Sabah',          la:[4.00,7.40],   lo:[115.20,119.30]},
        {s:'Sarawak',        la:[0.85,5.00],   lo:[109.60,115.60]}
      ];
      var match = null;
      for (var i=0;i<bounds.length;i++){
        var b=bounds[i];
        if (lat>=b.la[0]&&lat<=b.la[1]&&lng>=b.lo[0]&&lng<=b.lo[1]){ match=b.s; break; }
      }
      if (match){
        document.getElementById('ep_st').value = match;
        showToast('State detected: '+match,'success');
      } else {
        showToast('Could not detect state. Please select manually.','warning');
      }
    }, function(){ showToast('Location access denied.','warning'); });
  });

  document.getElementById('deleteAccBtn').addEventListener('click', function(){
    var pw = prompt('Enter your password to confirm deletion:');
    if (!pw) return;
    var u2    = BB.getSession();
    var users = BB.getUsers();
    var user  = users.find(function(x){ return x.id===u2.id; });
    if (!user || user.password !== pw){ showToast('Incorrect password.','error'); return; }
    BB.saveUsers(users.filter(function(x){ return x.id!==u2.id; }));
    BB.clearSession();
    showToast('Account deleted. Goodbye!','info',3000);
    setTimeout(function(){ window.location.href='index.html'; },1500);
  });
}

/* Search wiring */
document.addEventListener('DOMContentLoaded', function(){
  var s = document.getElementById('reqSearch');
  if (s) s.addEventListener('input', function(){ renderMyRequests(s.value.toLowerCase()); });
  var f = document.getElementById('donorFilter');
  if (f) f.addEventListener('change', function(){ renderDonorMatches(f.value); });
});

function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }

/* Expose for inline calls */
window.goTab = goTab;
window.renderDonorMatches = renderDonorMatches;
