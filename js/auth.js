/* =====================================================
   auth.js  —  Login & Register form handlers
   Requires: app.js loaded first
   ===================================================== */

document.addEventListener('DOMContentLoaded', function () {

  var page = window.location.pathname.split('/').pop() || 'index.html';

  /* ── Redirect logged-in users away from auth pages ── */
  if (page === 'login.html' || page === 'register.html') {
    var sess = BB.getSession();
    if (sess) {
      window.location.href = (sess.role === 'admin') ? 'admin.html' : 'dashboard.html';
      return;
    }
  }

  /* ── Password visibility toggles ── */
  document.querySelectorAll('.toggle-pw').forEach(function(btn){
    btn.addEventListener('click', function(){
      var inp = document.getElementById(btn.dataset.target);
      if (inp) inp.type = (inp.type === 'password') ? 'text' : 'password';
    });
  });

  /* ══════════════════════════
     LOGIN FORM
  ══════════════════════════ */
  var loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', function(e){
      e.preventDefault();

      var emailVal = (document.getElementById('loginEmail').value || '').trim();
      var pwVal    = (document.getElementById('loginPw').value    || '');
      var ok = true;

      /* Validate */
      if (!emailVal) {
        setHint('loginEmailHint', 'Email is required.', true); ok = false;
      } else { setHint('loginEmailHint', '', false); }

      if (!pwVal) {
        setHint('loginPwHint', 'Password is required.', true); ok = false;
      } else { setHint('loginPwHint', '', false); }

      if (!ok) return;

      /* Admin shortcut */
      if (emailVal === 'admin' && pwVal === 'admin') {
        BB.saveSession({id:0, firstName:'Admin', lastName:'', email:'admin', role:'admin', bloodType:'', state:'', phone:'', status:'approved'});
        showToast('Welcome, Admin!', 'success');
        setTimeout(function(){ window.location.href = 'admin.html'; }, 700);
        return;
      }

      /* Normal user */
      var users = BB.getUsers();
      var user  = null;
      for (var i=0; i<users.length; i++) {
        if (users[i].email === emailVal.toLowerCase() && users[i].password === pwVal) {
          user = users[i]; break;
        }
      }

      if (!user) {
        showToast('Invalid email or password.', 'error');
        setHint('loginPwHint', 'Incorrect credentials.', true);
        return;
      }
      if (user.status === 'pending') {
        showToast('Your account is pending admin approval.', 'warning', 5000);
        return;
      }
      if (user.status === 'rejected') {
        showToast('Your account has been rejected. Contact support.', 'error', 5000);
        return;
      }

      BB.saveSession(user);
      showToast('Welcome back, ' + user.firstName + '!', 'success');
      setTimeout(function(){ window.location.href = 'dashboard.html'; }, 700);
    });
  }

  /* ══════════════════════════
     REGISTER FORM
  ══════════════════════════ */
  var regForm = document.getElementById('registerForm');
  if (regForm) {
    regForm.addEventListener('submit', function(e){
      e.preventDefault();
      var ok = true;

      var g  = function(id){ var el=document.getElementById(id); return el ? el.value.trim() : ''; };
      var fn = g('regFirst');  var ln = g('regLast');
      var em = g('regEmail');  var ph = g('regPhone');
      var bt = g('regBlood');  var st = g('regState');
      var ro = g('regRole');
      var pw = g('regPw');     var cpw= g('regPwConfirm');
      var tc = document.getElementById('regTerms');

      if (!fn)  { setHint('h_first', 'Required.', true);  ok=false; } else { setHint('h_first', '', false); }
      if (!ln)  { setHint('h_last',  'Required.', true);  ok=false; } else { setHint('h_last',  '', false); }
      if (!em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { setHint('h_email','Valid email required.',true); ok=false; } else { setHint('h_email','',false); }
      if (!ph)  { setHint('h_phone', 'Required.', true);  ok=false; } else { setHint('h_phone', '', false); }
      if (!bt)  { setHint('h_blood', 'Required.', true);  ok=false; } else { setHint('h_blood', '', false); }
      if (!st)  { setHint('h_state', 'Required.', true);  ok=false; } else { setHint('h_state', '', false); }
      if (!ro)  { setHint('h_role',  'Required.', true);  ok=false; } else { setHint('h_role',  '', false); }
      if (!pw || pw.length < 8) { setHint('h_pw', 'Min. 8 characters.', true); ok=false; } else { setHint('h_pw', '✓ Good', false); }
      if (cpw !== pw) { setHint('h_cpw', 'Passwords do not match.', true); ok=false; } else if (cpw) { setHint('h_cpw', '✓ Match', false); }
      if (tc && !tc.checked) { setHint('h_terms', 'You must agree to the terms.', true); ok=false; } else if (tc) { setHint('h_terms', '', false); }

      if (!ok) return;

      /* Duplicate email */
      var users = BB.getUsers();
      for (var i=0; i<users.length; i++) {
        if (users[i].email === em.toLowerCase()) {
          showToast('An account with this email already exists.', 'error');
          setHint('h_email', 'Email already registered.', true);
          return;
        }
      }

      var newUser = {
        id        : Date.now(),
        firstName : fn, lastName: ln,
        email     : em.toLowerCase(), phone: ph,
        bloodType : bt, state: st, role: ro,
        status    : 'pending',
        password  : pw,
        createdAt : new Date().toISOString()
      };
      users.push(newUser);
      BB.saveUsers(users);
      showToast('Account created! Pending admin approval.', 'success', 5000);
      setTimeout(function(){ window.location.href = 'login.html'; }, 2000);
    });
  }

});

/* Hint helper */
function setHint(id, msg, isErr) {
  var el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.className   = 'form-hint' + (isErr ? ' err' : (msg ? ' ok' : ''));
}
