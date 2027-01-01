'use strict';
// Data-only files are fetched independently; a bad file never prevents the
// remaining sections (or the 3D studio) from being used.
(() => {
  const files = ['profile','projects','skills','experience','education','contact','demos'];
  const text = v => typeof v === 'string' && v.trim().length > 0;
  const strings = v => Array.isArray(v) && v.every(text);
  const object = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const slug = v => text(v) && /^[a-z0-9][a-z0-9_-]*$/i.test(v);
  const unique = list => new Set(list.map(x => x.id)).size === list.length;
  const percentage = v => Number.isFinite(v) && v >= 0 && v <= 100;
  const optionalText = v => v === undefined || typeof v === 'string';
  function isUrl(v) {
    try { return ['http:','https:'].includes(new URL(v).protocol); }
    catch { return false; }
  }
  const list = (v,check) => Array.isArray(v) && v.every(x => object(x) && check(x));
  const validators = {
    profile: v => object(v) && text(v.name) && text(v.headline) && text(v.quickHeadline) &&
      text(v.quickMeta) && strings(v.about) && optionalText(v.terminalUser) && optionalText(v.aboutSubtitle),
    projects: v => list(v,x => slug(x.id) && text(x.name) && text(x.category) &&
      text(x.summary) && strings(x.tech) && optionalText(x.problem) &&
      optionalText(x.solution) && (x.flow===undefined || strings(x.flow)) &&
      optionalText(x.repo) && optionalText(x.sim) && (x.demo===undefined || isUrl(x.demo)) &&
      optionalText(x.tone)) && unique(v),
    skills: v => list(v,x => text(x.name) && strings(x.items)),
    experience: v => list(v,x => text(x.period) && text(x.title) && strings(x.paragraphs) &&
      (x.tech===undefined || strings(x.tech)) && optionalText(x.projectId) &&
      optionalText(x.projectButton) && optionalText(x.highlight)),
    education: v => list(v,x => text(x.institution) && text(x.degree) && optionalText(x.detail)),
    contact: v => list(v,x => slug(x.id) && text(x.label) && isUrl(x.url) && optionalText(x.detail)) && unique(v),
    demos: v => list(v,x => slug(x.id) && text(x.label) && text(x.title) && text(x.description) &&
      (x.type==='bin-assignment' ? percentage(x.initialFill) && percentage(x.threshold) :
       x.type==='appeal-routing' ? list(x.categories,c => text(c.name) && text(c.authority)) && x.categories.length>0 :
       x.type==='premise-validation' ? text(x.premise) && text(x.check) && text(x.effect) &&
         list(x.schemaChoices,c => ['missing','present'].includes(c.value) && text(c.label)) && x.schemaChoices.length>0 : false)) && unique(v)
  };
  window.loadPortfolioData = async function () {
    const results = await Promise.allSettled(files.map(async name => {
      const response = await fetch('./data/'+name+'.json', {cache:'no-cache'});
      if (!response.ok) throw new Error('HTTP '+response.status);
      const data = await response.json();
      if (!validators[name](data)) throw new Error('Invalid JSON data structure');
      return data;
    }));
    const data = {}, errors = {};
    results.forEach((result,i) => {
      const name=files[i];
      if (result.status==='fulfilled') data[name]=result.value;
      else {
        data[name]=name==='profile'?null:[];
        errors[name]=String(result.reason?.message || result.reason);
        console.warn('Portfolio data: '+name,errors[name]);
      }
    });
    return {data,errors};
  };
})();
