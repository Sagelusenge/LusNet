import React, { useState } from 'react';
import { ArrowRight, Check, Globe, MonitorSmartphone, Play, Zap, Gauge } from 'lucide-react';
import './plan-comparator.css';
import { api } from './api';
import { comparePlans, matchCoverage } from './lib/home-tools.mjs';

export function CoverageSearch({zones, loading, error}) {
  const [search,setSearch]=useState('');
  const [form,setForm]=useState({fullName:'',phone:'',address:''});
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [failure,setFailure]=useState('');
  const matches=matchCoverage(zones,search);
  async function request(event) {
    event.preventDefault(); if(busy)return;
    setBusy(true);setFailure('');setMessage('');
    try {
      await api.sendContact({fullName:form.fullName.trim(),phone:form.phone.trim(),subject:`Demande de couverture : ${search.trim()}`,message:`Quartier : ${search.trim()}\nAdresse / précision : ${form.address.trim() || 'Non précisée'}\nJe souhaite être recontacté au sujet de la couverture dans ma zone.`});
      setMessage('Votre demande a été transmise à notre équipe.');setForm({fullName:'',phone:'',address:''});
    } catch(err) {setFailure(err.message);}
    finally {setBusy(false);}
  }
  return <div className="coverage-search">
    <label className="field"><span>Rechercher votre quartier</span><input type="search" maxLength={120} placeholder="Saisissez le nom de votre quartier" value={search} disabled={busy} onChange={e=>{setSearch(e.target.value);setMessage('');setFailure('');}}/></label>
    {search.trim() && !loading && !error && <div aria-live="polite">{matches.length ? <ul className="coverage-zone-list">{matches.map(zone=><li key={zone.id}><strong>{zone.name}</strong><span className={`coverage-zone-status coverage-zone-status--${zone.status}`}>{zone.status==='covered'?'Couverte':'Bientôt disponible'}</span></li>)}</ul> : <p>Ce quartier n’est pas encore répertorié. Cela ne confirme pas une absence de couverture : demandez une vérification.</p>}</div>}
    {search.trim() && !loading && !error && (!matches.length || matches.every(zone=>zone.status!=='covered')) && <form className="form-grid" onSubmit={request}>
      <label className="field"><span>Votre nom</span><input required maxLength={180} disabled={busy} value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})}/></label>
      <label className="field"><span>Téléphone pour vous recontacter</span><input required type="tel" maxLength={40} disabled={busy} value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
      <label className="field"><span>Avenue ou précision (facultatif)</span><input maxLength={300} disabled={busy} value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label>
      <p>Ces informations seront utilisées par notre équipe pour répondre à votre demande de couverture.</p>
      <button className="primary-button" disabled={busy || !form.fullName.trim() || !form.phone.trim()}>{busy?'Envoi…':'Demander une vérification'}</button>
    </form>}
    {message && <p role="status">{message}</p>}{failure && <p role="alert">{failure}</p>}
  </div>;
}

export function PlanComparator({plans,onChoose,loading,error}) {
  const [devices,setDevices]=useState('2');
  const [usage,setUsage]=useState('basic');
  const result=comparePlans(plans,devices,usage);
  const money=value=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'USD'}).format(Number(value));
  const usages = [
    {value:'basic', title:'Au quotidien', description:'Navigation, messages et réseaux sociaux', Icon:Globe},
    {value:'video', title:'Vidéos & appels', description:'Streaming et appels en ligne', Icon:Play},
    {value:'intensive', title:'Usage intensif', description:'Téléchargements et usages exigeants', Icon:Zap}
  ];
  return <section className="public-section plan-comparator" id="comparateur" aria-labelledby="comparator-title">
    <header className="pc-heading"><span className="pc-eyebrow">VOTRE CONNEXION, À VOTRE MESURE</span><h2 id="comparator-title">Quel bouquet pour vos usages ?</h2><p>Deux choix simples pour trouver l’offre qui vous correspond.</p></header>
    <div className="pc-layout">
      <div className="pc-controls">
        <fieldset className="pc-devices"><legend><span className="pc-step">01</span> Vos appareils connectés</legend><p>Combien d’appareils utilisez-vous en même temps ?</p><div className="pc-device-picker" role="group" aria-label="Appareils actifs simultanément">{[1,2,3,4,5,6,8,10,15,20].map(n=><button type="button" key={n} aria-label={`${n} appareil${n>1?'s':''}`} aria-pressed={Number(devices)===n} onClick={()=>setDevices(String(n))}>{n}</button>)}</div><span className="pc-device-summary"><MonitorSmartphone size={17} aria-hidden="true"/>{devices} appareil{Number(devices)>1?'s':''} actif{Number(devices)>1?'s':''} simultanément</span></fieldset>
        <fieldset className="pc-usages"><legend><span className="pc-step">02</span> Votre usage principal</legend><div className="pc-usage-list">{usages.map(({value,title,description,Icon})=><label className="pc-usage" key={value}><input type="radio" name="comparator-usage" value={value} checked={usage===value} onChange={()=>setUsage(value)}/><Icon size={22} aria-hidden="true"/><span><strong>{title}</strong><small>{description}</small></span><span className="pc-radio" aria-hidden="true">{usage===value && <Check size={13}/>}</span></label>)}</div></fieldset>
      </div>
      <aside className="pc-result" aria-live="polite" aria-atomic="true">
        {loading ? <p role="status">Chargement des offres…</p> : error ? <p>Le comparateur sera disponible lorsque les offres auront pu être actualisées.</p> : !result.plans.length ? <p>Aucune offre disponible pour le moment.</p> : <>
          <div className="pc-estimate"><Gauge size={22} aria-hidden="true"/><span>Votre besoin estimé<strong>{result.target} <small>Mbps</small></strong></span><span className="pc-indicative">Indicatif</span></div>
          <div className="pc-recommendation" key={result.recommendation?.id ?? 'custom'}><span className="pc-eyebrow">{result.recommendation ? 'LE BOUQUET CONSEILLÉ' : 'UN BESOIN SUR MESURE'}</span>{result.recommendation ? <><h3>{result.recommendation.name}</h3><p className="pc-price">{money(result.recommendation.monthly_price_usd)}<span>/ mois</span></p><span className="pc-speed"><Zap size={16} aria-hidden="true"/>{result.recommendation.bandwidth_mbps} Mbps</span><p className="pc-explanation">Le prix le plus bas parmi nos offres atteignant votre besoin estimé.</p><a className="pc-cta" href="#devis" onClick={()=>onChoose(result.recommendation)}>Demander ce bouquet<ArrowRight size={18} aria-hidden="true"/></a></> : <><h3>Parlons de vos besoins</h3><p className="pc-explanation">Aucun bouquet affiché n’atteint cette estimation. Notre équipe peut étudier une offre adaptée.</p><a className="pc-cta" href="#devis">Demander un devis<ArrowRight size={18} aria-hidden="true"/></a></>}</div>
        </>}
      </aside>
    </div>
    {!loading && !error && result.plans.length>0 && <div className="pc-comparison"><h3>Tous les bouquets, en un regard</h3><div className="pc-offers">{result.plans.map(plan=>{const recommended=plan.id===result.recommendation?.id;return <article className={`pc-offer${recommended?' is-recommended':''}`} key={plan.id}><div className="pc-offer-top"><h4>{plan.name}</h4>{recommended && <span><Check size={12} aria-hidden="true"/>Conseillé</span>}</div><p className="pc-offer-speed">{plan.bandwidth_mbps}<span> Mbps</span></p><p className="pc-offer-price">{money(plan.monthly_price_usd)}<span> / mois</span></p><a href="#devis" onClick={()=>onChoose(plan)} aria-label={`Choisir ${plan.name}`}>Choisir ce bouquet<ArrowRight size={16} aria-hidden="true"/></a></article>})}</div></div>}
    <p className="pc-note">Estimation indicative : 2, 5 ou 10 Mbps par appareil selon l’usage choisi. Le débit réel peut varier. Notre équipe confirme l’offre et la faisabilité à votre adresse. Kit et installation sur devis.</p>
  </section>;

}

export function CoverageRequests({messages}) {
  const requests=messages.filter(item=>item.subject?.startsWith('Demande de couverture :'));
  return <section className="panel"><h2>Demandes de couverture</h2><p>Coordonnées et quartiers transmis depuis la recherche sur l’accueil.</p>{!requests.length && <p>Aucune demande reçue.</p>}<div className="publication-grid">{requests.map(item=><article className="publication-card" key={item.id}><h3>{item.subject}</h3><strong>{item.full_name}</strong><p>{item.phone}</p><p className="publication-body">{item.message}</p><small>{new Date(item.created_at).toLocaleString('fr-FR')}</small></article>)}</div></section>;
}
