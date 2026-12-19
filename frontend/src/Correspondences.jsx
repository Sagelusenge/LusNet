import { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Mail, Printer, Trash2 } from 'lucide-react';
import { api } from './api';

const templates = [
  { title: 'Bienvenue chez LWASIVA_NET', body: 'Nous vous remercions d’avoir choisi LWASIVA_NET pour votre connexion Internet. Notre équipe reste disponible pour vous accompagner et répondre à vos questions.\n\nNous vous prions de recevoir, Madame, Monsieur, nos salutations distinguées.' },
  { title: 'Rappel d’échéance', body: 'Nous vous rappelons que votre prochaine échéance d’abonnement approche. Nous vous invitons à effectuer votre paiement à la date prévue afin de maintenir votre service sans interruption.\n\nPour toute question, notre équipe reste à votre disposition.' },
  { title: 'Information importante', body: 'Par la présente, nous souhaitons attirer votre attention sur une information importante concernant votre abonnement et les services de LWASIVA_NET.\n\nNous vous invitons à prendre connaissance de cette communication. Pour toute précision concernant votre situation, notre service client reste à votre disposition au +243 980 208 012.\n\nNous vous remercions de votre confiance.' },
  { title: 'Réponse à votre demande', body: 'Nous accusons réception de votre demande et vous remercions de nous avoir contactés.\n\nAprès examen de votre requête, nous vous confirmons que notre équipe en assure le suivi. Pour toute information complémentaire, vous pouvez joindre notre service client au +243 980 208 012.\n\nNous vous prions de recevoir, Madame, Monsieur, nos salutations distinguées.' }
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
    if (template) { setTitle(template.title); setBody(template.body); }
  }
  function printLetter(letter = { recipient_name: recipient, title, body }) {
    const date = letter.created_at ? new Date(letter.created_at).toLocaleDateString('fr-FR', { timeZone: 'Africa/Lubumbashi', day: 'numeric', month: 'long', year: 'numeric' }) : today();
    const content = `<html><head><meta charset="utf-8"><title>${esc(letter.title)}</title><style>
      *{box-sizing:border-box}body{margin:0;background:#eef2f7;color:#233047;font:11.5pt/1.65 Arial,Helvetica,sans-serif}
      .sheet{position:relative;display:flex;flex-direction:column;width:210mm;min-height:297mm;margin:24px auto;padding:19mm 21mm;background:#fff;box-shadow:0 8px 34px #10213b20}
      .head{display:grid;grid-template-columns:190px 1fr;align-items:center;gap:22px;padding:0 0 17px;border-bottom:3px solid #0758c9;position:relative}
      .head:after{content:"";position:absolute;left:0;right:0;bottom:-6px;height:1px;background:#b8c9e0}
      .logo{width:190px;height:126px;object-fit:contain;display:block}
      .identity{border-left:1px solid #d8e0eb;padding:8px 0 8px 22px}.identity .eyebrow{color:#0758c9;font:bold 8pt/1.3 Arial,sans-serif;letter-spacing:1.5px;text-transform:uppercase}
      .company{margin:7px 0 5px;color:#12284a;font:bold 20pt/1.15 Arial,sans-serif;letter-spacing:.3px}.identity p{margin:2px 0;color:#54637a;font-size:9.5pt;line-height:1.45}
      .date{text-align:right;margin:28px 0 18px;color:#4c5b71;font-size:10.5pt}
      .recipient{align-self:flex-end;min-width:250px;max-width:75%;padding:12px 16px;border-left:3px solid #0758c9;background:#f5f8fc;margin:0 0 26px}
      .recipient-label{display:block;margin-bottom:4px;color:#64738a;font:bold 8pt Arial,sans-serif;text-transform:uppercase;letter-spacing:.8px}.recipient strong{color:#1d2b43;font-size:12pt}
      .subject{margin:0 0 23px;padding:0 0 12px;border-bottom:1px solid #dce4ef;color:#1b2b46;font-size:12pt}.subject b{color:#0758c9;text-transform:uppercase;font-size:9pt;letter-spacing:.6px;margin-right:7px}
      .salutation{margin:0 0 12px;font-weight:600}.body{white-space:pre-line;text-align:justify;line-height:1.8;overflow-wrap:anywhere}.body p{margin:0 0 13px}
      .sign{display:flex;align-items:flex-end;justify-content:flex-end;gap:12px;width:270px;min-height:132px;margin:35px 0 0 auto;text-align:center;break-inside:avoid}
      .sign .stamp{flex:0 0 62px;width:62px;height:62px;margin:0 0 34px;border:1.6px solid #263f7c;border-radius:50%;color:#263f7c;display:grid;place-content:center;line-height:1.12;font:bold 7pt/1.1 Arial,sans-serif;transform:rotate(-10deg);opacity:.78;position:relative}
      .stamp:before{content:"";position:absolute;inset:5px;border:1px solid #263f7c;border-radius:50%}
      .signatory{width:190px}.sign img{display:block;width:142px;height:72px;margin:0 auto -2px;object-fit:contain}
      .name{border-top:1px solid #66738a;padding-top:6px;color:#29374e;font:9pt/1.4 Arial,sans-serif}.name b{font-weight:700}
      .footer{margin-top:auto;padding-top:12px;border-top:1px solid #dce4ef;color:#7b8798;font:8pt/1.4 Arial,sans-serif;display:flex;justify-content:space-between;gap:12px}
      @page{size:A4;margin:0}@media print{body{background:#fff}.sheet{width:210mm;min-height:297mm;margin:0;box-shadow:none;padding:19mm 21mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
      @media screen and (max-width:760px){.sheet{width:100%;min-height:100vh;margin:0;padding:24px}.head{grid-template-columns:140px 1fr;gap:10px}.logo{width:140px;height:100px}.identity{padding-left:12px}.company{font-size:17pt}.recipient{max-width:100%;min-width:0}}
    </style></head><body><main class="sheet">
      <header class="head"><img class="logo" src="${location.origin}/lwasivanet-logo.jpeg" alt="Logo LWASIVA_NET"><div class="identity"><span class="eyebrow">Courrier officiel</span><h1 class="company">LWASIVA_NET</h1><p>Fournisseur d’accès Internet · Goma, Nord-Kivu, RDC</p><p>+243 980 208 012 · sagelusenge@lwasivanet.com</p></div></header>
      <p class="date">Goma, le ${date}</p><div class="recipient"><span class="recipient-label">À l’attention de</span><strong>${esc(letter.recipient_name)}</strong></div>
      <h2 class="subject"><b>Objet</b> ${esc(letter.title)}</h2><p class="salutation">Madame, Monsieur,</p><div class="body">${esc(letter.body)}</div>
      <section class="sign"><div class="stamp">LWASIVA<br>NET<br>GOMA · RDC</div><div class="signatory"><img src="${location.origin}/signature-operator.png" alt="Signature du représentant"><div class="name"><b>KITSA LUSENGE LWASIVA Sage</b><br>Représentant de LWASIVA_NET</div></div></section>
      <footer class="footer"><span>LWASIVA_NET · Goma, Nord-Kivu</span><span>Courrier destiné à ${esc(letter.recipient_name)}</span></footer>
    </main><script>window.onload=()=>{window.focus();window.print()}</script></body></html>`;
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
