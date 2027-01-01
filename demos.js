'use strict';
// UI behavior for the three existing simulation types. Configuration (names,
// descriptions, thresholds, routing options and premises) is in data/demos.json.
window.renderPortfolioDemo = function(config, box, {escape, toast}) {
  const $ = selector => box.querySelector(selector);
  const header = '<h3>'+escape(config.title)+'</h3><p>'+escape(config.type==='bin-assignment'?config.description.replaceAll('{threshold}',String(config.threshold)):config.description)+'</p>';
  if (config.type === 'bin-assignment') {
    const threshold=config.threshold, initial=config.initialFill;
    box.innerHTML=header+`<div class="sim-area"><div><div class="bin"><div class="bin-fill" id="binFill"></div></div><div class="bin-label">Smart bin</div></div><div><div class="truck" id="truck">▰▱</div><div class="bin-label" id="driverLabel">Driver available</div></div></div><div class="sim-row"><label for="fill">Bin fill level</label><strong id="fillLabel"></strong></div><input class="range" id="fill" type="range" min="0" max="100" step="1" value="${initial}"><div class="sim-status" id="fillStatus"></div><div class="links"><button class="secondary" id="resetSim">Reset simulation</button></div>`;
    const update=()=>{
      const val=Number($('#fill').value), eligible=val>=threshold;
      $('#fillLabel').textContent=val+'%';
      $('#binFill').style.height=val+'%';
      $('#binFill').style.background=eligible?'#e5a077':'#63cfa7';
      $('#truck').classList.toggle('assigned',eligible);
      $('#driverLabel').textContent=eligible?'Driver assigned':'Driver available';
      $('#fillStatus').textContent=eligible?'Threshold reached · Simulated nearest eligible driver assigned. Notification ready.':'Monitoring · Below threshold. No assignment needed.';
    };
    $('#fill').addEventListener('input',update);
    $('#resetSim').onclick=()=>{$('#fill').value=initial;update()};
    update();
  } else if (config.type === 'appeal-routing') {
    const options=config.categories.map(c=>`<option value="${escape(c.authority)}">${escape(c.name)}</option>`).join('');
    box.innerHTML=header+`<label class="field">Category<select id="appealCategory">${options}</select></label><label class="field">Sample description<textarea rows="2" id="appealText" placeholder="Describe a fictional issue"></textarea></label><button class="primary" id="sendAppeal">Submit sample appeal</button><div id="appealResult" aria-live="polite"></div>`;
    $('#sendAppeal').onclick=()=>{
      if(!$('#appealText').value.trim()){$('#appealText').focus();toast('Enter a sample description first.');return}
      const who=$('#appealCategory').value;
      $('#appealResult').innerHTML=`<div class="sim-status">Request received · Routed to <strong>${escape(who)}</strong></div><div class="sim-steps"><div class="sim-step done">Submitted</div><div class="sim-step done">Assigned</div><div class="sim-step current" id="review">Under review</div><div class="sim-step" id="resolved">Resolved</div></div><button class="secondary" id="resolveAppeal">Simulate resolution</button>`;
      $('#resolveAppeal').onclick=()=>{$('#review').className='sim-step done';$('#resolved').className='sim-step done';$('#resolveAppeal').disabled=true;$('#appealResult .sim-status').textContent='Sample request resolved by '+who+'.'};
    };
  } else if (config.type === 'premise-validation') {
    const options=config.schemaChoices.map(c=>`<option value="${escape(c.value)}">${escape(c.label)}</option>`).join('');
    box.innerHTML=header+`<label class="field">Simulated schema<select id="schema">${options}</select></label><pre class="terminal" style="min-height:0">premise: ${escape(config.premise)}\ncheck: ${escape(config.check)}\neffect: ${escape(config.effect)}</pre><button class="primary" id="validate">Run premise validation</button><div id="validation" aria-live="polite"></div>`;
    $('#validate').onclick=()=>{
      const missing=$('#schema').value==='missing';
      $('#validation').innerHTML=`<div class="sim-steps"><div class="sim-step done">Captured</div><div class="sim-step done">Checked</div><div class="sim-step ${missing?'current':'done'}">${missing?'Invalid premise':'Valid premise'}</div><div class="sim-step ${missing?'current':'done'}">${missing?'Blocked':'Allowed to review'}</div></div><div class="sim-status">${missing?'✕ Migration blocked in this simulation. Mark dependent artifacts stale and selectively regenerate affected work.':'✓ Premise validated. The proposed operation can proceed to further safety review.'}</div>`;
    };
  }
};
