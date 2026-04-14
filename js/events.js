/* =====================================================
   events.js  —  Events page
   Requires: app.js
   ===================================================== */

var SEED_EVENTS = [
  {id:'ev001',title:'National Blood Donation Day 2024 at HUKM',date:'2024-07-15',time:'9:00 AM – 4:00 PM',location:'HUKM, Kuala Lumpur',state:'Kuala Lumpur',description:"Join Malaysia's largest annual blood donation campaign at HUKM. All blood types needed. Free refreshments and health screening provided.",status:'open',featured:true,organiser:'Ministry of Health Malaysia',image:'https://images.unsplash.com/photo-1615461066159-fea0960485d5?w=800&q=80'},
  {id:'ev002',title:'University Malaya Blood Drive',date:'2024-08-03',time:'8:00 AM – 2:00 PM',location:'UM Medical Centre',state:'Kuala Lumpur',description:'Students and staff are invited to donate at UM Medical Centre. Walk-ins welcome.',status:'open',featured:false,organiser:'University Malaya',image:'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600&q=80'},
  {id:'ev003',title:'Penang Community Health Fair',date:'2024-08-10',time:'9:00 AM – 5:00 PM',location:'Georgetown, Penang',state:'Penang',description:'Full-day health awareness event with blood donation, free check-ups, and wellness talks.',status:'soon',featured:false,organiser:'Penang State Health Dept.',image:'https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=600&q=80'},
  {id:'ev004',title:'Corporate Donation Drive – KLCC',date:'2024-08-17',time:'10:00 AM – 3:00 PM',location:'KLCC, Kuala Lumpur',state:'Kuala Lumpur',description:'A collaboration between corporations in KLCC to encourage workplace blood donation culture.',status:'open',featured:false,organiser:'KLCC Corporate Alliance',image:'https://images.unsplash.com/photo-1631815589968-fdb09a223b1e?w=600&q=80'},
  {id:'ev005',title:'Red Cross Youth Chapter Drive',date:'2024-08-22',time:'8:00 AM – 1:00 PM',location:'Shah Alam, Selangor',state:'Selangor',description:'Young donors aged 17–25 encouraged to participate in this Red Cross organised campaign.',status:'full',featured:false,organiser:'Malaysian Red Crescent',image:'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=600&q=80'},
  {id:'ev006',title:'Hospital Putrajaya Monthly Drive',date:'2024-09-05',time:'8:00 AM – 4:00 PM',location:'Hospital Putrajaya',state:'Putrajaya',description:'Monthly recurring drive at Hospital Putrajaya. O- and B+ urgently needed this month.',status:'open',featured:false,organiser:'Hospital Putrajaya',image:'https://images.unsplash.com/photo-1584515933487-779824d29309?w=600&q=80'},
  {id:'ev007',title:'Johor Bahru Blood Awareness Week',date:'2024-09-14',time:'All Day',location:'Johor Bahru, Johor',state:'Johor',description:'Week-long awareness campaign with multiple donation points across Johor Bahru.',status:'soon',featured:false,organiser:'Johor Health Authority',image:'https://images.unsplash.com/photo-1617791160505-6f00504e3519?w=600&q=80'}
];

function getEvents(){
  var stored = BB.getEvents();
  if (!stored){ BB.saveEvents(SEED_EVENTS); return SEED_EVENTS; }
  return stored;
}
function isReg(evId){
  var sess = BB.getSession();
  if (!sess) return false;
  return BB.getRegs().some(function(r){ return r.eventId===evId && r.userId===sess.id; });
}

document.addEventListener('DOMContentLoaded', function(){
  var filter = 'all';

  document.querySelectorAll('.filter-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      document.querySelectorAll('.filter-btn').forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      filter = btn.dataset.filter || 'all';
      renderGrid();
    });
  });

  renderGrid();

  /* Submit event modal */
  var submitBtn = document.getElementById('submitEvtBtn');
  var overlay   = document.getElementById('evtModal');
  var closeBtn  = document.getElementById('evtModalClose');
  var form      = document.getElementById('submitEvtForm');

  if (submitBtn) submitBtn.addEventListener('click', function(){
    if (!BB.getSession()){ showToast('Please log in to submit an event.','info'); window.location.href='login.html'; return; }
    if (overlay) overlay.classList.add('open');
  });
  if (closeBtn) closeBtn.addEventListener('click', function(){ overlay.classList.remove('open'); });
  if (overlay)  overlay.addEventListener('click', function(e){ if(e.target===overlay) overlay.classList.remove('open'); });

  if (form) form.addEventListener('submit', function(e){
    e.preventDefault();
    var g = function(id){ return (document.getElementById(id)||{}).value||''; };
    var sess = BB.getSession();
    var evs  = getEvents();
    evs.push({
      id:'ev'+Date.now(), title:g('m_title'), date:g('m_date'), time:g('m_time'),
      location:g('m_loc'), state:g('m_state'), description:g('m_desc'),
      organiser:sess.firstName+' '+sess.lastName, status:'soon', featured:false,
      image:'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600&q=80'
    });
    BB.saveEvents(evs);
    showToast('Event submitted!','success');
    overlay.classList.remove('open');
    form.reset();
    renderGrid();
  });

  function renderGrid(){
    var grid = document.getElementById('eventsGrid');
    if (!grid) return;
    var evs  = getEvents().filter(function(e){ return !e.featured; });
    if (filter==='open') evs = evs.filter(function(e){ return e.status==='open'; });
    else if (filter==='soon') evs = evs.filter(function(e){ return e.status==='soon'; });
    else if (filter!=='all') evs = evs.filter(function(e){ return e.state===filter; });

    if (evs.length===0){ grid.innerHTML='<div class="db-empty" style="grid-column:1/-1">No events match this filter.</div>'; return; }
    var SM = {open:'s-open',soon:'s-soon',full:'s-full'};
    var SL = {open:'Open', soon:'Coming Soon', full:'Full'};
    grid.innerHTML = evs.map(function(ev){
      var reg  = isReg(ev.id);
      var dis  = (ev.status==='full'||reg) ? 'disabled' : '';
      var lbl  = reg ? '✓ Registered' : (ev.status==='full' ? 'Full' : 'Register');
      var d    = ev.date ? new Date(ev.date+'T00:00:00').toLocaleDateString('en-MY',{day:'numeric',month:'short',year:'numeric'}) : '';
      return '<div class="event-card">'+
        '<div class="ev-img"><img src="'+ev.image+'" alt="'+ev.title+'" loading="lazy"/>'+
          '<span class="ev-status '+(SM[ev.status]||'')+'">'+SL[ev.status]+'</span></div>'+
        '<div class="ev-body"><div class="ev-date">🗓 '+d+'</div><h4>'+ev.title+'</h4><p>'+ev.description.slice(0,100)+'…</p></div>'+
        '<div class="ev-footer"><span class="ev-loc">📍 '+ev.location+'</span>'+
          '<button class="ev-reg-btn" '+dis+' data-id="'+ev.id+'">'+lbl+'</button></div>'+
      '</div>';
    }).join('');

    grid.querySelectorAll('.ev-reg-btn:not([disabled])').forEach(function(btn){
      btn.addEventListener('click', function(){
        var sess = BB.getSession();
        if (!sess){ showToast('Please log in to register.','info'); window.location.href='login.html'; return; }
        var regs = BB.getRegs();
        regs.push({eventId:btn.dataset.id, userId:sess.id, userName:sess.firstName+' '+sess.lastName, registeredAt:new Date().toISOString()});
        BB.saveRegs(regs);
        showToast('Registered for event!','success');
        btn.textContent='✓ Registered'; btn.disabled=true;
      });
    });
  }
});
