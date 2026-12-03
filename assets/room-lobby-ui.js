(function(){
  'use strict';
  var lobby=document.getElementById('v-lobby');
  if(!lobby||lobby.dataset.readinessReady)return;
  var grid=lobby.querySelector('.grid.g2'),lp=document.getElementById('lp'),lt=document.getElementById('lt');
  var copy=document.getElementById('cp'),start=document.getElementById('go'),note=document.getElementById('gn');
  if(!grid||!lp||!lt||!copy||!start||!note)return;
  lobby.dataset.readinessReady='true';
  var copyLabel=copy.textContent.trim();copy.setAttribute('aria-label','Copy the room invite link');
  var readiness=document.createElement('section');
  readiness.className='lobby-readiness';readiness.setAttribute('aria-label','Room readiness');
  readiness.innerHTML='<div class="lobby-readiness__head"><h2>Room readiness</h2><span class="lobby-readiness__state" id="lobby-ui-connection" role="status" aria-live="polite">Checking connection</span></div><div class="lobby-readiness__stats"><div><span>Teams seated</span><b id="lobby-ui-seated">0</b></div><div><span>Open teams</span><b id="lobby-ui-open">0</b></div><div><span>Your place</span><b id="lobby-ui-place">Choose a team</b></div><div><span>Next step</span><b id="lobby-ui-next">Join a team</b></div></div><p class="lobby-readiness__hint" id="lobby-ui-hint">Share the room code, choose an open team, and start when you’re ready.</p>';
  lobby.insertBefore(readiness,grid);
  var dock=document.createElement('div');dock.className='lobby-action-dock';dock.setAttribute('aria-label','Room actions');document.body.appendChild(dock);
  function placeholder(node){var mark=document.createComment('room action location');node.parentNode.insertBefore(mark,node);return mark}
  var copyHome=placeholder(copy),startHome=placeholder(start),noteHome=placeholder(note);
  function restore(node,mark){if(mark.parentNode)mark.parentNode.insertBefore(node,mark.nextSibling)}
  function layoutActions(){
    if(window.matchMedia('(max-width: 760px)').matches){copy.textContent='Copy invite';dock.append(copy,start,note)}
    else{copy.textContent=copyLabel;restore(copy,copyHome);restore(start,startHome);restore(note,noteHome)}
    dock.classList.toggle('has-no-start',start.style.display==='none');
  }
  function render(){
    document.body.classList.toggle('room-lobby-open',lobby.classList.contains('on'));
    var who=document.getElementById('who'),service=document.getElementById('nodb');
    var status=(who&&who.textContent||'Connecting…').trim(),connection=document.getElementById('lobby-ui-connection');
    var kind=service&&!service.hidden?'unavailable':/^connected/i.test(status)?'online':/offline|unavailable/i.test(status)?'offline':'pending';
    connection.textContent=kind==='unavailable'?'Connection unavailable':kind==='online'?(/read only/i.test(status)?'Connected · read only':'Connected'):kind==='offline'?'Offline':status||'Connecting…';
    connection.classList.toggle('is-online',kind==='online');connection.classList.toggle('is-offline',kind==='offline'||kind==='unavailable');
    var allTeams=lt.querySelectorAll('.tm'),seated=lt.querySelectorAll('.tm.taken,.tm.mine').length;
    document.getElementById('lobby-ui-seated').textContent=seated+' / '+allTeams.length;
    document.getElementById('lobby-ui-open').textContent=String(Math.max(0,allTeams.length-seated));
    var mine=lt.querySelector('.tm.mine'),spectating=document.getElementById('spec');
    document.getElementById('lobby-ui-place').textContent=mine?'Team '+(mine.getAttribute('data-t')||'selected'):spectating&&spectating.classList.contains('on')?'Spectating':'Choose a team';
    var host=start.style.display!=='none',next=host?(start.disabled?(note.textContent.trim()||'Choose a team to start'):'Host can start the auction'):'Waiting for the host';
    document.getElementById('lobby-ui-next').textContent=kind==='unavailable'?'Reconnect to the room':next;
    document.getElementById('lobby-ui-hint').textContent=kind==='unavailable'?'Room service is unavailable. Reconnect before relying on live room updates.':host?(start.disabled?'Pick an open franchise to enable the start control.':(note.textContent.trim()||'Invite friends, then start when you are ready.')):'Choose a franchise, then wait for the host to start.';
    layoutActions();
  }
  var observer=new MutationObserver(function(){requestAnimationFrame(render)});
  [lobby,document.getElementById('who'),document.getElementById('nodb'),document.getElementById('lc'),lp,lt,start,note,document.getElementById('spec')].forEach(function(node){if(node)observer.observe(node,{childList:true,subtree:true,characterData:true,attributes:true})});
  window.addEventListener('resize',layoutActions,{passive:true});
  render();
})();
