/* Official A8 materials for site 008. The HTML in this bank is kept verbatim. */
(function(){
'use strict';
const registry={
  "3T26WS+D5X7PM+3AW0+61RIA": {
    "name": "ミイダス",
    "html": "<a href=\"https://px.a8.net/svt/ejp?a8mat=3T26WS+D5X7PM+3AW0+6F1WH\" rel=\"nofollow\">\n<img border=\"0\" width=\"300\" height=\"250\" alt=\"\" src=\"https://www23.a8.net/svt/bgt?aid=230209660796&wid=008&eno=01&mid=s00000015408001078000&mc=1\"></a>\n<img border=\"0\" width=\"1\" height=\"1\" src=\"https://www14.a8.net/0.gif?a8mat=3T26WS+D5X7PM+3AW0+6F1WH\" alt=\"\">"
  },
  "4B650G+75SV4A+5O7E+BY642": {
    "name": "ワンキャリア転職",
    "html": "<a href=\"https://px.a8.net/svt/ejp?a8mat=4B650G+75SV4A+5O7E+BXB8X\" rel=\"nofollow\">\n<img border=\"0\" width=\"300\" height=\"250\" alt=\"\" src=\"https://www26.a8.net/svt/bgt?aid=260626912433&wid=008&eno=01&mid=s00000026465002003000&mc=1\"></a>\n<img border=\"0\" width=\"1\" height=\"1\" src=\"https://www18.a8.net/0.gif?a8mat=4B650G+75SV4A+5O7E+BXB8X\" alt=\"\">"
  },
  "4B7WD2+AHGZPM+5WEE+5ZMCI": {
    "name": "キャリナビ",
    "html": "<a href=\"https://px.a8.net/svt/ejp?a8mat=4B7WD2+AHGZPM+5WEE+5ZEMP\" rel=\"nofollow\">\n<img border=\"0\" width=\"300\" height=\"250\" alt=\"\" src=\"https://www23.a8.net/svt/bgt?aid=260709014634&wid=008&eno=01&mid=s00000027527001005000&mc=1\"></a>\n<img border=\"0\" width=\"1\" height=\"1\" src=\"https://www18.a8.net/0.gif?a8mat=4B7WD2+AHGZPM+5WEE+5ZEMP\" alt=\"\">"
  }
};
const path=location.pathname.split('/').pop();
if (['sanjudai.html','careerconsultation.html','privacy.html'].includes(path)) return;
const css=document.createElement('style');
css.textContent='.site-official-banner{margin:16px 0;text-align:center;padding:10px 0;border-top:1px solid #e5e9f0}.site-official-banner figcaption{font-size:13px;font-weight:700;margin-bottom:8px}.site-official-banner>div{overflow-x:auto;text-align:center;padding:4px}.site-official-banner a{display:block;width:300px;max-width:none;margin-inline:auto}.site-official-banner a:focus-visible{outline:3px solid #155e75;outline-offset:2px}';
document.head.append(css);
let queued=false;
function alreadyIncluded(key){
  return Array.from(document.querySelectorAll('.site-official-banner')).some(x=>x.dataset.bannerKey===key && x.getClientRects().length);
}
function render(){
  queued=false;
  const links=document.querySelectorAll('a[href^="https://px.a8.net/svt/ejp?"]');
  for(const a of links){
    const host=a.closest('details');
    if(a.closest('.site-official-banner, .official-ad, template') || a.querySelector('img') || (host&&!host.open) || !a.getClientRects().length) continue;
    const url=new URL(a.href);
    const code=(url.search.match(/[?&]a8mat=([^&]+)/)||[])[1];
    if(!code || !Object.hasOwn(registry,code) || alreadyIncluded(code)) continue;
    const material=registry[code];
    const fig=document.createElement('figure');
    fig.className='site-official-banner';
    fig.dataset.bannerKey=code;
    const caption=document.createElement('figcaption');
    caption.textContent='【PR】'+material.name+'の公式広告';
    const holder=document.createElement('div');
    holder.innerHTML=material.html;
    fig.append(caption,holder);
    if(a.closest('p') && a.closest('p').children.length<8) a.closest('p').after(fig);
    else if(a.closest('li')) a.closest('li').append(fig);
    else a.after(fig);
  }
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(render);}}
document.addEventListener('toggle',schedule,true);
new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open','class']});
schedule();
})();
