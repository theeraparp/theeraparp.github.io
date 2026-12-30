/* Public content only. Both GitHub Pages and the loopback Strapi preview use this reader. */
window.loadPortfolio=async function({projects,art,icons,originalProjects,email,profileLinks}){
 if(!/^https?:$/.test(location.protocol))return;
 const controller=new AbortController();
 const deadline=setTimeout(()=>controller.abort(),6500);
 async function get(key){
  const res=await fetch('./content/'+key+'.json',{cache:'no-cache',signal:controller.signal});
  if(!res.ok)throw Error('Unable to read '+key);
  return res.json();
 }
 const [profile,portfolio,blog]=await Promise.all([get('profile'),get('projects'),get('blog')].map(p=>p.catch(e=>{console.warn(e);return null})));
 clearTimeout(deadline);
 const $=s=>document.querySelector(s);
 const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
 const article=route=>$('article[data-section="'+route+'"]');
 const media=url=>{
  const clean=String(url||'').replace(/^\/+/,'');
  return /^uploads\/[a-z0-9_()-][a-z0-9_. ()-]*\.(?:jpe?g|png|webp|gif|avif)$/i.test(clean)?clean:'';
 };
 function valid(items){
  const seen=new Set();
  return Array.isArray(items)&&items.every(item=>{
   if(!item||typeof item.title!=='string'||!item.title.trim()||typeof item.body!=='string'||!item.body.trim()||typeof item.slug!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug)||seen.has(item.slug))return false;
   seen.add(item.slug);return true;
  });
 }
 const md=window.markdownit({html:false,breaks:true,linkify:false});
 md.validateLink=href=>/^(?:https?:\/\/|mailto:|#[a-z0-9-]+\/[a-z0-9-]+$|\/?uploads\/)/i.test(href);
 md.renderer.rules.image=(tokens,i)=>{
  const src=media(decodeURIComponentSafe(tokens[i].attrGet('src')));
  return src?image(src,tokens[i].content):esc(tokens[i].content);
 };
 function decodeURIComponentSafe(s){try{return decodeURIComponent(s)}catch{return ''}}
 function image(path,label){
  const src=media(path);
  return src?'<a class="enlarge recess cmsImage" href="'+esc(src)+'"><img loading="lazy" alt="'+esc(label)+'" src="'+esc(src)+'"></a>':'';
 }
 function render(text,original){
  const holder=document.createElement('div');
  holder.innerHTML=md.render(String(text||''));
  const slots=original?[...original.children].filter(e=>e.matches('section,figure,table,img')):[];
  const headings=original?[...original.querySelectorAll('h3[data-anchor]')]:[];
  for(const p of holder.querySelectorAll('p')){
   const marker=p.textContent.trim().match(/^\[\[media-(\d+)\]\]$/);
   if(marker&&slots[Number(marker[1])-1])p.replaceWith(slots[Number(marker[1])-1].cloneNode(true));
  }
  for(const el of holder.querySelectorAll('h1,h2,h3,h4,h5,h6')){
   const old=headings.find(h=>h.textContent===el.textContent);
   const h=document.createElement('h3');h.innerHTML=el.innerHTML;
   if(old){h.dataset.anchor=old.dataset.anchor;h.tabIndex=-1}
   el.replaceWith(h);
  }
  for(const a of holder.querySelectorAll('a:not(.enlarge)')){
   const href=a.getAttribute('href')||'';
   if(href.startsWith('#'))a.dataset.route=href.slice(1);
   else{a.target='_blank';a.rel='noopener noreferrer'}
  }
  return holder.innerHTML;
 }
 function entry(route,label,icon,kind='entry'){
  const a=document.createElement('a');a.className=kind;a.href='#'+route;a.dataset.route=route;
  a.innerHTML=icons[icon]+'<span>'+esc(label)+'</span>'+icons['angle-right'];
  return a;
 }
 function page(route,label,title,subtitle,html,book,icon){
  const section=$('.readPage[data-book="'+book+'"]');
  section.querySelector('.directory').append(entry(route,label,icon));
  const el=document.createElement('article');el.className='pageText';el.dataset.section=route;el.tabIndex=0;el.hidden=true;
  el.innerHTML='<div class="topicHead"><header><h2>'+esc(title)+'</h2><div>'+esc(subtitle)+'</div></header></div><div class="copy">'+html+'</div>';
  section.querySelector('.scrollRail').before(el);return el;
 }
 if(profile&&profile.displayName&&profile.introduction){
  const intro=article('profile/about');
  if(profile.displayName!==intro.querySelector('h2').textContent){
   const identity=$('#brand .identity'),role=identity.querySelector('small');
   const [first,...rest]=profile.displayName.trim().split(/\s+/),family=document.createElement('span');
   family.textContent=rest.join(' ');
   identity.replaceChildren(document.createTextNode(first+' '),family,role);
  }
  intro.querySelector('h2').textContent=profile.displayName;
  intro.querySelector('header div').textContent=profile.role||'';
  intro.querySelector('.copy').innerHTML=render(profile.introduction)+'<h3>Outside work</h3>'+render(profile.outsideWork);
  if(typeof profile.email==='string'&&/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(profile.email))email=profile.email;
  const fields={DOB:profile.birthDate,Phone:profile.phone,Education:profile.education,Experience:profile.experience,Hobbies:profile.hobbies};
  const contacts=document.createElement('div');contacts.innerHTML=profileLinks;
  for(const dt of article('profile/bio').querySelectorAll('dt')){
   const label=dt.textContent.trim(),dd=dt.nextElementSibling;
   if(typeof fields[label]==='string')dd.textContent=fields[label];
   if(label==='Email')dd.innerHTML='<a href="mailto:'+email+'">'+email+'</a>';
   const account=label==='GitHub'?profile.github:label==='LinkedIn'?profile.linkedIn:null;
   if(typeof account==='string'&&/^https:\/\/(?:www\.)?(?:linkedin\.com\/in|github\.com)\/[a-z0-9_-]+\/?$/i.test(account)){
    const link=contacts.querySelector('a[aria-label^="'+label+' profile"]');
    if(link)link.href=account;
    const bioLink=dd.querySelector('a');
    if(bioLink)bioLink.href=account;
   }
  }
  profileLinks=contacts.innerHTML;
 }
 if(valid(portfolio?.projects)&&portfolio.projects.every(p=>['Personal','Systems','Product'].includes(p.category)&&p.organization&&p.summary)){
  const records=portfolio.projects;
  const originals=new Map(originalProjects.map((p,i)=>[p.slug,{source:p,tuple:projects[i],art:art[i]}]));
  const index=article('profile/portfolio').querySelector('.indexGrid');
  const items=[],covers=[];
  const active=new Set(records.map(p=>p.slug));
  for(const [slug,old] of originals){
   if(active.has(slug))continue;
   const route=old.tuple[9];
   article(route).remove();
   $('.entry[data-route="'+route+'"]')?.remove();
   document.querySelectorAll('a[data-route="'+route+'"]').forEach(a=>a.replaceWith(a.textContent));
  }
  index.replaceChildren();
  for(const p of records){
   const old=originals.get(p.slug);
   const row=old?[...old.tuple]:[null,null,null,'folder',null,null,null,null,null,'projects/'+p.slug];
   const route=row[9],title=p.headline||p.title,subtitle=p.subtitle||p.organization;
   const cover=media(p.coverPath);
   row[0]=esc(p.title);row[1]=esc(p.organization);row[2]=p.category;row[5]=esc(p.summary);
   if(cover)row[10]=true;
   items.push(row);
   const placeholder='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 328 178"><rect width="328" height="178" fill="#38432f"/><g transform="translate(128 53) scale(4)" color="#ffe293">'+icons.folder+'</g></svg>';
   covers.push(cover||old?.art||'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(placeholder));
   const anchor=entry(route,p.title,row[3],'indexLink');
   if(p.slug==='kintaorai')index.prepend(anchor);else index.append(anchor);
   if(!old){
    page(route,p.title,title,subtitle,image(cover,p.title)+render(p.body),'early-work',row[3]);continue;
   }
   const el=article(route);
   if(old.source.title!==p.title)$('.entry[data-route="'+route+'"] span').textContent=p.title;
   if(p.slug==='kintaorai'){
    if(p.title!==old.source.title){
     $('#spotlight strong').textContent=p.title;
     $('#spotlight').setAttribute('aria-label','Explore '+p.title+', my featured project');
     $('.bookLinks a[data-route="'+route+'"]').lastChild.textContent=p.title;
    }
    el.querySelector('h2').textContent=p.title;
    if(p.body!==old.source.body){
     const [first,...rest]=p.body.split(/\n\s*\n/);
     el.querySelector('.ktIntro p').innerHTML=md.renderInline(first);
     const story=el.querySelector('.ktStory .ktFlag').parentNode;
     story.innerHTML=story.firstElementChild.outerHTML+render(rest.join('\n\n'));
    }
   }else{
    el.querySelector('h2').textContent=title;
    const sub=el.querySelector('.topicHead header div');if(sub)sub.textContent=subtitle;
    const copy=el.querySelector('.copy');
    if(p.body!==old.source.body)copy.innerHTML=render(p.body,copy);
    if(cover)copy.insertAdjacentHTML('afterbegin',image(cover,p.title));
   }
  }
  projects.splice(0,projects.length,...items);art.splice(0,art.length,...covers);
  $('#count').textContent=items.length+(items.length===1?' project':' projects');
  if(!active.has('kintaorai'))$('#spotlight').hidden=true;
  for(const book of document.querySelectorAll('.readPage')){
   const first=book.querySelector('article');
   const tab=[...document.querySelectorAll('.bookLinks a')].find(a=>a.dataset.route.startsWith(book.dataset.book+'/'));
   if(!first){tab?.remove();book.remove();continue}
   if(tab&&!article(tab.dataset.route)){tab.dataset.route=first.dataset.section;tab.href='#'+tab.dataset.route}
  }
 }
 if(valid(blog?.posts)&&blog.posts.length){
  const posts=blog.posts.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  const button=document.createElement('button');button.className='choice';button.dataset.go='blog';button.textContent='Blog';
  $('nav [data-go="about"]').after(button);$('#menu').classList.add('withBlog');
  const root=page('profile/blog','Blog','Blog','', '', 'profile','book').querySelector('.copy');
  for(const post of posts){
   const route='blog/'+post.slug;
   const date=/^\d{4}-\d{2}-\d{2}$/.test(post.date||'')?new Date(post.date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):'';
   const a=entry(route,post.title,'book','indexLink');
   const note=document.createElement('small');note.textContent=[date,post.summary].filter(Boolean).join(' · ');
   if(note.textContent)a.querySelector('span').append(note);
   root.append(a);
   page(route,post.title,post.title,date,image(post.coverPath,post.title)+render(post.body),'profile','book');
  }
 }
 return {email,profileLinks};
};
