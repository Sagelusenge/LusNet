import React, { useEffect, useRef, useState } from 'react';
import { api } from './api';

const blank = { name: '', websiteUrl: '' };
export default function Partners({ admin = false, canEdit = false }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(blank);
  const [id, setId] = useState(null);
  const [logo, setLogo] = useState(undefined);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const file = useRef(null);
  const version = useRef(0);
  const pending = useRef(false);
  useEffect(() => {
    let active = true;
    async function refresh() {
      if (document.hidden || pending.current) return;
      const current = ++version.current;
      try { const rows = await api.partners(); if (active && current === version.current) setItems(rows); }
      catch (err) { if (active && admin) setError(err.message); }
      finally { if (active) setLoading(false); }
    }
    refresh();
    window.addEventListener('focus', refresh);
    const timer = setInterval(refresh,60000);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus',refresh); };
  }, [admin]);
  function reset() { setId(null); setForm(blank); setLogo(undefined); if (file.current) file.current.value = ''; }
  async function chooseLogo(event) {
    const selected = event.target.files[0];
    setLogo(undefined); setError('');
    if (!selected) return;
    if (!['image/png','image/jpeg','image/webp'].includes(selected.type) || selected.size > 300 * 1024) {
      setError('Choisissez un logo PNG, JPEG ou WebP de 300 Ko maximum.'); event.target.value = ''; return;
    }
    pending.current = true; setBusy(true);
    try {
      const value = await new Promise((resolve,reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(selected); });
      setLogo(value);
    } catch { setError('Impossible de lire cette image.'); }
    finally { pending.current = false; setBusy(false); }
  }
  async function mutate(action, message) {
    if (pending.current) return;
    pending.current = true; ++version.current; setBusy(true); setError(''); setNotice('');
    try {
      await action(); reset(); setNotice(message);
      try { setItems(await api.partners()); }
      catch { setError('Modification enregistrée. Actualisez la page pour recharger la liste.'); }
    } catch (err) { setError(err.message); }
    finally { pending.current = false; setBusy(false); }
  }
  if (!admin && items.length === 0) return null;
  return <section className={admin ? 'panel partners-section' : 'public-section partners-section'} aria-labelledby={admin ? 'partners-admin-title' : 'partners-title'}>
    <h2 id={admin ? 'partners-admin-title' : 'partners-title'}>{admin ? 'Partenaires' : 'Nos partenaires'}</h2>
    <p>{admin ? 'Ajoutez une entreprise avec son logo et, si disponible, le lien de son site. Elle apparaîtra sur l’accueil.' : 'Les entreprises et partenaires qui nous accompagnent.'}</p>
    {admin && canEdit && <form className="form-grid partner-form" onSubmit={event => { event.preventDefault(); mutate(() => id === null ? api.createPartner({...form,logo}) : api.updatePartner(id,{...form,logo}), 'Partenaire enregistré et publié sur l’accueil.'); }}>
      <label className="field"><span>Nom de l’entreprise ou du partenaire</span><input required maxLength={120} value={form.name} disabled={busy} onChange={e => setForm({...form,name:e.target.value})} /></label>
      <label className="field"><span>Lien du site (facultatif)</span><input type="url" placeholder="https://exemple.com" maxLength={2048} value={form.websiteUrl} disabled={busy} onChange={e => setForm({...form,websiteUrl:e.target.value})} /></label>
      <label className="field"><span>Logo · PNG, JPEG ou WebP · 300 Ko maximum</span><input ref={file} type="file" accept="image/png,image/jpeg,image/webp" required={id === null && !logo} disabled={busy} onChange={chooseLogo} /></label>
      {(logo || id !== null) && <img className="partner-logo" src={logo || api.partnerLogo(items.find(item => item.id === id) || {id})} alt="Aperçu du logo" />}
      <div className="coverage-zone-actions"><button className="primary-button" disabled={busy || !form.name.trim() || (id === null && !logo)}>{busy ? 'Enregistrement…' : id === null ? 'Ajouter le partenaire' : 'Enregistrer'}</button>{id !== null && <button type="button" className="small-button" disabled={busy} onClick={reset}>Annuler</button>}</div>
    </form>}
    {admin && error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
    {admin && loading && <p role="status">Chargement des partenaires…</p>}
    {admin && !loading && !items.length && <p>Aucun partenaire enregistré.</p>}
    <div className="partners-grid">{items.map(item => {
      const content = <><img className="partner-logo" src={api.partnerLogo(item)} alt={`Logo ${item.name}`} loading="lazy" width="180" height="100" /><strong>{item.name}</strong></>;
      return <article className="partner-card" key={item.id}>
        {item.website_url ? <a className="partner-link" href={item.website_url} target="_blank" rel="noopener noreferrer" aria-label={`${item.name} — ouvrir le site dans un nouvel onglet`}>{content}<span>Visiter le site ↗</span></a> : <div className="partner-link">{content}</div>}
        {admin && canEdit && <div className="coverage-zone-actions"><button className="small-button" disabled={busy} onClick={() => { setId(item.id); setForm({name:item.name,websiteUrl:item.website_url || ''}); setLogo(undefined); setNotice(''); if (file.current) file.current.value = ''; }}>Modifier</button><button className="small-button" disabled={busy} onClick={() => { if (window.confirm(`Supprimer le partenaire « ${item.name} » ?`)) mutate(() => api.deletePartner(item.id),'Partenaire supprimé.'); }}>Supprimer</button></div>}
      </article>;
    })}</div>
  </section>;
}
