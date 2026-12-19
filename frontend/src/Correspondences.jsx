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
const dateLabel = value => value ? new Date(value).toLocaleDateString('fr-FR', { timeZone:'Africa/Lubumbashi', day:'numeric', month:'long', year:'numeric' }) : '';
const amountLabel = value => `${Number(value || 0).toFixed(2)} USD`;

function personalizedBody(templateIndex, client, data) {
  const fallback = templates[templateIndex]?.body || templates[0].body;
  if (!client) return fallback;
  const contracts = data.contracts.filter(item => String(item.client_id) === String(client.id));
  const contract = contracts.find(item => ['actif','essai'].includes(item.status)) || contracts[0];
  const contractIds = new Set(contracts.map(item => String(item.contract_id || item.id)));
  const clientPayments = data.payments.filter(item => String(item.client_id) === String(client.id));
  const paymentsTotal = clientPayments.reduce((sum, item) => sum + Number(item.amount_usd || 0), 0);
  const lastPayment = [...clientPayments].sort((a,b) => String(b.paid_at || '').localeCompare(String(a.paid_at || '')))[0];
  const equipmentRows = data.equipmentStatus.filter(item => contracts.some(current => String(current.contract_id || current.id) === String(item.contract_id)));
  const equipment = equipmentRows.reduce((sum,item) => ({
    total:sum.total + Number(item.equipment_total_usd || 0),
    paid:sum.paid + Number(item.equipment_paid_usd || 0),
    remaining:sum.remaining + Number(item.equipment_remaining_usd || 0)
  }), {total:0,paid:0,remaining:0});
  const nextInvoice = data.invoices
    .filter(item => contractIds.has(String(item.contract_id)) && (item.invoice_type || 'facture') === 'facture' && !['brouillon','annulee'].includes(item.status))
    .map(item => ({ ...item, remaining: Number(item.remaining_amount_usd ?? Math.max(0, Number(item.total_amount_usd || 0) - Number(item.paid_amount_usd || 0))) }))
    .filter(item => item.remaining > 0)
    .sort((a,b) => String(a.due_date || '9999').localeCompare(String(b.due_date || '9999')))[0];
  const context = [];
  if (contract) {
    const location = contract.installation_address || client.address;
    context.push(`Votre dossier client ${client.client_code ? `(${client.client_code}) ` : ''}est associé au contrat ${contract.contract_number}${contract.plan_name ? ` pour le bouquet ${contract.plan_name}` : ''}${contract.activated_at ? `, mis en service le ${dateLabel(contract.activated_at)}` : ''}${location ? ` à l’adresse ${location}` : ''}.`);
    if (Number(contract.billing_due_day) > 0) context.push(`La date habituelle de paiement de votre abonnement est fixée au ${contract.billing_due_day} de chaque mois.`);
  } else if (client.client_code) {
    context.push(`Votre dossier est enregistré sous la référence client ${client.client_code}.`);
  }
  if (paymentsTotal > 0) {
    context.push(`L’historique de compte fait état de ${amountLabel(paymentsTotal)} d’encaissements enregistrés${lastPayment?.paid_at ? `, le dernier paiement ayant été reçu le ${dateLabel(lastPayment.paid_at)}` : ''}. Ce montant regroupe les paiements consignés dans le dossier client.`);
  }
  if (equipmentRows.length) {
    context.push(`Pour le matériel associé à vos contrats, le montant enregistré est de ${amountLabel(equipment.total)}, dont ${amountLabel(equipment.paid)} déjà réglés. Le solde matériel indiqué dans le dossier est de ${amountLabel(equipment.remaining)}.`);
  }
  if (nextInvoice) {
    context.push(`À la date de préparation de ce courrier, nos dossiers indiquent un solde de ${amountLabel(nextInvoice.remaining)} sur la facture ${nextInvoice.invoice_number || ''}${nextInvoice.due_date ? `, dont l’échéance est le ${dateLabel(nextInvoice.due_date)}` : ''}.`);
  } else if (contract && data.invoices.some(item => contractIds.has(String(item.contract_id)))) {
    context.push('D’après les factures enregistrées pour ce contrat, aucun solde de facture n’est actuellement indiqué comme restant à payer.');
  }
  const opening = templateIndex === 0
    ? `Nous vous remercions d’avoir choisi LWASIVA_NET pour votre connexion Internet et vous souhaitons la bienvenue parmi nos abonnés.`
    : templateIndex === 1
      ? `Nous vous écrivons au sujet du suivi de votre abonnement LWASIVA_NET. Nous vous invitons à prendre connaissance des informations ci-dessous et à régulariser toute échéance encore ouverte.`
      : templateIndex === 2
        ? `Nous souhaitons vous communiquer une information concernant votre dossier et votre service Internet LWASIVA_NET.`
        : `Nous accusons réception de votre demande et vous remercions d’avoir contacté LWASIVA_NET.`;
  const closing = templateIndex === 3
    ? 'Notre équipe reste disponible pour vous apporter les précisions utiles et assurer le suivi de votre demande.'
    : 'Notre équipe reste à votre disposition au +243 980 208 012 pour toute question ou précision concernant votre dossier.';
  return `Madame, Monsieur ${client.full_name},\n\n${opening}${context.length ? `\n\n${context.join('\n\n')}` : ''}\n\n${closing}\n\nNous vous remercions de votre confiance et vous prions d’agréer, Madame, Monsieur, nos salutations distinguées.`;
}

export default function Correspondences({ data, submit }) {
  const [rows, setRows] = useState([]);
  const firstClient = data.clients[0] || null;
  const [clientId, setClientId] = useState(firstClient ? String(firstClient.id) : '');
  const [recipient, setRecipient] = useState(firstClient?.full_name || '');
  const [title, setTitle] = useState(templates[0].title);
  const [templateIndex, setTemplateIndex] = useState(0);
  const [body, setBody] = useState(() => personalizedBody(0, firstClient, data));
  const [error, setError] = useState('');
  const selectRef = useRef(null);
  const selectedClient = useMemo(() => data.clients.find(client => String(client.id) === String(clientId)), [data.clients, clientId]);

  useEffect(() => {
    if (clientId || !data.clients.length) return;
    const client = data.clients[0];
    setClientId(String(client.id));
    setRecipient(client.full_name || '');
    setBody(personalizedBody(templateIndex, client, data));
  }, [clientId, data.clients]);

  async function refresh() { try { setRows(await api.correspondences()); } catch (err) { setError(err.message); } }
  useEffect(() => { refresh(); }, []);
  function changeClient(value) {
    setClientId(value);
    const client = data.clients.find(item => String(item.id) === String(value));
    setRecipient(client?.full_name || '');
    setBody(personalizedBody(templateIndex, client, data));
  }
  function chooseTemplate(value) {
    const nextIndex = Number(value);
    const template = templates[nextIndex];
    if (template) { setTemplateIndex(nextIndex); setTitle(template.title); setBody(personalizedBody(nextIndex, selectedClient, data)); }
  }
  function printLetter(letter = { recipient_name: recipient, title, body }) {
    const date = letter.created_at ? new Date(letter.created_at).toLocaleDateString('fr-FR', { timeZone: 'Africa/Lubumbashi', day: 'numeric', month: 'long', year: 'numeric' }) : today();
    const client = data.clients.find(item => String(item.id) === String(letter.client_id || clientId));
    const recipientDetails = [client?.address, client?.phone, client?.email].filter(Boolean).map(value => `<span>${esc(value)}</span>`).join('');
    const content = `<html><head><meta charset="utf-8"><title>${esc(letter.title)}</title><style>
      *{box-sizing:border-box}body{margin:0;background:#eef2f7;color:#29333c;font:11pt/1.6 Arial,Helvetica,sans-serif}
      .sheet{position:relative;display:flex;flex-direction:column;width:210mm;min-height:297mm;margin:24px auto;padding:8mm 20mm 12mm;background:#fff;box-shadow:0 8px 34px #10213b20}
      .logo-header{height:82px;display:flex;align-items:flex-start;justify-content:flex-start;margin-bottom:10px}
      .logo{display:block;width:310px;height:82px;object-fit:cover;object-position:center 50%}
      .address-grid{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:start;margin:0 0 8px;color:#59636d;font-size:9pt;line-height:1.45}
      .sender{display:grid;gap:1px}.sender strong,.recipient strong{color:#2e3940;font-size:10pt}.sender-label,.recipient-label{margin-bottom:2px;color:#66717a;font-size:8pt;font-weight:700;text-transform:uppercase;letter-spacing:.55px}
      .recipient{display:grid;justify-items:end;text-align:right;gap:1px}.recipient span{max-width:100%}
      .date{text-align:right;margin:5px 0 14px;color:#606a73;font-size:9.5pt}
      .subject{margin:0 0 13px;color:#313b42;font-size:11pt;font-style:italic;font-weight:700}
      .body{white-space:pre-line;text-align:justify;line-height:1.62;overflow-wrap:anywhere}.body p{margin:0 0 10px}
      .sign{position:relative;align-self:flex-start;width:280px;min-height:145px;margin:18px 0 8px;text-align:left;break-inside:avoid}
      .sign .stamp{position:absolute;z-index:1;left:53px;top:37px;width:62px;height:62px;border:1.6px solid #263f7c;border-radius:50%;color:#263f7c;display:grid;place-content:center;text-align:center;line-height:1.12;font:bold 7pt/1.1 Arial,sans-serif;transform:rotate(-10deg);opacity:.34}
      .stamp:before{content:"";position:absolute;inset:5px;border:1px solid #263f7c;border-radius:50%}
      .signatory{position:relative;z-index:2;width:230px}.sign img{display:block;width:132px;height:68px;object-fit:contain;object-position:left center;margin:0 0 0 2px}
      .name{position:relative;z-index:2;display:inline-block;min-width:185px;border-top:1px solid #66738a;padding-top:5px;color:#29374e;font:9pt/1.4 Arial,sans-serif}.name b{font-weight:700}
      .footer{margin-top:auto;padding-top:7px;border-top:1px solid #dce4ef;color:#7b8798;font:8pt/1.4 Arial,sans-serif;display:flex;justify-content:space-between;gap:12px}
      @page{size:A4;margin:0}@media print{body{background:#fff}.sheet{width:210mm;min-height:297mm;margin:0;box-shadow:none;padding:8mm 20mm 12mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
      @media screen and (max-width:760px){.sheet{width:100%;min-height:100vh;margin:0;padding:20px}.logo-header{height:68px;margin-bottom:10px}.logo{width:min(310px,100%);height:68px}.address-grid{grid-template-columns:1fr;gap:10px}.recipient{justify-items:start;text-align:left}.date{text-align:left}.sign{max-width:100%}}
    </style></head><body><main class="sheet">
      <header class="logo-header"><img class="logo" src="${location.origin}/lwasivanet-logo.jpeg" alt="Logo LWASIVA_NET"></header>
      <div class="address-grid"><div class="sender"><strong>LWASIVA_NET</strong><span>Goma, Nord-Kivu, RDC</span><span>+243 980 208 012</span><span>sagelusenge@lwasivanet.com</span></div><div class="recipient"><strong>${esc(letter.recipient_name)}</strong>${recipientDetails}</div></div>
      <p class="date">Goma, le ${date}</p>
      <p class="subject">Objet : ${esc(letter.title)}</p><div class="body">${esc(letter.body)}</div>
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
