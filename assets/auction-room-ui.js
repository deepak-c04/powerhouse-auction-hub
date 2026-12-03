(function(){
  'use strict';
  var auction=document.getElementById('v-auc');
  if(!auction||auction.dataset.panelTabsReady)return;
  var side=auction.querySelector(':scope > .grid > div:nth-child(2)');
  if(!side)return;
  var entries=[
    {id:'room-panel-teams',label:'Teams',panel:side.querySelector('.room-team-card'),count:function(){return (document.getElementById('team-count')||{}).textContent.trim()}},
    {id:'bid-activity',label:'Bids',panel:side.querySelector('#bid-activity'),count:function(){return String((side.querySelectorAll('#bid-activity-list .room-activity-row')||[]).length||'')}},
    {id:'room-panel-squad',label:'Squad',panel:side.querySelector('.room-squad-card'),count:function(){return (document.getElementById('ms-count')||{}).textContent.trim()}},
    {id:'upn',label:'Next',panel:side.querySelector('#upn'),count:function(){return String((side.querySelectorAll('#upn .row')||[]).length||'')}}
  ].filter(function(x){return x.panel});
  if(entries.length<2)return;
  auction.dataset.panelTabsReady='true';
  var tabs=document.createElement('div');
  tabs.className='room-panel-tabs';
  tabs.setAttribute('aria-label','Auction side panels');
  var active=0,buttons=[];
  entries.forEach(function(entry,index){
    entry.panel.classList.add('room-panel-panel');
    if(!entry.panel.id)entry.panel.id=entry.id;
    entry.panel.setAttribute('aria-label',entry.label);
    var button=document.createElement('button');
    button.type='button';button.id='room-panel-tab-'+index;button.className='room-panel-tab';
    button.setAttribute('aria-controls',entry.panel.id);button.setAttribute('aria-pressed',index===active?'true':'false');
    button.appendChild(document.createTextNode(entry.label));
    var count=document.createElement('span');count.className='room-panel-tab__count';count.setAttribute('aria-hidden','true');button.appendChild(count);
    button.addEventListener('click',function(){active=index;update()});
    tabs.appendChild(button);buttons.push(button);entry.countNode=count;
  });
  side.insertBefore(tabs,side.firstChild);
  function update(){
    entries.forEach(function(entry,index){
      var selected=index===active;buttons[index].setAttribute('aria-pressed',selected?'true':'false');
      entry.panel.classList.toggle('room-panel-active',selected);
      var value=entry.count();entry.countNode.textContent=value?'· '+value:'';
    });
  }
  var observer=new MutationObserver(update);
  entries.forEach(function(entry){observer.observe(entry.panel,{childList:true,subtree:true,characterData:true})});
  update();
})();
