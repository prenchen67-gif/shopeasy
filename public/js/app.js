var CATS=["সব","ইলেকট্রনিক্স","ফ্যাশন","হোম ও লাইফস্টাইল","বিউটি","গ্যাজেট"];
var COL=["#dbeafe","#fde68a","#fbcfe8","#bbf7d0","#e9d5ff","#fed7aa"];
var P=[];
var cat=0,term="",sort="",cart=[],sel=null,DEL=150;
var $=function(i){return document.getElementById(i)};
function col(x){var h=0,t=String(x.id);for(var i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))%6;return COL[h]}
function pic(x,idx){
  var url=(x.imgs&&x.imgs[idx||0])||x.img;
  return url?'<img src="'+esc(url)+'" alt="'+esc(x.n)+'" loading="lazy">':x.e;
}
function tk(n){return "৳"+Number(n).toLocaleString("bn-BD")}
try{var sv=localStorage.getItem("se_cart");if(sv)cart=JSON.parse(sv)||[]}catch(e){}
function save(){try{localStorage.setItem("se_cart",JSON.stringify(cart))}catch(e){}}
function card(x){var d=Math.round((1-x.p/x.o)*100);return '<div class="p" data-id="'+x.id+'" tabindex="0">'+(d>0?'<span class="off">-'+d+'%</span>':'')+'<div class="pic" style="background:'+col(x)+'">'+pic(x,0)+'</div><div class="pi"><div class="pn">'+x.n+'</div><div class="pr">'+tk(x.p)+(x.o>x.p?'<span class="old">'+tk(x.o)+'</span>':'')+'</div><div class="rt"><s>★</s> '+x.r+'</div></div></div>'}
function renderCats(){$("cats").innerHTML=CATS.map(function(c,i){return '<button class="'+(i===cat?"on":"")+'" data-c="'+i+'">'+c+'</button>'}).join("")}
function list(){var a=P.filter(function(x){return(cat===0||x.c===cat)&&(!term||x.n.toLowerCase().indexOf(term.toLowerCase())>-1)});
if(sort==="lo")a.sort(function(x,y){return x.p-y.p});if(sort==="hi")a.sort(function(x,y){return y.p-x.p});return a}
function render(){renderCats();var a=list();$("ptitle").textContent=cat?CATS[cat]:"সব প্রডাক্ট";
$("grid").innerHTML=a.length?a.map(card).join(""):'<div class="empty">কোনো প্রডাক্ট পাওয়া যায়নি। অন্য নাম বা ক্যাটাগরি চেষ্টা করুন।</div>';
var fl=P.filter(function(x){return x.flash&&new Date(x.flash).getTime()>Date.now()});
$("flash-sec").hidden=!fl.length;
if(fl.length)$("flash").innerHTML=fl.map(card).join("");}
function add(){var x=sel.x,key=x.id+"|"+sel.col+"|"+sel.sz;var f=cart.filter(function(c){return c.key===key})[0];
if(f)f.q+=sel.q;else cart.push({key:key,id:x.id,col:sel.col,sz:sel.sz,q:sel.q});save();upd();toast("কার্টে যোগ হয়েছে")}
function upd(){$("cc").textContent=cart.reduce(function(s,c){return s+c.q},0);drawC()}
function toast(m){var t=$("toast");t.textContent=m;t.classList.add("on");setTimeout(function(){t.classList.remove("on")},1800)}
function cd(){
  var fl=P.filter(function(x){return x.flash&&new Date(x.flash).getTime()>Date.now()});
  var target=fl.length?Math.min.apply(null,fl.map(function(x){return new Date(x.flash).getTime()})):0;
  var d=new Date(),e=target?new Date(target):new Date(d);
  if(!target)e.setHours(23,59,59,0);
  var s=Math.max(0,Math.floor((e-d)/1000));
  var f=function(n){return String(n).padStart(2,"0")};
  $("h").textContent=f(Math.floor(s/3600));$("m").textContent=f(Math.floor(s%3600/60));$("s").textContent=f(s%60);
  
}

document.addEventListener("click",function(e){var t=e.target,g;
if(g=t.closest("[data-c]")){cat=+g.dataset.c;render();return}
if(g=t.closest(".p")){location.hash="product-"+g.dataset.id;return}
if(g=t.closest("[data-rm]")){cart.splice(+g.dataset.rm,1);save();upd();return}
if(t.id==="mx"||t.id==="ov"){$("ov").classList.remove("on");return}
if(t.closest("#cb")){$("dr").classList.add("on");return}
if(t.id==="dx"){$("dr").classList.remove("on");return}
if(t.id==="sb"){term=$("q").value.trim();render();$("products").scrollIntoView()}});

$("q").addEventListener("keydown",function(e){if(e.key==="Enter"){term=this.value.trim();render();$("products").scrollIntoView()}});
$("q").addEventListener("input",function(){if(!this.value){term="";render()}});
$("sort").addEventListener("change",function(){sort=this.value;render()});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){$("ov").classList.remove("on");$("dr").classList.remove("on")}if(e.key==="Enter"&&e.target.classList.contains("p"))location.hash="product-"+e.target.dataset.id});

var cur="home",F={nm:"",ph:"",di:"",ad:"",nt:"",pmode:"delivery_advance",pm:"bkash",sender:"",trx:""},vmsg="",done=null,V={code:""};
var DESC=["","আসল ও ওয়ারেন্টিসহ ইলেকট্রনিক্স প্রডাক্ট। ডেলিভারির সময় বক্স চেক করে নিতে পারবেন।","আরামদায়ক কাপড় ও টেকসই সেলাই। সাইজ চার্ট মেনে সাইজ বেছে নিন, না মিললে ৭ দিনে রিটার্ন।","ঘর ও দৈনন্দিন ব্যবহারের জন্য টেকসই প্রডাক্ট।","ত্বকের জন্য নিরাপদ, মানসম্মত বিউটি প্রডাক্ট।","রোজকার কাজের জন্য কাজের গ্যাজেট। সব প্রডাক্ট পরীক্ষা করে পাঠানো হয়।"];

function pr(id){return P.filter(function(y){return y.id===id})[0]}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function sub(){return cart.reduce(function(s,c){return s+pr(c.id).p*c.q},0)}

function drawC(){
  $("items").innerHTML=cart.length?cart.map(function(c,i){var x=pr(c.id);return '<div class="it"><div class="t" style="background:'+col(x)+'">'+pic(x,0)+'</div><div>'+x.n+'<br><small>'+c.col+(c.sz?" • "+c.sz:"")+' • '+tk(x.p)+' × '+c.q+'</small></div><button class="rm" data-rm="'+i+'" aria-label="মুছুন">🗑</button></div>'}).join(""):'<div class="empty">কার্ট খালি। পছন্দের প্রডাক্ট যোগ করুন।</div>';
  $("sum").innerHTML=cart.length?'<div><span>প্রডাক্টের দাম</span><span>'+tk(sub())+'</span></div><small style="color:var(--mut)">ডেলিভারি চার্জ, পেমেন্ট মোড ও ভাউচার চেকআউটে যোগ হবে।</small><a class="b2" id="tc" href="#checkout">অর্ডার করতে এগিয়ে যান</a>':'';
  if(cur==="checkout"&&!done)drawCo();
}

function prodView(id){
  var x=pr(id);if(!x){location.hash="top";return}
  if(!sel||sel.x.id!==id)sel={x:x,col:x.k[0],sz:x.z?x.z[0]:"",q:1,imgIdx:0};
  drawProd();
}

function drawProd(){
  var x=sel.x,d=Math.round((1-x.p/x.o)*100),sim=P.filter(function(y){return y.id!==x.id&&y.c===x.c}).concat(P.filter(function(y){return y.id!==x.id&&y.c!==x.c})).slice(0,6);
  var o=function(a,k){return a.map(function(v){return '<button class="'+(sel[k]===v?"on":"")+'" data-pk="'+k+'" data-v="'+v+'">'+v+'</button>'}).join("")};
  var thumbs=(x.imgs&&x.imgs.length>1)?'<div class="thumbs">'+x.imgs.map(function(u,idx){return '<img src="'+esc(u)+'" class="'+(sel.imgIdx===idx?"on":"")+'" data-pimg="'+idx+'" alt="">'}).join("")+'</div>':'';
  $("v-product").innerHTML='<div class="bc"><a href="#top">হোম</a> › '+CATS[x.c]+' › '+x.n+'</div>'
    +'<div class="sec pg">'
    +'<div><div class="pic" style="background:'+col(x)+'">'+pic(x,sel.imgIdx||0)+'</div>'+thumbs+'</div>'
      +'<div class="md"><h3>'+x.n+'</h3><div class="rt"><s>★</s> '+x.r+((x.sold||0)>=48?' • '+x.sold+'টি বিক্রি':'')+'</div>'
       +'<div class="pr" style="font-size:26px">'+tk(x.p)+(x.o>x.p?'<span class="old">'+tk(x.o)+'</span>':'')+' '+(d>0?'<span class="off" style="position:static">-'+d+'%</span>':'')+'</div>'
        +'<div class="box"><span>🎁 ভাউচার EASY10 দিয়ে আরো ১০% ছাড় • <a href="#offers" style="color:var(--acc)">সব অফার</a></span></div>'
        +(x.z?'<div>সাইজ<div class="opts">'+o(x.z,"sz")+'</div></div>':'')
        +'<div>কালার<div class="opts">'+o(x.k,"col")+'</div></div>'
        +'<div class="qty"><button data-pq="-1">−</button><span>'+sel.q+'</span><button data-pq="1">+</button></div>'
        +'<div style="color:var(--ok)">'+(x.stock>0?"✔ স্টকে আছে ("+x.stock+"টি)":"✖ স্টক শেষ")+'</div>'
        +'<div class="row"><button class="b1" id="pac">কার্টে যোগ করুন</button><button class="b2" id="pbn">এখনই অর্ডার করুন</button></div>'
        +'<div class="box"><span>🚚 ডেলিভারি ২-৫ কর্মদিবস • চার্জ ৳১৫০</span><span>💳 ডেলিভারি চার্জ অগ্রিম দিয়ে বাকি টাকা COD বা ফুল পেমেন্ট</span><span>🔄 ৭ দিনের রিটার্ন</span></div>'
      +'</div>'
    +'</div>'
    +'<div class="sec"><div class="sh"><h2>প্রডাক্টের বিবরণ</h2></div>'+(x.description?esc(x.description):(DESC[x.c]||""))+'</div>'
    +'<div class="sec"><div class="sh"><h2>আরো দেখুন</h2></div><div class="grid">'+sim.map(card).join("")+'</div></div>';
}

function drawCo(){
  var el=$("v-checkout");
  if(done){
    el.innerHTML='<div class="sec ok" style="margin-top:12px"><div class="big">✅</div><h2>অর্ডার গ্রহণ হয়েছে!</h2>'
      +'<p>অর্ডার নম্বর: <b>'+done.id+'</b><br>'
      +(done.adv>0?'অগ্রিম পেমেন্ট জমা: <b>'+tk(done.adv)+'</b> • ডেলিভারির সময় বাকি COD: <b>'+tk(done.due)+'</b><br>':'')
      +'আমরা পেমেন্ট যাচাই করে শীঘ্রই ফোনে কনফার্ম করব।</p>'
      +'<a class="cta" style="display:inline-block" href="'+done.url+'" target="_blank" rel="noopener">WhatsApp-এ জানান</a> '
      +'<a class="cta" style="display:inline-block;background:var(--nav)" href="#top">আরো কিনুন</a></div>';
    return;
  }
  if(!cart.length){
    el.innerHTML='<div class="sec empty" style="margin-top:12px">কার্ট খালি। <a href="#top" style="color:var(--acc)">কেনাকাটা শুরু করুন</a></div>';
    return;
  }
  var c=calc();
  var adv = F.pmode==="full_advance" ? c.t : c.dl;
  var due = Math.max(0, c.t - adv);
  var it=cart.map(function(k){var x=pr(k.id);return '<div class="ln"><span>'+x.n+' ('+k.col+(k.sz?", "+k.sz:"")+') × '+k.q+'</span><span>'+tk(x.p*k.q)+'</span></div>'}).join("");

  var paySection = '';
  if(adv === 0){
    paySection = '<div class="box">🎉 ফ্রি ডেলিভারি ভাউচার প্রয়োগ হওয়ায় কোনো অগ্রিম লাগবে না। পণ্য হাতে পেয়ে সম্পূর্ণ <b>'+tk(c.t)+'</b> ক্যাশ অন ডেলিভারিতে দিন।</div>';
  } else {
    paySection = '<div class="pmode-grid">'
      +'<div class="pmode'+(F.pmode==="delivery_advance"?" on":"")+'" data-pmode="delivery_advance">'
        +'<b>🚚 ডেলিভারি চার্জ অগ্রিম + COD</b>'
        +'<small>এখন '+tk(c.dl)+' দিন, বাকি '+tk(Math.max(0,c.t-c.dl))+' হাতে পেয়ে দিন</small>'
      +'</div>'
      +'<div class="pmode'+(F.pmode==="full_advance"?" on":"")+'" data-pmode="full_advance">'
        +'<b>💳 সম্পূর্ণ টাকা অগ্রিম পেমেন্ট</b>'
        +'<small>এখন মোট '+tk(c.t)+' পরিশোধ করুন (COD ৳০)</small>'
      +'</div>'
    +'</div>'
    +'<div style="font-size:13px;font-weight:700;margin-top:4px">পেমেন্ট মাধ্যম বেছে নিন:</div>'
    +'<div class="pay-methods">'
      +'<div class="pay-m'+(F.pm==="bkash"?" on":"")+'" data-pm="bkash">📱 bKash</div>'
      +'<div class="pay-m'+(F.pm==="nagad"?" on":"")+'" data-pm="nagad">📲 Nagad</div>'
      +'<div class="pay-m'+(F.pm==="bank"?" on":"")+'" data-pm="bank">🏦 Bank</div>'
    +'</div>'
    +'<div class="adv-banner">'
      +'<div>এখন পরিশোধযোগ্য অগ্রিম: <b style="font-size:16px;color:var(--acc)">'+tk(adv)+'</b></div>'
      +(F.pm==="bank"
        ? '<div>ব্যাংক অ্যাকাউন্টে ট্রান্সফার করুন: <b>[আপনার ব্যাংক নাম]</b> • অ্যাকাউন্ট: <b>[অ্যাকাউন্ট নম্বর]</b> • নাম: <b>[অ্যাকাউন্ট হোল্ডারের নাম]</b> • ব্রাঞ্চ: <b>[ব্রাঞ্চ]</b></div>'
        : '<div>আমাদের <b>'+(F.pm==="bkash"?"bKash":"Nagad")+' Personal</b> নম্বরে Send Money করুন: <b style="font-size:15px">01607576586</b></div>')
      +'<small style="color:var(--mut)">টাকা পাঠানোর পর নিচে আপনার নম্বর/অ্যাকাউন্ট ও TrxID/রেফারেন্স দিন:</small>'
    +'</div>'
    +'<input data-f="sender" placeholder="'+(F.pm==="bank"?"যে অ্যাকাউন্ট বা নম্বর থেকে পাঠিয়েছেন":"যে নম্বর থেকে টাকা পাঠিয়েছেন (১১ ডিজিট)")+'" value="'+esc(F.sender)+'">'
    +'<input data-f="trx" placeholder="'+(F.pm==="bank"?"Transaction ID / Reference No.":"Transaction ID (TrxID)")+'" value="'+esc(F.trx)+'">';
  }

  el.innerHTML='<h2 style="margin:12px 0 0">চেকআউট</h2><div class="co">'
    +'<div class="sec fld">'
      +'<h3 style="margin:0">ডেলিভারি তথ্য</h3>'
      +'<input data-f="nm" placeholder="আপনার নাম" value="'+esc(F.nm)+'">'
      +'<input data-f="ph" inputmode="tel" placeholder="মোবাইল নম্বর (১১ ডিজিট)" value="'+esc(F.ph)+'">'
      +'<input data-f="di" placeholder="জেলা (যেমন: ঢাকা)" value="'+esc(F.di)+'">'
      +'<textarea data-f="ad" rows="3" placeholder="সম্পূর্ণ ঠিকানা (এলাকা, রোড, বাসা নম্বর)">'+esc(F.ad)+'</textarea>'
      +'<input data-f="nt" placeholder="অর্ডার নোট (ঐচ্ছিক)" value="'+esc(F.nt)+'">'
      +'<h3 style="margin:6px 0 0">পেমেন্ট অপশন</h3>'
      +paySection
    +'</div>'
    +'<div class="sec">'
      +'<h3 style="margin:0 0 8px">অর্ডার সামারি</h3>'+it
      +'<div class="vrow" style="margin:10px 0 4px"><input id="vc" placeholder="ভাউচার কোড" value="'+esc(V.code)+'"><button id="va">প্রয়োগ</button></div>'
      +'<div class="msg" style="color:'+(vmsg.charAt(0)==="✔"?"var(--ok)":"#d33")+'">'+vmsg+'</div>'
      +'<div class="ln"><span>প্রডাক্টের দাম</span><span>'+tk(c.s)+'</span></div>'
      +(c.d?'<div class="ln g"><span>ভাউচার ছাড়</span><span>-'+tk(c.d)+'</span></div>':'')
      +'<div class="ln"><span>ডেলিভারি চার্জ</span><span>'+(c.dl?tk(c.dl):"ফ্রি")+'</span></div>'
      +'<div class="ln t"><span>সর্বমোট বিল</span><span>'+tk(c.t)+'</span></div>'
      +'<div class="ln adv"><span>এখন অগ্রিম পেমেন্ট</span><span>'+tk(adv)+'</span></div>'
      +'<div class="ln"><span>ডেলিভারির সময় বাকি (COD)</span><span><b>'+tk(due)+'</b></span></div>'
      +'<button class="b2" id="po" style="width:100%;padding:12px;border-radius:6px;font-weight:700;margin-top:10px">অর্ডার কনফার্ম করুন</button>'
      +'<div class="msg" id="er"></div>'
    +'</div></div>';
}

function route(){
  var h=location.hash.slice(1),m=/^product-([a-f0-9]+)$/.exec(h),v=m?"product":h==="checkout"?"checkout":h==="offers"?"offers":"home";
  ["home","product","checkout","offers"].forEach(function(n){(n==="home"?$("top"):$("v-"+n)).hidden=n!==v});
  if(v!=="checkout")done=null;cur=v;$("dr").classList.remove("on");
  if(v==="product")prodView(m[1]);if(v==="checkout")drawCo();if(v==="offers")drawOf();
  if(v!=="home")window.scrollTo(0,0);else if(h==="products")$("products").scrollIntoView();
}
window.addEventListener("hashchange",route);
document.addEventListener("input",function(e){var f=e.target.dataset&&e.target.dataset.f;if(f)F[f]=e.target.value});
$("q").addEventListener("keydown",function(e){if(e.key==="Enter"&&cur!=="home")location.hash="products"});

document.addEventListener("click",function(e){var t=e.target,g;
if(g=t.closest("[data-pk]")){sel[g.dataset.pk]=g.dataset.v;drawProd();return}
if(g=t.closest("[data-pq]")){sel.q=Math.max(1,sel.q+ +g.dataset.pq);drawProd();return}
if(g=t.closest("[data-pimg]")){sel.imgIdx=+g.dataset.pimg;drawProd();return}
if(g=t.closest("[data-pmode]")){F.pmode=g.dataset.pmode;drawCo();return}
if(g=t.closest("[data-pm]")){F.pm=g.dataset.pm;drawCo();return}
if(t.id==="pac"){add();return}
if(t.id==="pbn"){add();location.hash="checkout";return}
if(t.id==="tc"){$("dr").classList.remove("on");return}
if(t.id==="va"){applyV();return}
if(t.id==="po"){place();return}
if(g=t.closest("[data-cp]")){try{navigator.clipboard.writeText(g.dataset.cp)}catch(x){}toast("কোড কপি হয়েছে: "+g.dataset.cp);return}
if(g=t.closest("[data-uv]")){V.code=g.dataset.uv;vmsg="";toast("কোড বসানো হয়েছে। চেকআউটে প্রয়োগ চাপুন।");if(cart.length)location.hash="checkout";return}
if(t.id==="sb"&&cur!=="home")location.hash="products"});

/* ===== API connection (MongoDB data) ===== */
var API="",VCL=[];
async function api(path,opt){var r=await fetch(API+path,opt),j={};try{j=await r.json()}catch(e){}if(!r.ok)throw new Error(j.error||"সমস্যা হয়েছে, আবার চেষ্টা করুন।");return j}
function jpost(path,body){return api(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})}
function norm(p){var ci=CATS.indexOf(p.category);if(ci<0){CATS.push(p.category);ci=CATS.length-1}
return{id:p._id,n:p.name,c:ci,e:p.emoji||"🛍️",img:(p.images&&p.images[0])||"",imgs:p.images||[],p:p.price,o:p.oldPrice>p.price?p.oldPrice:p.price,r:p.rating||4.5,sold:p.sold||0,stock:p.stock||0,k:p.colors&&p.colors.length?p.colors:["ডিফল্ট"],z:p.sizes&&p.sizes.length?p.sizes:null,description:p.description||"",flash:p.flashSaleEnds||null}}
function cartItems(){return cart.map(function(c){return{product:c.id,qty:c.q,color:c.col,size:c.sz}})}
function sig(){return JSON.stringify(cart.map(function(c){return[c.id,c.q]}))}
function calc(){var s=sub(),ok=V.code&&V.sig===sig(),d=ok?V.d:0,dl=ok&&V.free?0:DEL;return{s:s,d:d,dl:dl,t:s-d+dl}}

async function applyV(){var code=$("vc").value.trim().toUpperCase();if(!code)return;
try{var r=await jpost("/api/cart/price",{items:cartItems(),voucher:code});
if(r.voucher){V={code:r.voucher,d:r.discount,free:r.delivery===0,sig:sig()};vmsg="✔ ভাউচার প্রয়োগ হয়েছে"}else{V={code:""};vmsg=r.message||"ভাউচার কোড সঠিক নয়।"}}catch(e){vmsg=e.message}
drawCo()}

async function place(){
  var c=calc();
  var adv = F.pmode==="full_advance" ? c.t : c.dl;
  if(!F.nm.trim()||!/^01\d{9}$/.test(F.ph.replace(/\D/g,""))||!F.di.trim()||F.ad.trim().length<8){
    $("er").textContent="নাম, ১১ ডিজিটের মোবাইল নম্বর, জেলা ও পূর্ণ ঠিকানা দিন।";return;
  }
  if(adv>0){
    if(F.sender.trim().length<6||F.trx.trim().length<4){
      $("er").textContent="অগ্রিম "+tk(adv)+" পাঠিয়ে আপনার নম্বর/অ্যাকাউন্ট তথ্য ও TrxID/রেফারেন্স দিন।";return;
    }
  }
  var b=$("po");b.disabled=true;b.textContent="অর্ডার হচ্ছে...";
  try{
    var r=await jpost("/api/orders",{
      items:cartItems(),
      voucher:(V.code&&V.sig===sig())?V.code:"",
      paymentMode:F.pmode,
      paymentMethod:F.pm,
      senderPhone:F.sender.replace(/\D/g,""),
      trxId:F.trx.trim(),
      customer:{name:F.nm.trim(),phone:F.ph.replace(/\D/g,""),district:F.di.trim(),address:F.ad.trim(),note:F.nt.trim()}
    });
    var waTxt="আমার অর্ডার নম্বর "+r.orderNo+"। মোট: ৳"+r.total+(r.advanceAmount>0?" | অগ্রিম ("+F.pm.toUpperCase()+"): ৳"+r.advanceAmount+", TrxID: "+F.trx.trim()+", বাকি COD: ৳"+r.dueAmount:"")+"। কনফার্ম করার অনুরোধ।";
    done={id:r.orderNo,total:r.total,adv:r.advanceAmount,due:r.dueAmount,url:"https://wa.me/8801607576586?text="+encodeURIComponent(waTxt)};
    cart=[];V={code:""};vmsg="";F.trx="";save();upd();drawCo();
  }catch(e){
    b.disabled=false;b.textContent="অর্ডার কনফার্ম করুন";$("er").textContent=e.message;
  }
}

function drawOf(){var top=P.slice().sort(function(a,b){return b.o/b.p-a.o/a.p}).slice(0,8);
var vt=function(v){return v.type==="percent"?v.value+"% ছাড়":v.type==="flat"?"৳"+v.value+" ছাড়":"ফ্রি ডেলিভারি"};
var vd=function(v){return(v.minOrder?tk(v.minOrder)+" এর উপরে অর্ডারে":"সব অর্ডারে")+(v.maxDiscount?", সর্বোচ্চ "+tk(v.maxDiscount):"")};
$("v-offers").innerHTML='<div class="banner" style="margin:12px 0;min-height:150px"><h1>🎁 অফার সেন্টার</h1><p>ভাউচার নিন, সেরা দামে কিনুন।</p></div><div class="sec"><div class="sh"><h2>ভাউচার</h2></div><div class="vgrid">'+(VCL.length?VCL.map(function(v){return '<div class="vc"><div class="l"><b>'+vt(v)+'</b><br>'+vd(v)+'<br><small>কোড: '+v.code+'</small></div><div class="r"><button class="b2" data-uv="'+v.code+'">ব্যবহার করুন</button><button class="b1" data-cp="'+v.code+'">কোড কপি</button></div></div>'}).join(""):'<div class="empty">এখন কোনো ভাউচার নেই।</div>')+'</div></div><div class="sec"><div class="sh"><h2>⚡ সবচেয়ে বেশি ছাড়</h2></div><div class="grid">'+top.map(card).join("")+'</div></div>'}

async function loadAll(){
$("grid").innerHTML='<div class="empty">লোড হচ্ছে...</div>';
try{P=(await api("/api/products")).map(norm)}catch(e){$("grid").innerHTML='<div class="empty">প্রডাক্ট লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।</div>'}
cart=cart.filter(function(c){return pr(c.id)});save();
render();upd();cd();setInterval(cd,1000);route();
try{VCL=await api("/api/vouchers")}catch(e){}}

loadAll();

(function(){
  var wrap=document.getElementById("banner-wrap");
  if(!wrap)return;
  var slides=wrap.querySelectorAll(".banner");
  var dots=wrap.querySelectorAll("#b-dots button");
  var idx=0,timer;
  function show(i){
    idx=(i+slides.length)%slides.length;
    for(var k=0;k<slides.length;k++){
      slides[k].classList.toggle("on",k===idx);
      if(dots[k])dots[k].classList.toggle("on",k===idx);
    }
  }
  function start(){
    stop();
    timer=setInterval(function(){show(idx+1);},4000);
  }
  function stop(){
    if(timer)clearInterval(timer);
  }
  for(var d=0;d<dots.length;d++){
    (function(i){
      dots[i].addEventListener("click",function(){show(i);start();});
    })(d);
  }
  wrap.addEventListener("mouseenter",stop);
  wrap.addEventListener("mouseleave",start);
  start();
})();


