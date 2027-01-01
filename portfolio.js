'use strict';
// Content is loaded from data/*.json. This file only renders and navigates
// the portfolio; it contains no personal profile, project or skills data.
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const panel=$('#panel'),content=$('#panelContent'),overlay=$('#overlay'),world=$('#world'),quick=$('#quick');
const sectionTones={projects:'cyan',skills:'blue',experience:'amber',demos:'emerald',coding:'green',systems:'orange',contact:'rose',about:'slate'};
const sections=[
  {id:'projects',label:'Projects',hint:'Project explorer'},
  {id:'skills',label:'Skills',hint:'Bookshelf'},
  {id:'experience',label:'Experience',hint:'Achievement wall'},
  {id:'demos',label:'Lab demos',hint:'Globe'},
  {id:'coding',label:'Coding',hint:'Laptop'},
  {id:'systems',label:'System design',hint:'Whiteboard'},
  {id:'contact',label:'Contact',hint:'Contact side table'}
];
let data={profile:null,projects:[],skills:[],experience:[],education:[],contact:[],demos:[]};
let errors={}, loading=true, loadInProgress=false;
let mode='world',currentSection='',currentProject='',previousFocus=null,filter='All',demo='';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const supportedTones=['emerald','cyan','blue','indigo','rose','teal','amber','green','orange','slate'];
const tone=(v,fallback='cyan')=>supportedTones.includes(v)?v:fallback;
const projectTone=p=>tone(p?.tone);
const demoTone=d=>tone(d?.tone,projectTone(data.projects.find(p=>p.sim===d?.id)));
const findProject=id=>data.projects.find(p=>p.id===id);
const findDemo=id=>data.demos.find(d=>d.id===id);
const githubProfile=()=>data.contact.find(p=>p.id==='github');
const heading=(k,t,d='')=>`<div class="panel-head"><div class="section-kicker">${escape(k)}</div><h2>${escape(t)}</h2>${d?'<p>'+escape(d)+'</p>':''}</div>`;
const tags=arr=>`<div class="tagrow">${(arr||[]).map(t=>'<span class="tag">'+escape(t)+'</span>').join('')}</div>`;
const link=(label,url,cls='secondary')=>`<a class="${cls}" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`;
function safeUrl(value){try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}}
function repositoryUrl(p){
  if(!p.repo)return '';
  const url=safeUrl(p.repo);if(url)return url;
  const github=githubProfile();
  return github && /^[\w.-]+$/.test(p.repo)?github.url.replace(/\/$/,'')+'/'+encodeURIComponent(p.repo):'';
}
function dataNote(key,empty='No entries added yet.'){
  if(loading)return '<div class="note" role="status">Loading information…</div>';
  if(errors[key])return '<div class="note" role="status">This section could not load. <button class="secondary" data-reload>Retry</button></div>';
  return '<div class="note">'+escape(empty)+'</div>';
}
function highlight(text, phrase){
  if(!phrase)return escape(text);
  const i=text.indexOf(phrase);
  return i<0?escape(text):escape(text.slice(0,i))+'<strong>'+escape(phrase)+'</strong>'+escape(text.slice(i+phrase.length));
}
const card=p=>`<button class="project-card" data-project="${escape(p.id)}" data-tone="${projectTone(p)}"><div class="p-body"><strong>${escape(p.name)}</strong><small>${escape(p.tech.join(' · '))}</small><p>${escape(p.summary)}</p></div><span class="project-open" aria-hidden="true">›</span></button>`;
const skillCards=()=>data.skills.length?`<div class="skill-grid">${data.skills.map(s=>`<article class="skill-card"><h3>${escape(s.name)}</h3><p>${escape(s.items.join(', '))}</p></article>`).join('')}</div>`:dataNote('skills');
const education=()=>data.education.length?data.education.map(e=>`<article class="education-entry"><h3>${escape(e.institution)}</h3><p>${escape(e.degree)}</p>${e.detail?'<small>'+escape(e.detail)+'</small>':''}</article>`).join(''):dataNote('education');
const about=()=>data.profile?`<div class="info-card">${data.profile.about.map(p=>'<p>'+escape(p)+'</p>').join('')}</div>`:dataNote('profile');
function experience(){
  if(!data.experience.length)return dataNote('experience');
  return `<div class="timeline">${data.experience.map(e=>`<article><small>${escape(e.period)}</small><h3>${escape(e.title)}</h3>${e.paragraphs.map(p=>'<p>'+highlight(p,e.highlight)+'</p>').join('')}${e.tech?.length?tags(e.tech):''}${e.projectId&&findProject(e.projectId)?`<button class="secondary" data-project="${escape(e.projectId)}">${escape(e.projectButton||'View project')}</button>`:''}</article>`).join('')}</div>`;
}
function workflow(p){return p.flow?.length?`<div class="sim-steps">${p.flow.map(x=>'<div class="sim-step">'+escape(x)+'</div>').join('')}</div>`:''}
function projectGrid(projects){return projects.length?`<div class="project-grid">${projects.map(card).join('')}</div>`:dataNote('projects','No matching projects.')}
function renderProject(p){
  currentSection='project';currentProject=p.id;panel.dataset.tone=projectTone(p);
  const repo=repositoryUrl(p), live=safeUrl(p.demo);
  content.innerHTML=`<button class="secondary" data-open="projects">‹ All projects</button><div class="project-title"><div class="section-kicker">${escape(p.category)}</div><h2>${escape(p.name)}</h2></div><p>${escape(p.summary)}</p>${tags(p.tech)}${p.problem?`<div class="detail-block"><h3>Problem</h3><p>${escape(p.problem)}</p></div>`:''}${p.solution?`<div class="detail-block"><h3>Approach</h3><p>${escape(p.solution)}</p></div>`:''}${p.flow?.length?`<div class="detail-block"><h3>System workflow</h3>${workflow(p)}</div>`:''}<div class="links">${repo?link('GitHub repository',repo,'primary'):''}${live?link('Live project',live):''}${findDemo(p.sim)?`<button class="secondary" data-sim="${escape(p.sim)}">Try interactive demo</button>`:''}</div>${p.private?'<div class="note">Institutional source code is not publicly shared.</div>':''}`;
  content.scrollTop=0;
}
function renderProjects(){
  const categories=['All',...new Set(data.projects.map(p=>p.category).filter(c=>c!=='All'))];
  if(!categories.includes(filter))filter='All';
  content.innerHTML=heading('','Selected projects')+`<div class="filters">${categories.map(x=>`<button class="filter ${filter===x?'on':''}" data-filter="${escape(x)}">${escape(x)}</button>`).join('')}</div>`+projectGrid(data.projects.filter(p=>filter==='All'||p.category===filter));
}
function renderDemo(){
  if(!data.demos.length){content.innerHTML=heading('','Engineering lab','Explore the engineering workflows through interactive simulations.')+dataNote('demos');return}
  const config=findDemo(demo)||data.demos[0];demo=config.id;panel.dataset.tone=demoTone(config);
  content.innerHTML=heading('','Engineering lab','Explore the engineering workflows through interactive simulations.')+`<div class="demo-tabs">${data.demos.map(d=>`<button data-sim="${escape(d.id)}" data-tone="${demoTone(d)}" class="${demo===d.id?'on':''}">${escape(d.label)}</button>`).join('')}</div><div class="demo-ui" id="demoBody"></div><div class="note">Illustrative simulation using synthetic data. It does not query production systems or perform real database changes.</div>`;
  window.renderPortfolioDemo(config,$('#demoBody'),{escape,toast});
}
function renderSystems(){
  content.innerHTML=heading('','System architecture')+(data.projects.length?data.projects.map(p=>`<article class="detail-block" data-tone="${projectTone(p)}"><h3>${escape(p.name)}</h3>${workflow(p)}<button class="secondary" data-project="${escape(p.id)}">Explore project</button></article>`).join(''):dataNote('projects'));
}
function contactLink(p){return `<a class="contact-item" href="${escape(p.url)}" target="_blank" rel="noopener noreferrer"><div><strong>${escape(p.label)}</strong><small>${escape(p.detail||'Professional profile')}</small></div>${p.id==='linkedin'?'›':'↗'}</a>`}
function renderContact(){
  const github=githubProfile();
  content.innerHTML=heading('','Contact')+`<div class="contact-list">${data.contact.length?data.contact.map(contactLink).join(''):dataNote('contact')}${github?'<button class="contact-item" id="copyProfile"><div style="text-align:left"><strong>Copy GitHub profile link</strong><small>Share my developer profile</small></div>⧉</button>':''}<button class="contact-item" id="viewQuick"><div style="text-align:left"><strong>Quick recruiter view</strong><small>All information in one place</small></div>›</button></div>`;
  if(github)$('#copyProfile').onclick=async()=>{try{await navigator.clipboard.writeText(github.url);toast('GitHub profile copied.')}catch{toast('GitHub: '+github.url)}};
  $('#viewQuick').onclick=()=>{closePanel();setMode('quick')};
}
function renderCoding(){
  const github=githubProfile(), user=escape(data.profile?.terminalUser||'developer');
  const commands=['about','projects','skills','experience','demos','contact','clear'];
  content.innerHTML=heading('','Coding')+(github?`<div class="contact-list"><a class="contact-item" href="${escape(github.url)}" target="_blank" rel="noopener noreferrer"><div><strong>GitHub · ${escape((github.detail||'GitHub').replace(/^@/,''))}</strong><small>Public repositories and code</small></div>↗</a></div>`:dataNote('contact'))+`<h3 style="margin-top:25px">Developer terminal</h3><p>Type a command to explore the portfolio.</p><div class="terminal"><div id="terminalLog">${user}@studio:~$ help\nCommands: ${commands.join(', ')}\n</div><form id="cmdForm"><span>$</span><input id="cmd" placeholder="Type a command" aria-label="Terminal command" autocomplete="off" spellcheck="false"></form></div>`;
  $('#cmdForm').onsubmit=e=>{e.preventDefault();const cmd=$('#cmd').value.trim().toLowerCase();$('#cmd').value='';if(cmd==='clear'){$('#terminalLog').textContent='';return}if(cmd==='help'){$('#terminalLog').textContent+='\n$ help\n'+commands.join(', ')+'\n';return}if(commands.includes(cmd)){openSection(cmd);return}$('#terminalLog').textContent+='\n$ '+cmd+'\nCommand not found. Try help.\n'};
}
function renderSection(id){
  switch(id){
    case 'projects':renderProjects();break;
    case 'skills':content.innerHTML=heading('','Technical skills')+skillCards();break;
    case 'experience':content.innerHTML=heading('','Experience')+experience()+`<div class="detail-block education-block"><h3>Education</h3>${education()}</div>`;break;
    case 'demos':renderDemo();break;
    case 'coding':renderCoding();break;
    case 'systems':renderSystems();break;
    case 'contact':renderContact();break;
    case 'about':content.innerHTML=heading('','About '+(data.profile?.name||'me'),data.profile?.aboutSubtitle||'')+about();break;
    case 'project':{
      const p=findProject(currentProject);
      if(p)renderProject(p);
      else content.innerHTML=heading('','Project')+dataNote('projects','This project is no longer listed.')+'<button class="secondary" data-open="projects">‹ All projects</button>';
      break;
    }
  }
}
function showPanel(){
  if(panel.hidden)previousFocus=document.activeElement;
  overlay.hidden=false;panel.hidden=false;document.body.style.overflow='hidden';
  $('#backPanel').textContent=mode==='quick'?'‹ Back to portfolio':'‹ Back to studio';
}
function openSection(id){
  if(!sections.some(s=>s.id===id)&&id!=='about')return;
  currentSection=id;currentProject='';panel.dataset.tone=id==='demos'?demoTone(findDemo(demo)):sectionTones[id];
  showPanel();renderSection(id);
  content.scrollTop=0;$('#closePanel').focus({preventScroll:true});window.studioFocus?.(id);
}
function openProject(id){
  currentSection='project';currentProject=id;showPanel();panel.dataset.tone=projectTone(findProject(id));
  renderSection('project');$('#closePanel').focus({preventScroll:true});
}
function closePanel(){
  panel.hidden=true;overlay.hidden=true;document.body.style.overflow='';currentSection='';currentProject='';
  window.studioResetFocus?.();previousFocus?.focus?.({preventScroll:true});
}
function renderQuick(){
  const p=data.profile;
  quick.innerHTML=`<section class="quick-hero" data-tone="cyan"><div><h1>${escape(p?.name||'Portfolio')}</h1>${p?`<p class="profile-headline">${escape(p.quickHeadline)}</p><p class="profile-meta">${escape(p.quickMeta)}</p>`:dataNote('profile')}</div><div class="links">${data.contact.filter(c=>c.header).map(c=>link(c.label,c.url)).join('')}<button class="secondary" data-mode="world">3D studio</button></div></section><section class="quick-section" data-tone="amber"><h2>Experience</h2>${experience()}</section><section class="quick-section" data-tone="slate"><h2>Education</h2>${education()}</section><section class="quick-section" data-tone="cyan"><h2>Selected projects</h2>${projectGrid(data.projects)}</section><section class="quick-section" data-tone="blue"><h2>Technical skills</h2>${skillCards()}</section><section class="quick-section" data-tone="slate"><h2>About me</h2>${about()}<div class="links"><button class="secondary" data-open="contact">Contact & profiles</button><button class="secondary" data-open="demos">Interactive engineering demos</button></div></section>`;
}
function setMode(next){
  mode=next;const q=next==='quick';world.hidden=q;quick.hidden=!q;
  $('#worldBtn').classList.toggle('active',!q);$('#quickBtn').classList.toggle('active',q);
  $('#worldBtn').setAttribute('aria-pressed',String(!q));$('#quickBtn').setAttribute('aria-pressed',String(q));
  if(q)renderQuick();else window.studioResize?.();window.scrollTo({top:0,behavior:'instant'});
}
function applyProfile(){
  const p=data.profile;
  $('#profileName').textContent=p?.name||'Portfolio';
  $('#profileHeadline').textContent=p?.headline||'Explore my engineering portfolio';
  document.title=p?p.name+' · Engineering World':'Engineering Portfolio';
  const desc=document.querySelector('meta[name="description"]');
  if(p&&desc)desc.content='Explore '+p.name+'’s interactive engineering portfolio in a virtual 3D studio.';
  const header=$('.header-right');
  header.querySelectorAll('[data-profile-link]').forEach(a=>a.remove());
  const links=data.contact.filter(c=>c.header).map(c=>`<a class="github-link ${c.id==='linkedin'?'linkedin-link':''}" data-profile-link href="${escape(c.url)}" target="_blank" rel="noopener noreferrer">${escape(c.label)}</a>`).join('');
  header.insertAdjacentHTML('afterbegin',links);
}
async function reloadData(){
  if(loadInProgress)return;
  loadInProgress=true;loading=true;
  const result=await window.loadPortfolioData();
  data=result.data;errors=result.errors;loading=false;loadInProgress=false;
  if(!findDemo(demo))demo=data.demos[0]?.id||'';
  applyProfile();
  if(mode==='quick')renderQuick();
  if(!panel.hidden&&currentSection)renderSection(currentSection);
}
let toastTimer;
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3200)}
window.openSection=openSection;window.portfolioSections=sections;
$('#dock').innerHTML=sections.map(s=>`<button data-open="${s.id}" title="${s.hint}">${s.label}</button>`).join('');
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-open],[data-project],[data-filter],[data-sim],[data-mode],[data-reload]');if(!el)return;
  if(el.hasAttribute('data-reload')){reloadData();return}
  if(el.dataset.open)openSection(el.dataset.open);
  if(el.dataset.project)openProject(el.dataset.project);
  if(el.dataset.filter){filter=el.dataset.filter;renderProjects()}
  if(el.dataset.sim){demo=el.dataset.sim;openSection('demos')}
  if(el.dataset.mode)setMode(el.dataset.mode);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!panel.hidden){closePanel();return}
  if(e.key==='Tab'&&!panel.hidden){
    const els=[...panel.querySelectorAll('a[href],button:not([disabled]),input,textarea,select,[tabindex="0"]')].filter(x=>!x.hidden&&x.offsetParent!==null);
    if(els.length&&e.shiftKey&&document.activeElement===els[0]){e.preventDefault();els.at(-1).focus()}
    else if(els.length&&!e.shiftKey&&document.activeElement===els.at(-1)){e.preventDefault();els[0].focus()}
  }
  if(e.key==='Enter'&&e.target.matches('[data-open][tabindex="0"]'))openSection(e.target.dataset.open);
});
$('#closePanel').onclick=closePanel;$('#backPanel').onclick=closePanel;overlay.onclick=closePanel;
$('#worldBtn').onclick=()=>setMode('world');$('#quickBtn').onclick=()=>setMode('quick');$('#home').onclick=e=>{e.preventDefault();setMode('world')};
let day=false;
$('#themeBtn').onclick=()=>{day=!day;document.body.classList.toggle('day',day);$('#themeBtn').textContent=day?'☀':'☾';$('#lightingLabel').textContent=day?'Daylight':'Studio lighting';window.studioLighting?.(day)};
reloadData();
