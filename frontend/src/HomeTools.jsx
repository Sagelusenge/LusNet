import React, { useState } from 'react';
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
  return <section className="public-section" id="comparateur"><h2>Quel bouquet pour vos usages ?</h2><p>Comparez nos offres selon les appareils utilisés en même temps.</p>
    <div className="form-grid">
      <label className="field"><span>Appareils actifs simultanément</span><select value={devices} onChange={e=>setDevices(e.target.value)}>{[1,2,3,4,5,6,8,10,15,20].map(n=><option key={n} value={n}>{n} appareil{n>1?'s':''}</option>)}</select></label>
      <label className="field"><span>Usage principal</span><select value={usage} onChange={e=>setUsage(e.target.value)}><option value="basic">Navigation, messages et réseaux sociaux</option><option value="video">Vidéos et appels en ligne</option><option value="intensive">Usages intensifs et téléchargements</option></select></label>
    </div>
    {loading ? <p role="status">Chargement des offres…</p> : error ? <p role="status">Le comparateur sera disponible lorsque les offres auront pu être actualisées.</p> : !result.plans.length ? <p>Aucune offre disponible pour le moment.</p> : <>
      <div className="comparison-result" aria-live="polite"><p>Estimation indicative : <strong>{result.target} Mbps</strong>.</p>{result.recommendation ? <><h3>{result.recommendation.name}</h3><p>L’offre au prix le plus bas parmi celles atteignant cette estimation : {money(result.recommendation.monthly_price_usd)} / mois.</p><a className="primary-link" href="#devis" onClick={()=>onChoose(result.recommendation)}>Demander ce bouquet</a></> : <><p>Aucun bouquet affiché n’atteint cette estimation. Notre équipe peut étudier une offre adaptée.</p><a href="#devis">Demander un devis personnalisé</a></>}</div>
      <div className="comparison-table"><table><caption>Comparaison des bouquets disponibles</caption><thead><tr><th scope="col">Bouquet</th><th scope="col">Débit</th><th scope="col">Prix mensuel</th><th scope="col">Choix</th></tr></thead><tbody>{result.plans.map(plan=><tr key={plan.id}><th scope="row">{plan.name}</th><td>{plan.bandwidth_mbps} Mbps</td><td>{money(plan.monthly_price_usd)}</td><td><a href="#devis" onClick={()=>onChoose(plan)}>Choisir {plan.name}</a></td></tr>)}</tbody></table></div>
    </>}
    <p className="muted">Repères de comparaison : 2, 5 ou 10 Mbps par appareil selon l’usage choisi. Cette estimation ne garantit pas le débit réel. L’équipe confirme l’offre selon vos besoins et la faisabilité à votre adresse. Kit et installation sur devis.</p>
  </section>;
}

export function CoverageRequests({messages}) {
  const requests=messages.filter(item=>item.subject?.startsWith('Demande de couverture :'));
  return <section className="panel"><h2>Demandes de couverture</h2><p>Coordonnées et quartiers transmis depuis la recherche sur l’accueil.</p>{!requests.length && <p>Aucune demande reçue.</p>}<div className="publication-grid">{requests.map(item=><article className="publication-card" key={item.id}><h3>{item.subject}</h3><strong>{item.full_name}</strong><p>{item.phone}</p><p className="publication-body">{item.message}</p><small>{new Date(item.created_at).toLocaleString('fr-FR')}</small></article>)}</div></section>;
}
