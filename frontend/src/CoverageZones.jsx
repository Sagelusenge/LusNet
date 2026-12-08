import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Pencil, Trash2 } from 'lucide-react';
import { api } from './api';
import { CoverageSearch } from './HomeTools';

const labels = { covered: 'Couverte', coming_soon: 'Bientôt disponible' };
const emptyForm = { name: '', status: 'covered' };

export default function CoverageZones({ admin = false, canEdit = false }) {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const requestVersion = useRef(0);
  const mutationPending = useRef(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (document.hidden || mutationPending.current) return;
      const version = ++requestVersion.current;
      try {
        const result = await api.coverageZones();
        if (active && version === requestVersion.current) { setZones(result); setLoadError(''); }
      } catch (err) {
        if (active && version === requestVersion.current) setLoadError(admin ? err.message : 'Les zones de couverture sont momentanément indisponibles. Contactez-nous pour vérifier votre adresse.');
      } finally {
        if (active && version === requestVersion.current) setLoading(false);
      }
    };
    refresh();
    window.addEventListener('focus', refresh);
    const timer = window.setInterval(refresh, 60000);
    return () => { active = false; window.removeEventListener('focus', refresh); window.clearInterval(timer); };
  }, [admin]);

  async function save(event) {
    event.preventDefault();
    if (mutationPending.current) return;
    mutationPending.current = true;
    ++requestVersion.current;
    setBusy(true); setError(''); setNotice('');
    try {
      const payload = { ...form, name: form.name.trim() };
      if (editingId === null) await api.createCoverageZone(payload);
      else await api.updateCoverageZone(editingId, payload);
      setForm(emptyForm); setEditingId(null);
      setNotice('Zone enregistrée et publiée sur l’accueil.');
      try {
        setZones(await api.coverageZones());
        setLoadError('');
      } catch {
        setLoadError('La zone est enregistrée, mais la liste n’a pas pu être actualisée.');
      }
    } catch (err) { setError(err.message); }
    finally { mutationPending.current = false; setBusy(false); setLoading(false); }
  }

  async function remove(zone) {
    if (!window.confirm(`Supprimer la zone « ${zone.name} » de l’accueil ?`)) return;
    if (mutationPending.current) return;
    mutationPending.current = true;
    ++requestVersion.current;
    setBusy(true); setError(''); setNotice('');
    try {
      await api.deleteCoverageZone(zone.id);
      setZones(current => current.filter(item => item.id !== zone.id));
      if (editingId === zone.id) { setEditingId(null); setForm(emptyForm); }
      setNotice('Zone supprimée de l’accueil.');
    } catch (err) { setError(err.message); }
    finally { mutationPending.current = false; setBusy(false); setLoading(false); }
  }

  return <section className={admin ? 'panel coverage-zones' : 'public-section coverage-zones'} aria-labelledby={admin ? 'admin-coverage-title' : 'coverage-title'}>
    <div className="section-heading"><MapPin size={22} /><h2 id={admin ? 'admin-coverage-title' : 'coverage-title'}>{admin ? 'Zones de couverture' : 'Nos zones de couverture'}</h2></div>
    <p>{admin ? 'Ajoutez un nom de quartier et son statut. Les changements sont publiés sur l’accueil après enregistrement.' : 'Découvrez les quartiers couverts et les zones où notre réseau arrive bientôt.'}</p>
    {!admin && <CoverageSearch zones={zones} loading={loading} error={loadError} />}
    {admin && canEdit && <form className="form-grid" onSubmit={save}>
      <label className="field"><span>Nom de la zone</span><input required maxLength={120} value={form.name} placeholder="Nom du quartier" disabled={busy} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
      <label className="field"><span>Statut</span><select value={form.status} disabled={busy} onChange={event => setForm({ ...form, status: event.target.value })}>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <div className="coverage-zone-actions"><button className="primary-button" disabled={busy || !form.name.trim()}>{busy ? 'Enregistrement…' : editingId === null ? 'Ajouter la zone' : 'Enregistrer les modifications'}</button>{editingId !== null && <button type="button" className="small-button" disabled={busy} onClick={() => { setEditingId(null); setForm(emptyForm); }}>Annuler</button>}</div>
    </form>}
    {error && <p role="alert">{error}</p>}
    {loadError && <p role="alert">{loadError}</p>}
    {notice && <p role="status">{notice}</p>}
    {loading ? <p role="status">Chargement des zones…</p> : !loadError && zones.length === 0 ? <p>{admin ? (canEdit ? 'Aucune zone enregistrée. Ajoutez votre première zone ci-dessus.' : 'Aucune zone enregistrée.') : 'La liste des zones sera disponible prochainement. Contactez-nous pour vérifier votre adresse.'}</p> : null}
    <ul className="coverage-zone-list">{zones.map(zone => <li key={zone.id}>
      <strong>{zone.name}</strong><span className={`coverage-zone-status coverage-zone-status--${zone.status}`}>{labels[zone.status]}</span>
      {admin && canEdit && <div className="coverage-zone-actions"><button type="button" className="small-button" disabled={busy} aria-label={`Modifier ${zone.name}`} onClick={() => { setEditingId(zone.id); setForm({ name: zone.name, status: zone.status }); setNotice(''); }}><Pencil size={16} />Modifier</button><button type="button" className="small-button" disabled={busy} aria-label={`Supprimer ${zone.name}`} onClick={() => remove(zone)}><Trash2 size={16} />Supprimer</button></div>}
    </li>)}</ul>
    {!admin && <p className="muted">Dans les zones couvertes, l’installation reste soumise à la vérification du signal à votre adresse.</p>}
  </section>;
}
