import { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Mail, Printer, Trash2 } from 'lucide-react';
import { api } from './api';

const templates = [
  { title: 'Bienvenue chez LWASIVA_NET', body: 'Nous vous remercions d’avoir choisi LWASIVA_NET pour votre connexion Internet. Notre équipe reste disponible pour vous accompagner et répondre à vos questions.\n\nNous vous prions de recevoir, Madame, Monsieur, nos salutations distinguées.' },
  { title: 'Rappel d’échéance', body: 'Nous vous rappelons que votre prochaine échéance d’abonnement approche. Nous vous invitons à effectuer votre paiement à la date prévue afin de maintenir votre service sans interruption.\n\nPour toute question, notre équipe reste à votre disposition.' },
  { title: 'Information importante', body: 'Par la présente, nous souhaitons vous communiquer une information importante concernant votre abonnement et les services de LWASIVA_NET.\n\n[Modifiez ce paragraphe avec le message à transmettre.]\n\nNous vous remercions de votre confiance et restons à votre disposition.' },
  { title: 'Réponse à votre demande', body: 'Nous accusons réception de votre demande et vous remercions de nous avoir contactés.\n\n[Ajoutez ici la réponse ou les suites données à votre demande.]\n\nNous vous prions de recevoir, Madame, Monsieur, nos salutations distinguées.' }
];
const today = () => new Date().toLocaleDateString('fr-FR', { timeZone: 'Africa/Lubumbashi', day: 'numeric', month: 'long', year: 'numeric' });
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export default function Correspondences({ data, submit }) {
  const [rows, setRows] = useState([]);
  const [clientId, setClientId] = useState('');
  const [recipient, setRecipient] = useState('');
  const [title, setTitle] = useState(templates[0].title);
  const [body, setBody] = useState(templates[0].body);
  const [error, setError] = useState('');
  const selectRef = useRef(null);
  const selectedClient = useMemo(() => data.clients.find(client => String(client.id) === String(clientId)), [data.clients, clientId]);

  async function refresh() { try { setRows(await api.correspondences()); } catch (err) { setError(err.message); } }
  useEffect(() => { refresh(); }, []);
  function changeClient(value) {
    setClientId(value);
    const client = data.clients.find(item => String(item.id) === String(value));
    setRecipient(client?.full_name || '');
  }
  function chooseTemplate(value) {
    const template = templates[Number(value)];
    if (template) { setTitle(template.title); setBody(template.body.replace('Madame, Monsieur', selectedClient?.client_type === 'entreprise' ? 'Madame, Monsieur' : 'Madame, Monsieur')); }
  }
  function printLetter(letter = { recipient_name: recipient, title, body }) {
    const date = letter.created_at ? new Date(letter.created_at).toLocaleDateString('fr-FR', { timeZone: 'Africa/Lubumbashi', day: 'numeric', month: 'long', year: 'numeric' }) : today();
    const content = `<html><head><meta charset="utf-8"><title>${esc(letter.title)}</title><style>body{font:15px/1.7 Georgia,serif;color:#17233a;margin:0;background:#f4f6f9}.sheet{position:relative;width:min(820px,calc(100% - 36px));min-height:1050px;margin:28px auto;padding:56px 64px;background:#fff;box-shadow:0 8px 36px #14213d22;box-sizing:border-box}.head{display:flex;align-items:center;gap:16px;border-bottom:2px solid #0758c9;padding-bottom:20px}.head img{width:88px;height:66px;object-fit:contain}.company{font:700 20px Arial,sans-serif;color:#102341}.company small{display:block;font-size:11px;color:#65748b;font-weight:400;margin-top:5px}.date{text-align:right;margin:28px 0}.to{margin:36px 0}.subject{font:bold 17px Arial,sans-serif;text-align:center;margin:36px 0}.body{white-space:pre-wrap;min-height:390px}.sign{margin:45px 0 0 auto;width:250px;text-align:center;position:relative;min-height:170px}.sign img{width:205px;height:95px;object-fit:contain;position:relative;z-index:2}.sign .stamp{position:absolute;width:88px;height:88px;left:4px;top:55px;border:2px solid #172d76;border-radius:50%;color:#172d76;display:grid;place-content:center;line-height:1.1;font:bold 9px Arial;transform:rotate(-13deg);opacity:.72}.name{border-top:1px solid #222;padding-top:7px;font:13px Arial,sans-serif}@media print{body{background:white}.sheet{margin:0;width:auto;min-height:100vh;box-shadow:none;padding:30px 42px}}</style></head><body><main class="sheet"><header class="head"><img src="${location.origin}/lwasivanet-logo.jpeg"><div class="company">LWASIVA_NET<small>Fournisseur d’accès Internet · Goma, Nord-Kivu, RDC<br>+243 980 208 012 · sagelusenge@lwasivanet.com</small></div></header><p class="date">Goma, le ${date}</p><div class="to"><b>À l’attention de :</b><br>${esc(letter.recipient_name)}</div><div class="subject">Objet : ${esc(letter.title)}</div><div class="body">${esc(letter.body)}</div><div class="sign"><div class="stamp">LWASIVA<br>NET<br>GOMA · RDC</div><img src="${location.origin}/signature-operator.png"><div class="name"><b>KITSA LUSENGE LWASIVA Sage</b><br>Représentant de LWASIVA_NET</div></div></main><script>window.onload=()=>{window.focus();window.print()}</script></body></html>`;
    const win = window.open('', '_blank');
    if (!win) return window.alert('Autorisez les fenêtres contextuelles pour imprimer cette lettre.');
    win.opener = null; win.document.write(content); win.document.close();
  }
  async function save(event) {
    event.preventDefault();
    await submit(async () => {
      await api.createCorrespondence({ clientId: clientId || null, recipientName: recipient, title, body });
      await refresh();
    }, 'Lettre enregistrée dans les correspondances.');
  }
  return <section className="panel correspondence-panel">
    <div className="section-heading"><div><span className="section-eyebrow">COURRIER CLIENT</span><h2>Correspondance</h2><p>Préparez une lettre personnalisée, modifiez le modèle puis imprimez-la avec la date, le cachet et la signature.</p></div><Mail size={28}/></div>
    <form className="form-grid correspondence-form" onSubmit={save}>
      <label className="field"><span>Client</span><select ref={selectRef} value={clientId} onChange={event => changeClient(event.target.value)}><option value="">Autre destinataire</option>{data.clients.map(client => <option value={client.id} key={client.id}>{client.full_name} · {client.client_code}</option>)}</select></label>
      <label className="field"><span>Nom dans la correspondance</span><input required maxLength={180} value={recipient} onChange={event => setRecipient(event.target.value)} placeholder="Nom du destinataire"/></label>
      <label className="field"><span>Modèle de lettre</span><select defaultValue="0" onChange={event => chooseTemplate(event.target.value)}>{templates.map((template,index)=><option value={index} key={template.title}>{template.title}</option>)}</select></label>
      <label className="field"><span>Objet</span><input required maxLength={180} value={title} onChange={event => setTitle(event.target.value)}/></label>
      <label className="field correspondence-body"><span>Contenu de la lettre</span><textarea required maxLength={12000} rows={10} value={body} onChange={event => setBody(event.target.value)}/></label>
      <div className="correspondence-actions"><button className="primary-button" type="submit"><FileText size={17}/>Enregistrer</button><button className="small-button" type="button" onClick={()=>printLetter()}><Printer size={17}/>Imprimer la lettre</button><span>Date d’émission : {today()}</span></div>
    </form>
    {error && <p role="alert">{error}</p>}
    <h3 className="correspondence-history-title">Lettres enregistrées</h3>
    {!rows.length ? <p className="muted">Aucune correspondance enregistrée.</p> : <div className="correspondence-list">{rows.map(row=><article className="correspondence-row" key={row.id}><div><strong>{row.title}</strong><span>À {row.recipient_name}{row.client_code ? ` · ${row.client_code}` : ''}</span><small>{new Date(row.created_at).toLocaleDateString('fr-FR')}</small></div><div className="coverage-zone-actions"><button className="small-button" onClick={()=>printLetter(row)}><Printer size={16}/>Imprimer</button><button className="icon-button danger" title="Supprimer" onClick={()=>submit(async()=>{await api.deleteCorrespondence(row.id);await refresh();},'Correspondance supprimée.')}><Trash2 size={16}/></button></div></article>)}</div>}
  </section>;
}
