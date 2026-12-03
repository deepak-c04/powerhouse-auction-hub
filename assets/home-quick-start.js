(function(){
  var dock=document.querySelector('.ph-quick-dock');
  var hero=document.querySelector('.hero, .hm-hero');
  if(!dock||!hero)return;
  if(!('IntersectionObserver' in window)){dock.classList.add('is-visible');return}
  var observer=new IntersectionObserver(function(entries){
    dock.classList.toggle('is-visible',!entries[0].isIntersecting);
  },{threshold:0});
  observer.observe(hero);
})();
