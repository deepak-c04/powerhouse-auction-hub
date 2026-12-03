(function(){
  var body=document.body;
  if(!body)return;
  var sport=body.dataset.sport||(/\/kabaddi\//.test(location.pathname)?"kabaddi":"");
  var storageKey="ph-arena-selection:"+sport;
  function colorOf(tile){
    if(sport==="ipl")return tile.getAttribute("data-c")||"";
    return tile.style.getPropertyValue(sport==="kabaddi"?"--c":"--a").trim();
  }
  function rgbOf(color){
    var m=/^#([\da-f]{3}|[\da-f]{6})$/i.exec(color||"");
    if(!m)return "";
    var hex=m[1];
    if(hex.length===3)hex=hex.split("").map(function(c){return c+c}).join("");
    return parseInt(hex.slice(0,2),16)+","+parseInt(hex.slice(2,4),16)+","+parseInt(hex.slice(4,6),16);
  }
  function pointOf(tile){
    var r=tile.getBoundingClientRect();
    return {x:Math.max(8,Math.min(92,(r.left+r.width/2)/innerWidth*100)),y:Math.max(12,Math.min(72,(r.top+r.height/2)/innerHeight*100))};
  }
  function setLight(rgb,point){
    if(!rgb)return;
    body.style.setProperty("--ph-franchise-rgb",rgb);
    body.style.setProperty("--ph-glow-x",point.x+"%");
    body.style.setProperty("--ph-glow-y",point.y+"%");
  }
  function save(rgb,point){
    if(!rgb)return;
    try{sessionStorage.setItem(storageKey,JSON.stringify({rgb:rgb,x:point.x,y:point.y}))}catch(e){}
    setLight(rgb,point);
  }
  function savedLight(){
    try{
      var value=JSON.parse(sessionStorage.getItem(storageKey)||"null");
      if(value&&/^\d{1,3},\d{1,3},\d{1,3}$/.test(value.rgb))return {rgb:value.rgb,x:Number(value.x)||50,y:Number(value.y)||34};
    }catch(e){}
    return null;
  }
  if(!body.classList.contains("ph-home")){
    if(sport==="kabaddi"&&/\/kabaddi\/teams\.html$/.test(location.pathname))body.addEventListener("click",function(e){
      var tile=e.target.closest(".tm[style*=\"--c\"]");
      if(tile)save(rgbOf(colorOf(tile)),pointOf(tile));
    });
    return;
  }
  var selector=sport==="ipl"?".fp[data-c]":sport==="wpl"||sport==="bbl"?".hm-t[style*=\"--a\"]":".tm[style*=\"--c\"]";
  var chosen=body.querySelector(sport==="ipl"?".fp.on[data-c]":sport==="kabaddi"?".tm.on[style*=\"--c\"]":".__no_default_team__");
  var stored=savedLight();
  function apply(tile,persist){
    var rgb=rgbOf(colorOf(tile));
    if(!rgb)return;
    var point=pointOf(tile);
    if(persist){stored={rgb:rgb,x:point.x,y:point.y};save(rgb,point)}else setLight(rgb,point);
  }
  function restore(){
    if(chosen&&chosen.isConnected)apply(chosen,true);
    else if(stored)setLight(stored.rgb,stored);
    else{
      body.style.removeProperty("--ph-franchise-rgb");
      body.style.removeProperty("--ph-glow-x");
      body.style.removeProperty("--ph-glow-y");
    }
  }
  function tileFor(target){return target&&target.closest?target.closest(selector):null}
  body.addEventListener("pointerover",function(e){var tile=tileFor(e.target);if(tile)apply(tile,false)});
  body.addEventListener("pointerout",function(e){var tile=tileFor(e.target);if(tile&&(!e.relatedTarget||!tile.contains(e.relatedTarget)))restore()});
  body.addEventListener("focusin",function(e){var tile=tileFor(e.target);if(tile)apply(tile,false)});
  body.addEventListener("focusout",function(e){var tile=tileFor(e.target);if(tile&&(!e.relatedTarget||!tile.contains(e.relatedTarget)))restore()});
  body.addEventListener("click",function(e){var tile=tileFor(e.target);if(tile){chosen=tile;apply(tile,true)}});
  restore();
})();
