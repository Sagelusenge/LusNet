import React,{useEffect,useState} from 'react';
import {api} from './api';
const labels={whatsapp:'WhatsApp',phone:'Téléphone',email:'E-mail',quote:'Demande de devis',offers:'Bouquets',coverage:'Couverture',partner:'Sites partenaires',article:'Lecture d’article',login:'Connexion',register:'Inscription',home:'Accueil'};
export default function SiteStatistics(){
  const [days,setDays]=useState(30),[refresh,setRefresh]=useState(0),[data,setData]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  useEffect(()=>{let active=true;setLoading(true);setError('');api.siteStatistics(days).then(result=>{if(active)setData(result);}).catch(err=>{if(active)setError(err.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[days,refresh]);
  const daily=Array.from({length:days},(_,i)=>{const date=new Date();date.setUTCDate(date.getUTCDate()-(days-1-i));const day=date.toISOString().slice(0,10);return data?.daily.find(row=>row.day===day)||{day,views:0,clicks:0};});
  return <section className="panel site-statistics-panel"><div className="site-statistics-heading"><div><h2>Statistiques du site</h2><p>Suivez les vues et les actions réalisées sur les pages publiques.</p></div><div className="site-statistics-controls"><label className="field"><span>Période</span><select value={days} onChange={e=>setDays(Number(e.target.value))}>{[7,30,90].map(n=><option key={n} value={n}>{n} derniers jours</option>)}</select></label><button className="small-button" disabled={loading} onClick={()=>setRefresh(n=>n+1)}>Actualiser</button></div></div>
    <p>Les espaces admin et client ne sont pas suivis.</p>
    {loading?<p role="status">Chargement des statistiques…</p>:error?<p role="alert">{error}</p>:data&&<>
      <div className="client-essential-grid"><article className="metric"><span>Pages vues</span><strong>{data.totals.views}</strong></article><article className="metric"><span>Clics enregistrés</span><strong>{data.totals.clicks}</strong></article></div>
      {Number(data.totals.views)===0&&<p>Aucune vue enregistrée sur cette période. La collecte commence après le déploiement ; les visites anciennes ne sont pas récupérées.</p>}
      <div className="two-columns"><div><h3>Actions consultées</h3><ul>{data.actions.map(item=><li key={item.target}>{labels[item.target]||item.target} : <strong>{item.count}</strong></li>)}</ul>{!data.actions.length&&<p>Aucun clic enregistré.</p>}</div><div><h3>Pages consultées</h3><ul>{data.pages.map(item=><li key={item.page}>{labels[item.page]||item.page} : <strong>{item.count}</strong></li>)}</ul></div></div>
      <div className="comparison-table"><table><caption>Évolution quotidienne (UTC)</caption><thead><tr><th>Date</th><th>Pages vues</th><th>Clics</th></tr></thead><tbody>{daily.map(row=><tr key={row.day}><th scope="row">{row.day}</th><td>{row.views}</td><td>{row.clicks}</td></tr>)}</tbody></table></div>
    </>}
    <p className="muted">Une page vue n’est pas un visiteur unique : un rechargement compte à nouveau. Aucun cookie analytique, IP, nom, texte saisi ou URL personnelle n’est conservé dans ces statistiques. Les préférences Do Not Track et Global Privacy Control sont respectées. Les bloqueurs et robots peuvent rendre les chiffres incomplets ou approximatifs.</p>
  </section>;
}
