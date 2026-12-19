import React, { useEffect, useRef, useState } from 'react';
import { api } from './api';

const blank = {title:'',body:'',category:'news',published:false};
const advice = [
  ['Mieux placer son routeur Wi-Fi', 'Installez le routeur dans un espace dégagé, en hauteur et aussi central que possible. Évitez de le cacher dans un meuble fermé ou derrière de gros objets métalliques.'],
  ['Que vérifier si Internet ne fonctionne plus ?', 'Vérifiez l’alimentation du routeur et les câbles accessibles. Essayez avec un autre appareil. Vous pouvez redémarrer le routeur en coupant puis rétablissant son alimentation après quelques secondes. N’appuyez pas sur RESET : cela peut effacer sa configuration. Si le problème persiste, contactez le support.'],
  ['Comprendre le débit de sa connexion', 'Le débit disponible est partagé entre les appareils qui utilisent Internet en même temps. Un téléchargement important ou une vidéo peut ralentir les autres usages. Pour comparer des mesures, testez dans des conditions similaires et, si possible, avec un câble Ethernet.']
];
export default function Publications({admin = false, canEdit = false}) {
  const [items,setItems] = useState([]);
  const [form,setForm] = useState(blank);
  const [id,setId] = useState(null);
  const [photo,setPhoto] = useState(undefined);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [busy,setBusy] = useState(false);
  const [loading,setLoading] = useState(true);
  const input = useRef(null);
  const pending = useRef(false);
  const version = useRef(0);
  const reset = () => {setForm(blank);setId(null);setPhoto(undefined);if(input.current) input.current.value='';};
  useEffect(() => {
    let active = true;
    async function refresh() {
      if (pending.current || document.hidden) return;
      const request = ++version.current;
      try {const rows = await (admin ? api.adminPublications() : api.publications()); if(active && request === version.current) setItems(rows);}
      catch(err) {if(active && admin) setError(err.message);}
      finally {if(active) setLoading(false);}
    }
    refresh(); const timer = setInterval(refresh,60000); window.addEventListener('focus',refresh);
    return () => {active=false;clearInterval(timer);window.removeEventListener('focus',refresh);};
  },[admin]);
  async function choosePhoto(event) {
    const file = event.target.files[0];setError('');
    if(!file) return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 300*1024) {setError('Photo PNG, JPEG ou WebP de 300 Ko maximum.');event.target.value='';return;}
    pending.current=true;setBusy(true);
    try {setPhoto(await new Promise((resolve,reject) => {const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);}));}
    catch {setError('Impossible de lire la photo.');}
    finally {pending.current=false;setBusy(false);}
  }
  async function mutate(action,message) {
    if(pending.current) return;
    pending.current=true;++version.current;setBusy(true);setError('');setNotice('');
    try {await action();reset();setNotice(message);try {setItems(await api.adminPublications());} catch {setError('Modification enregistrée. Actualisez pour recharger la liste.');}}
    catch(err) {setError(err.message);}
    finally {pending.current=false;setBusy(false);}
  }
  if(admin) return <section className="panel">
    <h2>Actualités et conseils</h2><p>Préparez un brouillon ou publiez un article sur l’accueil. La photo est facultative.</p>
    {canEdit && <form className="form-grid publication-form" onSubmit={e=>{e.preventDefault();mutate(()=>id===null?api.createPublication({...form,photo}):api.updatePublication(id,{...form,photo}),form.published?'Article publié sur l’accueil.':'Brouillon enregistré.');}}>
      <label className="field"><span>Titre</span><input required maxLength={160} value={form.title} disabled={busy} onChange={e=>setForm({...form,title:e.target.value})}/></label>
      <label className="field"><span>Rubrique</span><select value={form.category} disabled={busy} onChange={e=>setForm({...form,category:e.target.value})}><option value="news">Actualité</option><option value="advice">Conseil pratique</option></select></label>
      <label className="field field-wide"><span>Texte</span><textarea rows={7} required maxLength={12000} value={form.body} disabled={busy} onChange={e=>setForm({...form,body:e.target.value})}/></label>
      <label className="field"><span>Photo · 300 Ko maximum</span><input ref={input} type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={choosePhoto}/></label>
      {photo && <img className="publication-photo" src={photo} alt="Aperçu de la photo"/>}
      {id!==null && items.find(item=>item.id===id)?.has_photo && photo===undefined && <p>La photo existante sera conservée.</p>}
      <div><button className="small-button" type="button" disabled={busy} onClick={()=>{setPhoto(null);if(input.current)input.current.value='';}}>Retirer la photo</button></div>
      <label className="field"><span>Visibilité</span><select disabled={busy} value={form.published?'public':'draft'} onChange={e=>setForm({...form,published:e.target.value==='public'})}><option value="draft">Brouillon</option><option value="public">Publié sur l’accueil</option></select></label>
      <div className="coverage-zone-actions"><button className="primary-button" disabled={busy}>{busy?'Enregistrement…':'Enregistrer'}</button>{id!==null && <button className="small-button" type="button" disabled={busy} onClick={reset}>Annuler</button>}</div>
    </form>}
    {error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}{loading && <p role="status">Chargement…</p>}
    {!loading && !items.length && <p>Aucun article enregistré.</p>}
    <div className="publication-grid">{items.map(item=><article className="publication-card" key={item.id}><small>{item.category==='news'?'Actualité':'Conseil'} · {Number(item.published)?'Publié':'Brouillon'}</small><h3>{item.title}</h3><p>{item.body.slice(0,160)}{item.body.length>160?'…':''}</p>{canEdit && <div className="coverage-zone-actions"><button className="small-button" disabled={busy} onClick={()=>{setId(item.id);setForm({title:item.title,body:item.body,category:item.category,published:Boolean(Number(item.published))});setPhoto(undefined);if(input.current)input.current.value='';setNotice('');}}>Modifier</button><button className="small-button" disabled={busy} onClick={()=>{if(window.confirm(`Supprimer « ${item.title} » ?`))mutate(()=>api.deletePublication(item.id),'Article supprimé.');}}>Supprimer</button></div>}</article>)}</div>
  </section>;
  const news=items.filter(item=>item.category==='news');
  const tips=items.filter(item=>item.category==='advice');
  const cards = rows => <div className="publication-grid">{rows.map(item=><article className="publication-card" key={item.id}>{Boolean(Number(item.has_photo)) && <img className="publication-photo" src={api.publicationPhoto(item)} alt={item.title} loading="lazy" width="480" height="270"/>}<small>Mis à jour le {new Date(item.updated_at).toLocaleDateString('fr-FR')}</small><h3>{item.title}</h3><details><summary>Lire l’article</summary><p className="publication-body">{item.body}</p></details></article>)}</div>;
  return <>
    {news.length>0 && <section className="public-section" id="actualites"><h2>Actualités LwasivaNet</h2>{cards(news)}</section>}
    <section className="public-section practical-advice" id="conseils"><h2>Conseils pratiques</h2><p>Des gestes simples pour profiter de votre connexion au quotidien.</p>{cards(tips)}{advice.map(([title,body])=><details key={title}><summary>{title}</summary><p>{body}</p></details>)}</section>
  </>;
}
