import { useState } from 'react';
import { Database, Download } from 'lucide-react';
import { api } from './api';

const exportedCollections = [
  ['clients', 'Clients'], ['contracts', 'Contrats'], ['balances', 'Soldes'],
  ['equipmentStatus', 'Materiel par client'], ['invoices', 'Factures'],
  ['unpaidInvoices', 'Factures impayees'], ['payments', 'Paiements'],
  ['kits', 'Kits materiels'], ['equipmentAssignments', 'Attributions materiel'],
  ['tickets', 'Support'], ['quotes', 'Devis'], ['plans', 'Bouquets'],
  ['users', 'Utilisateurs'], ['accountRequests', 'Demandes de comptes'],
  ['notificationLogs', 'Envois WhatsApp'], ['appMessages', 'Messages clients'],
  ['adminAppMessages', 'Messages administration'], ['publicFeedback', 'Avis publics'],
  ['contactMessages', 'Messages contact'], ['allFeedback', 'Appreciations'],
  ['budgetCategories', 'Categories budget'], ['budgetEntries', 'Budget'],
  ['ghislainCashbookEntries', 'Livre de caisse'], ['ghislainBudgetEntries', 'Fiche budgetaire']
];

const xmlEscape = value => String(value ?? '')
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

function safeCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function rowsFor(items) {
  const rows = Array.isArray(items) ? items : [items];
  const columns = [...new Set(rows.flatMap(row => row && typeof row === 'object' ? Object.keys(row) : ['Valeur']))]
    .filter(key => !/(password|token|secret|signature.*data|image.*data|photo.*data|logo.*data|blob)/i.test(key));
  return { columns, rows: rows.map(row => columns.map(key => safeCell(row && typeof row === 'object' ? row[key] : row))) };
}

function worksheet(name, items) {
  const { columns, rows } = rowsFor(items);
  const cell = (value, style = 'Text') => `<Cell ss:StyleID="${style}"><Data ss:Type="String">${xmlEscape(value)}</Data></Cell>`;
  const header = `<Row>${columns.map(column => cell(column, 'Header')).join('')}</Row>`;
  const body = rows.map(row => `<Row>${row.map(value => cell(value)).join('')}</Row>`).join('');
  return `<Worksheet ss:Name="${xmlEscape(name.slice(0, 31))}"><Table>${header}${body}</Table><WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel"><FreezePanes/><FrozenNoSplit/><SplitHorizontal>1</SplitHorizontal><TopRowBottomPane>1</TopRowBottomPane></WorksheetOptions></Worksheet>`;
}

function buildWorkbook(sheets) {
  const styles = `<Styles><Style ss:ID="Header"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#0A58CA" ss:Pattern="Solid"/><Alignment ss:Vertical="Center" ss:WrapText="1"/></Style><Style ss:ID="Text"><Alignment ss:Vertical="Top" ss:WrapText="1"/></Style></Styles>`;
  return `<?xml version="1.0" encoding="UTF-8"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${styles}${sheets.map(([name, rows]) => worksheet(name, rows)).join('')}</Workbook>`;
}

function downloadExcel(sheets) {
  const blob = new Blob([buildWorkbook(sheets)], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sauvegarde-lwasivanet-${new Date().toISOString().slice(0, 10)}.xls`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export default function Backup({ data }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [lastExport, setLastExport] = useState(null);

  async function exportBackup() {
    setBusy(true);
    setError('');
    try {
      const [correspondences, publications, partners, coverageZones, siteStatistics] = await Promise.all([
        api.correspondences(), api.adminPublications(), api.partners(), api.coverageZones(), api.siteStatistics(365)
      ]);
      const sheets = [
        ['Resume', [data.summary, data.budgetSummary?.summary, data.ghislainSummary?.cashbook, data.ghislainSummary?.budget].filter(Boolean)],
        ...exportedCollections.map(([key, name]) => [name, data[key] || []]),
        ['Correspondances', correspondences], ['Actualites', publications], ['Partenaires', partners],
        ['Zones couverture', coverageZones], ['Statistiques site', siteStatistics]
      ];
      downloadExcel(sheets);
      setLastExport(new Date());
    } catch (exportError) {
      setError(exportError.message || 'La sauvegarde Excel n’a pas pu être créée.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel backup-panel">
    <div className="section-heading"><div><span className="section-eyebrow">DONNÉES ADMINISTRATIVES</span><h2>Sauvegarde Excel</h2><p>Exportez les données administratives dans un classeur Excel organisé en feuilles par module.</p></div><Database size={28}/></div>
    <div className="backup-actions"><button className="primary-button" type="button" onClick={exportBackup} disabled={busy}><Download size={18}/>{busy ? 'Préparation de la sauvegarde…' : 'Télécharger la sauvegarde Excel'}</button>{lastExport && <span>Fichier préparé le {lastExport.toLocaleString('fr-FR')}</span>}</div>
    <p className="muted backup-note">Le classeur inclut clients, contrats, factures, paiements, matériel, budgets et autres modules administratifs. Les mots de passe et les fichiers image ou signature ne sont pas exportés.</p>
    {error && <p className="backup-error" role="alert">{error}</p>}
  </section>;
}
