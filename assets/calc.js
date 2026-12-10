(function(){
  // Lead form posts to a Make.com webhook, which emails the visitor their report and notifies hello@receptai.io.
  var WEBHOOK_URL = "https://hook.eu2.make.com/2iiqnl5oahzch3ds27ny7hd1me91xdcg";
  var TYPES = {
    "Dental":{calls:80,miss:25,enq:35,lost:70,val:600},
    "Beauty salon":{calls:50,miss:30,enq:40,lost:75,val:250},
    "Physio / allied health":{calls:60,miss:25,enq:35,lost:70,val:450},
    "Laser clinic":{calls:40,miss:30,enq:45,lost:75,val:400}
  };
  var MAIN = [["calls","Calls per week",10,300,5,""],["miss","Calls that go unanswered",5,60,1,"%"],["val","Value of a new patient, first 12 months",50,3000,10,"$"]];
  var ADV = [["enq","Of those, genuine new-patient enquiries",10,80,1,"%"],["lost","Of those, callers who never call back",30,95,1,"%"],["cap","Callers ReceptAI captures details from",50,100,1,"%"],["conv","Captured enquiries you turn into patients",10,80,1,"%"]];
  var S = Object.assign({type:"Dental",cap:85,conv:35}, TYPES.Dental), R = {};
  var $ = function(i){return document.getElementById(i);};
  var money = function(n){return "A$"+Math.round(n).toLocaleString("en-AU");};
  function field(f){return '<div class="calc-f"><label for="c_'+f[0]+'">'+f[1]+'<output id="o_'+f[0]+'"></output></label><input type="range" id="c_'+f[0]+'" min="'+f[2]+'" max="'+f[3]+'" step="'+f[4]+'" value="'+S[f[0]]+'"></div>';}
  function build(){
    $("cType").innerHTML = "";
    Object.keys(TYPES).forEach(function(k){
      var b = document.createElement("button"); b.type="button"; b.textContent=k; b.className = S.type===k?"on":""; b.setAttribute("aria-pressed", S.type===k);
      b.onclick = function(){Object.assign(S, TYPES[k], {type:k}); build(); calc();};
      $("cType").appendChild(b);
    });
    $("cInputs").innerHTML = MAIN.map(field).join("");
    $("cAdv").innerHTML = ADV.map(field).join("");
    MAIN.concat(ADV).forEach(function(f){ $("c_"+f[0]).oninput = function(e){S[f[0]]=+e.target.value; calc();}; });
  }
  function calc(){
    var wk = 52/12;
    var missed = S.calls*wk*S.miss/100, enq = missed*S.enq/100, lostEnq = enq*S.lost/100;
    var lostRev = lostEnq*0.5*S.val;                       // about half would have booked if answered
    var recPts = lostEnq*S.cap/100*S.conv/100, recRev = recPts*S.val;
    R = {missed:missed, enq:lostEnq, lostRev:lostRev, recPts:recPts, recRev:recRev};
    MAIN.concat(ADV).forEach(function(f){ $("o_"+f[0]).textContent = f[5]==="$" ? money(S[f[0]]) : S[f[0]]+f[5]; });
    $("cLost").textContent = money(lostRev*12)+" / year";
    $("cLostSub").textContent = "About "+Math.round(missed)+" unanswered calls a month, and roughly "+Math.round(lostEnq)+" new-patient enquiries who go to someone else.";
  }
  $("cForm").addEventListener("submit", function(e){
    e.preventDefault();
    var msg = $("cMsg"); msg.className = "calc-msg"; msg.textContent = "";
    if ($("cHp").value) return;
    var name=$("cName").value.trim(), clinic=$("cClinic").value.trim(), email=$("cEmail").value.trim(), phone=$("cPhone").value.trim();
    if (!name || !clinic || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.className="calc-msg err"; msg.textContent="Please add your name, practice and a valid email."; return; }
    if (!$("cConsent").checked) { msg.className="calc-msg err"; msg.textContent="Please tick the box so we can send your report."; return; }
    var payload = {name:name, clinic:clinic, email:email, phone:phone, consent:true, type:S.type, calls_per_week:S.calls, missed_pct:S.miss, value_per_patient:S.val, enquiry_pct:S.enq, no_callback_pct:S.lost, capture_pct:S.cap, convert_pct:S.conv, lost_per_year:Math.round(R.lostRev*12), recovered_per_month:Math.round(R.recRev), recovered_patients:+R.recPts.toFixed(1), missed_calls_month:Math.round(R.missed), enquiries_lost_month:Math.round(R.enq), source:"receptai.io calculator"};
    function reveal(note){ $("cLocked").hidden=true; $("cOpen").hidden=false; if(note){ $("cSent").textContent=note; } }
    if (!WEBHOOK_URL) { reveal("Preview mode: the email form is not connected yet, so nothing was sent."); return; }
    $("cSend").disabled = true; msg.textContent = "Sending...";
    var body = new URLSearchParams(); Object.keys(payload).forEach(function(k){ body.append(k, payload[k]); });
    fetch(WEBHOOK_URL, {method:"POST", mode:"no-cors", body:body})
      .then(function(){ reveal("We are emailing your report to "+email+". Check your inbox in a few minutes, and your junk folder if it does not arrive."); })
      .catch(function(){ $("cSend").disabled=false; msg.className="calc-msg err"; msg.textContent="Something went wrong. Please try again, or email hello@receptai.io."; });
  });
  build(); calc();
})();
