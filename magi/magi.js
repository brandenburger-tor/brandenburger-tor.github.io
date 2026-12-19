var SYS=[{id:'balthasar',name:'BALTHASAR',role:'MAGI-1',engine:'opencode / gemini-4-hydrogen'},
{id:'casper',name:'CASPER',role:'MAGI-2',engine:'opencode / deepseek-v4.1-flash-free'},
{id:'melchior',name:'MELCHIOR',role:'MAGI-3',engine:'Strata serve'},
{id:'artabanza',name:'ARTABAN',role:'AUX',engine:'Melc-L @ G1'}];
var GATE_PASS='magi42';
function pad(n){return String(n).padStart(2,'0')}
function tick(){var d=new Date();document.getElementById('clock').textContent=pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())}
setInterval(tick,1000);tick();
function escapeHtml(x){return String(x).replace(/[&<>"'`]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;'}[c]})}
function formatDateSafe(v){var t=Date.parse(v);if(!isFinite(t))return '--/-- --:--';var d=new Date(t);return pad(d.getMonth()+1)+'/'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())}
function gateInit(){
 var g=document.getElementById('gate');
 var ok=false;try{ok=window.sessionStorage.getItem('magi_gate')==='ok'}catch(e){}
 if(ok){g.hidden=true;return}
 var input=document.getElementById('gateInput');
 var btn=document.getElementById('gateBtn');
 function open(){try{window.sessionStorage.setItem('magi_gate','ok')}catch(e){}g.hidden=true;input.value=''}
 btn.onclick=function(){if(input.value===GATE_PASS){open()}else{document.getElementById('gateErr').textContent='入場パスが違います'}};
 input.addEventListener('keydown',function(ev){if(ev.key==='Enter')btn.click()});
}
gateInit();
function norm(r){var m=SYS.filter(function(s){return s.id===String(r&&r.id)})[0];
 var st=String((r&&r.state)||'idle').toLowerCase();st=(st==='online'||st==='on-line')?'online':(st==='deliberating')?'deliberating':'idle';
 var c=Number(r&&r.confidence);if(!isFinite(c))c=0;if(c>1&&c<=100)c=c/100;c=Math.max(0,Math.min(1,c));
 var v=String((r&&(r.verdict||r.vote))||'').toLowerCase();v=(v==='approve'||v==='reject'||v==='conditional')?v:null;
 return{meta:m||{name:String(r&&r.id||'?'),role:'',id:''},state:st,confidence:c,thought:String((r&&(r.thought||r.thinking))||'').slice(0,20000),verdict:v,entity:String((r&&r.entity)||'')}}
function setProc(hasSt,delib,verdict){var set=function(id,on){var el=document.getElementById(id);if(el){el.className=on?"pstep on":"pstep"}};set("pProp",hasSt);set("pDelib",delib);set("pRes",!!verdict);var c1=document.getElementById("c1"),c2=document.getElementById("c2");if(c1)c1.className=hasSt?"pconn on":"pconn";if(c2)c2.className=(hasSt&&verdict)?"pconn on":"pconn";}
function render(status){
 var systems=Array.isArray(status&&status.systems)?status.systems.map(norm):SYS.map(function(s){return norm({id:s.id})});
 var se=document.getElementById('stmt');se.classList.remove('full');
 se.innerHTML=status&&status.statement?escapeHtml(status.statement):'<span class="note">提訴データなし</span>';
 se.onclick=function(){if(se.scrollHeight>se.clientHeight+4)se.classList.toggle('full');};
 var cluster=document.getElementById('cluster');
 Array.prototype.slice.call(cluster.querySelectorAll('.hex')).forEach(function(n){n.remove()});
 var glyphs={approve:'承認',reject:'否定',conditional:'条件付承認'};var stateLabel={online:'ON-LINE',deliberating:'審議中',idle:'STANDBY'};
 systems.forEach(function(s){var d=document.createElement('div');
  var fill=s.state==='deliberating'?'delib':(s.state==='online'&&s.verdict)?('v-'+s.verdict):(s.state==='online'?'online':'idle');
  d.className='hex '+fill;
  if(s.meta.id)d.classList.add('hex-'+s.meta.id);
  d.innerHTML='<div class="hexName">'+escapeHtml(s.meta.name)+(s.meta.role==='AUX'?' <span class="auxtag">//AUX</span>':'')+'</div>'+
   '<div class="hexRole">'+escapeHtml(s.meta.role)+'</div>'+
   '<div class="hexVerdict">'+(glyphs[s.verdict]||'—')+'</div>'+
   '<div class="hexState">'+stateLabel[s.state]+'</div>'+
   (s.state==='online'?'<div class="hexConf"><div class="hexConfFill" style="width:'+Math.round(s.confidence*100)+'%;background:currentColor"></div></div>':'');
  cluster.appendChild(d)});
 var votes=systems.filter(function(s){return s.state==='online'&&s.verdict});
 var count={approve:0,conditional:0,reject:0};votes.forEach(function(s){count[s.verdict]++});
 var declared=status&&status.decision,dv=String((declared&&declared.verdict)||'').toLowerCase();
 var verdict=null;if(dv==='approved'||dv==='conditional'||dv==='rejected')verdict=dv;
 else if(votes.length){var total=votes.length;verdict='conditional';
  if(count.reject*2>total)verdict='rejected';else if(count.approve===total)verdict='approved';}
 var res=document.getElementById('res');
 if(!verdict){res.textContent='決議未定';res.className='resV vt-none';document.getElementById('tally').hidden=true}
 else{var labels={approved:'可決',rejected:'否決'};verdict=(verdict==='conditional')?'approved':verdict;
  res.textContent=labels[verdict];res.className='resV vt-'+verdict;
  var tl=document.getElementById('tally');tl.hidden=false;tl.innerHTML='<span>approve: '+count.approve+'</span><span>cond: '+count.conditional+'</span><span>reject: '+count.reject+'</span>';
  var bl=Array.isArray(status&&status.ballots)?status.ballots.slice().reverse().slice(0,20):[];
  lastBallots=bl;
  var bel=document.getElementById('ballots');
  bel.innerHTML=bl.length?bl.map(function(b,i){var lab=b.decision==='reject'?'否決':'可決';var col=b.decision==='reject'?'var(--red)':'var(--teal)';
   return '<li class="brow" data-b="'+i+'"><b style="color:'+col+'">'+lab+'</b> <span class="mono bdate">'+formatDateSafe(b.generatedAt)+'</span> — '+escapeHtml(String(b.statement).slice(0,30))+'</li>'}).join(''):'<li class="note">投票記録なし</li>'}
 document.getElementById('statusList').innerHTML=systems.map(function(s){var c=s.state==='online'?'#4fd1c5':s.state==='deliberating'?'#e8b34b':'#39434e';
  var en=s.entity||s.meta.engine;var eng=en?'<span class="mono seng">('+escapeHtml(en)+')</span>':'';
  var tag=s.meta.role.indexOf('MAGI-')===0?('-'+s.meta.role.slice(5)):'';
  return '<div class="srow"><span class="dot" style="background:'+c+'"></span><span>'+escapeHtml(s.meta.name)+tag+' '+eng+'</span><span class="sstate" style="color:'+c+'">'+stateLabel[s.state]+'</span></div>'}).join('');
 setProc(!!(status&&status.statement),systems.some(function(s){return s.state==='deliberating'}),verdict);
 var tel=Array.isArray(status&&status.telemetry)?status.telemetry[0]:(status&&status.telemetry)||null;
 var telBox=document.getElementById('tel');
 if(tel&&typeof tel==='object'){
  var row=function(label,val,pct,valTxt){pct=Math.max(0,Math.min(100,Number(pct)||0));
   return '<div class="tel"><span class="telLabel mono">'+label+'</span><div class="telBar"><i style="width:'+pct+'%"></i></div><span class="telVal mono">'+valTxt+'</span></div>'};
  var parts='';
  if(tel.cpu!=null)parts+=row('CPU',tel.cpu,tel.cpu,tel.cpu+' %');
  if(tel.memPct!=null)parts+=row('RAM',tel.memPct,tel.memPct,String(tel.memUsedGB)+' / '+String(tel.memTotalGB)+' GB');
  if(tel.gpuPct!=null){var gv=tel.gpuPct+' %'+(tel.gpuTempC!=null?' / '+tel.gpuTempC+'°C':'');parts+=row('GPU',tel.gpuPct,tel.gpuPct,gv);}
  telBox.innerHTML=parts||'<div class="note">計測データなし</div>';
 } else telBox.innerHTML='<div class="note">計測データなし</div>';
 var act=systems.filter(function(s){return s.thought}).map(function(s,i){s.ti=i;return s});
 lastThoughts=act;
 document.getElementById('thoughts').innerHTML=act.length?act.map(function(s){return '<div class="tcol" data-i="'+s.ti+'" title="クリックで全文"><div class="tname mono">'+escapeHtml(s.meta.name)+' // '+escapeHtml(s.meta.role)+'</div><div class="ttext">'+escapeHtml(s.thought)+'</div></div>'}).join(''):'<div class="note">審議待機中</div>';
 document.getElementById('err').textContent=''}
function poll(){fetch('status.json?t='+Date.now()).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(render).catch(function(e){document.getElementById('err').textContent='状態の読み取り失敗: '+e.message})}
poll();setInterval(poll,8000);
// 思考の全文をモーダル(別窓風の重ね表示)で開く
var lastThoughts=[];
var lastBallots=[];
document.getElementById('ballots').addEventListener('click',function(ev){var li=ev.target.closest?ev.target.closest('.brow'):null;if(!li)return;
 var b=lastBallots[Number(li.getAttribute('data-b'))];if(!b)return;
 var NL=String.fromCharCode(10);
 var lines=['提訴: '+b.statement,'日時: '+formatDateSafe(b.generatedAt),'採決: '+(b.decision==='reject'?'否決':'可決'),NL,'投票:'];
 (b.votes||[]).forEach(function(v){lines.push(String.fromCharCode(10)+' --- '+String(v.name||v.id).toUpperCase()+' : '+String(v.verdict).toUpperCase()+' ('+Math.round(Number(v.confidence||0)*100)+'%)'+(v.entity?(' @ '+v.entity):''));if(v.conclusion){lines.push(String.fromCharCode(10)+String(v.conclusion))}});
 document.getElementById('ovlTitle').textContent='PAST BALLOT // 投票記録';
 document.getElementById('ovlText').textContent=lines.join(NL);
 document.getElementById('ovl').hidden=false;});
document.getElementById('thoughts').addEventListener('click',function(ev){
 var col=ev.target.closest?ev.target.closest('.tcol'):null;if(!col)return;
 var i=Number(col.getAttribute('data-i'));var s=lastThoughts[i];if(!s)return;
 document.getElementById('ovlTitle').textContent=s.meta.name+' // '+s.meta.role+' // '+t2('thinking');
 document.getElementById('ovlText').textContent=s.thought;
 document.getElementById('ovl').hidden=false;
});
function t2(k){return {thinking:'思考'}[k]||''}
document.getElementById('ovlX').addEventListener('click',function(){document.getElementById('ovl').hidden=true});
document.getElementById('ovl').addEventListener('click',function(ev){if(ev.target.id==='ovl')this.hidden=true});
