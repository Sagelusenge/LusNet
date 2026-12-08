import {useEffect} from 'react';
import {api} from './api';
let lastPage = null;
const send = (page,type,target) => {
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1' || !crypto.randomUUID) return;
  api.trackSiteEvent({eventId:crypto.randomUUID(),page,type,target}).catch(()=>{});
};
export default function SiteExperience({active}) {
  useEffect(()=>{
    const page = ['login','register'].includes(active) ? active : 'home';
    if(lastPage !== page){lastPage=page;send(page,'page_view');}
    const click = event => {
      const element = event.target.closest?.('a,button,summary');
      if(!element) return;
      const href=element.getAttribute('href') || '';
      let target=element.dataset.track;
      if(!target){
        if(href.includes('wa.me/'))target='whatsapp';
        else if(href.startsWith('tel:'))target='phone';
        else if(href.startsWith('mailto:'))target='email';
        else if(href==='#devis')target='quote';
        else if(href==='#offres')target='offers';
        else if(href==='#couverture')target='coverage';
        else if(element.matches('.partner-link[href]'))target='partner';
        else if(element.matches('.publication-card summary'))target='article';
      }
      if(target)send(page,'click',target);
    };
    document.addEventListener('click',click);
    return ()=>document.removeEventListener('click',click);
  },[active]);
  useEffect(()=>{
    if(!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const seen=new Set();
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add('scroll-reveal-visible');observer.unobserve(entry.target);}
    }),{threshold:0.08});
    const scan=()=>document.querySelectorAll('.public-section, .technology-section, .public-contact-strip, .enterprise-band').forEach(element=>{
      if(seen.has(element))return;seen.add(element);
      if(element.getBoundingClientRect().top < innerHeight)return;
      element.classList.add('scroll-reveal');observer.observe(element);
    });
    scan();const mutation=new MutationObserver(scan);mutation.observe(document.getElementById('root'),{childList:true,subtree:true});
    return ()=>{observer.disconnect();mutation.disconnect();seen.forEach(el=>el.classList.remove('scroll-reveal','scroll-reveal-visible'));};
  },[active]);
  return null;
}
