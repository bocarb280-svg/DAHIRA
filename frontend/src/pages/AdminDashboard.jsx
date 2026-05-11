import { useState, useEffect, useCallback } from 'react'
import api from '../api/axios'

export default function AdminDashboard() {
  const [onglet, setOnglet]           = useState('dashboard')
  const [stats, setStats]             = useState({})
  const [evenements, setEvenements]   = useState([])
  const [cotisations, setCotisations] = useState([])
  const [membres, setMembres]         = useState([])
  const [formEv, setFormEv]           = useState({ titre: '', description: '', date: '', lieu: '', montant_cotisation: '' })
  const [message, setMessage]         = useState('')

  const nom = localStorage.getItem('nom') || 'Admin'

  const chargerDonnees = useCallback(async () => {
    const [statsR, evR, cotR, membR] = await Promise.all([
      api.get('/admin/dashboard/'),
      api.get('/admin/evenements/'),
      api.get('/admin/cotisations/'),
      api.get('/admin/membres/'),
    ])
    setStats(statsR.data)
    setEvenements(evR.data)
    setCotisations(cotR.data)
    setMembres(membR.data)
  }, [])

  useEffect(() => {
    chargerDonnees()
    // Rafraîchissement automatique toutes les 30 secondes (temps réel)
    const interval = setInterval(() => {
      api.get('/admin/cotisations/').then(r => setCotisations(r.data))
      api.get('/admin/dashboard/').then(r => setStats(r.data))
    }, 30000)
    return () => clearInterval(interval)
  }, [chargerDonnees])

  const creerEvenement = async (e) => {
    e.preventDefault()
    try {
      await api.post('/admin/evenements/', formEv)
      setMessage('✅ Événement créé avec succès !')
      setFormEv({ titre: '', description: '', date: '', lieu: '', montant_cotisation: '' })
      chargerDonnees()
    } catch {
      setMessage('❌ Erreur lors de la création.')
    }
  }

  const supprimerEvenement = async (id) => {
    if (!window.confirm('Supprimer cet événement ?')) return
    await api.delete(`/admin/evenements/${id}/`)
    chargerDonnees()
  }

  const deconnexion = () => {
    localStorage.clear()
    window.location.href = '/login'
  }

  return (
    <div style={styles.page}>
      {/* Navigation */}
      <nav style={styles.nav}>
        <span style={styles.navTitre}>🕌 Dahira — Administration</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ color: '#C9A84C', fontSize: 14, fontWeight: 600 }}>⭐ {nom}</span>
          <button onClick={deconnexion} style={styles.btnDeconnexion}>Déconnexion</button>
        </div>
      </nav>

      <div style={styles.contenu}>
        {/* Onglets */}
        <div style={styles.onglets}>
          {[
            { id: 'dashboard', label: '📊 Tableau de bord' },
            { id: 'cotisations', label: '💰 Cotisations' },
            { id: 'evenements', label: '📅 Événements' },
            { id: 'membres', label: '👥 Membres' },
          ].map(o => (
            <button key={o.id} onClick={() => setOnglet(o.id)}
              style={{ ...styles.onglet, ...(onglet === o.id ? styles.ongletActif : {}) }}>
              {o.label}
            </button>
          ))}
        </div>

        {/* ─── Tableau de bord ───────────────────────────── */}
        {onglet === 'dashboard' && (
          <div>
            <h2 style={styles.titre}>Vue d'ensemble</h2>
            <div style={styles.grille}>
              {[
                { label: 'Membres', valeur: stats.total_membres, icon: '👥', couleur: '#e8f0fe' },
                { label: 'Événements', valeur: stats.total_evenements, icon: '📅', couleur: '#fff3e0' },
                { label: 'Cotisations payées', valeur: stats.total_cotisations_payees, icon: '✅', couleur: '#e8f5e9' },
                { label: 'Total collecté', valeur: `${Number(stats.montant_total_collecte || 0).toLocaleString()} FCFA`, icon: '💰', couleur: '#fce4ec' },
              ].map(s => (
                <div key={s.label} style={{ ...styles.statCard, background: s.couleur }}>
                  <div style={{ fontSize: 32 }}>{s.icon}</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#1A4A7A' }}>{s.valeur ?? '...'}</div>
                  <div style={{ color: '#666', fontSize: 13 }}>{s.label}</div>
                </div>
              ))}
            </div>

            <h3 style={{ color: '#1A4A7A', marginTop: 32 }}>Derniers paiements reçus</h3>
            <table style={styles.table}>
              <thead>
                <tr style={{ background: '#1A4A7A', color: '#fff' }}>
                  {['Membre', 'Événement', 'Montant', 'Date'].map(h => <th key={h} style={styles.th}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {(stats.derniers_paiements || []).map((c, i) => (
                  <tr key={c.id} style={{ background: i % 2 === 0 ? '#f8f9ff' : '#fff' }}>
                    <td style={styles.td}>{c.membre_nom}</td>
                    <td style={styles.td}>{c.evenement_titre}</td>
                    <td style={styles.td}>{Number(c.montant).toLocaleString()} FCFA</td>
                    <td style={styles.td}>{new Date(c.date_paiement).toLocaleDateString('fr-FR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ─── Cotisations en temps réel ─────────────────── */}
        {onglet === 'cotisations' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={styles.titre}>Toutes les cotisations</h2>
              <button onClick={chargerDonnees} style={styles.btnRefresh}>🔄 Actualiser</button>
            </div>
            <table style={styles.table}>
              <thead>
                <tr style={{ background: '#1A4A7A', color: '#fff' }}>
                  {['Membre', 'Événement', 'Montant', 'Statut', 'Date', 'Note'].map(h => <th key={h} style={styles.th}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {cotisations.map((c, i) => (
                  <tr key={c.id} style={{ background: i % 2 === 0 ? '#f8f9ff' : '#fff' }}>
                    <td style={styles.td}><strong>{c.membre_nom}</strong></td>
                    <td style={styles.td}>{c.evenement_titre}</td>
                    <td style={styles.td}>{Number(c.montant).toLocaleString()} FCFA</td>
                    <td style={styles.td}>
                      <span style={{ ...styles.badge, background: c.statut === 'payé' ? '#e8f5e9' : '#fff3e0', color: c.statut === 'payé' ? '#2e7d32' : '#e65100' }}>
                        {c.statut}
                      </span>
                    </td>
                    <td style={styles.td}>{new Date(c.date_paiement).toLocaleDateString('fr-FR')}</td>
                    <td style={{ ...styles.td, color: '#888', fontSize: 13 }}>{c.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ─── Gestion des événements ────────────────────── */}
        {onglet === 'evenements' && (
          <div>
            <h2 style={styles.titre}>Gestion des événements</h2>
            {message && <p style={{ padding: 12, background: message.startsWith('✅') ? '#e8f5e9' : '#fee', borderRadius: 8, marginBottom: 16 }}>{message}</p>}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
              {/* Formulaire de création */}
              <div style={styles.carteForm}>
                <h3 style={{ color: '#1A4A7A', marginTop: 0 }}>➕ Créer un événement</h3>
                <form onSubmit={creerEvenement}>
                  {[
                    { key: 'titre', label: 'Titre', type: 'text', placeholder: 'Ex: Gamou annuel 2026' },
                    { key: 'date', label: 'Date et heure', type: 'datetime-local' },
                    { key: 'lieu', label: 'Lieu', type: 'text', placeholder: 'Ex: Dakar, Médina' },
                    { key: 'montant_cotisation', label: 'Montant attendu (FCFA)', type: 'number' },
                  ].map(f => (
                    <div key={f.key} style={styles.champ}>
                      <label style={styles.label}>{f.label}</label>
                      <input style={styles.input} type={f.type} placeholder={f.placeholder}
                        value={formEv[f.key]} onChange={e => setFormEv({ ...formEv, [f.key]: e.target.value })} required={f.key !== 'lieu'} />
                    </div>
                  ))}
                  <div style={styles.champ}>
                    <label style={styles.label}>Description</label>
                    <textarea style={{ ...styles.input, height: 80 }} value={formEv.description}
                      onChange={e => setFormEv({ ...formEv, description: e.target.value })} />
                  </div>
                  <button style={styles.bouton} type="submit">Créer l'événement</button>
                </form>
              </div>

              {/* Liste des événements */}
              <div>
                <h3 style={{ color: '#1A4A7A', marginTop: 0 }}>📋 Événements existants</h3>
                {evenements.map(ev => (
                  <div key={ev.id} style={styles.carteEv}>
                    <div>
                      <strong style={{ color: '#1A4A7A' }}>{ev.titre}</strong>
                      <p style={{ margin: '4px 0', color: '#666', fontSize: 13 }}>
                        📅 {new Date(ev.date).toLocaleDateString('fr-FR')} | 💰 {ev.montant_cotisation} FCFA | ✅ {ev.nb_cotisations} payé(s)
                      </p>
                    </div>
                    <button onClick={() => supprimerEvenement(ev.id)} style={styles.btnSupprimer}>🗑️</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ─── Gestion des membres ───────────────────────── */}
        {onglet === 'membres' && (
          <div>
            <h2 style={styles.titre}>Liste des membres ({membres.length})</h2>
            <table style={styles.table}>
              <thead>
                <tr style={{ background: '#1A4A7A', color: '#fff' }}>
                  {['Nom', 'Identifiant', 'Email', 'Téléphone', 'Rôle', 'Adhésion'].map(h => <th key={h} style={styles.th}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {membres.map((m, i) => (
                  <tr key={m.id} style={{ background: i % 2 === 0 ? '#f8f9ff' : '#fff' }}>
                    <td style={styles.td}><strong>{m.first_name} {m.last_name}</strong></td>
                    <td style={styles.td}>{m.username}</td>
                    <td style={styles.td}>{m.email || '—'}</td>
                    <td style={styles.td}>{m.telephone || '—'}</td>
                    <td style={styles.td}>
                      <span style={{ ...styles.badge, background: m.role === 'admin' ? '#fce4ec' : '#e8f0fe', color: m.role === 'admin' ? '#c62828' : '#1A4A7A' }}>
                        {m.role}
                      </span>
                    </td>
                    <td style={styles.td}>{new Date(m.date_adhesion).toLocaleDateString('fr-FR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

const styles = {
  page: { minHeight: '100vh', background: '#f0f4f8', fontFamily: 'Arial, sans-serif' },
  nav: { background: '#1A4A7A', padding: '14px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  navTitre: { color: '#fff', fontWeight: 700, fontSize: 18 },
  btnDeconnexion: { background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: 6, cursor: 'pointer' },
  contenu: { maxWidth: 1100, margin: '32px auto', padding: '0 16px' },
  onglets: { display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' },
  onglet: { padding: '10px 18px', border: '2px solid #ddd', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  ongletActif: { background: '#1A4A7A', color: '#fff', borderColor: '#1A4A7A' },
  titre: { color: '#1A4A7A', marginTop: 0, marginBottom: 20 },
  grille: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 },
  statCard: { borderRadius: 12, padding: 20, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 6 },
  table: { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' },
  th: { padding: '12px 16px', textAlign: 'left', fontWeight: 600 },
  td: { padding: '12px 16px', borderTop: '1px solid #eee' },
  badge: { padding: '4px 10px', borderRadius: 12, fontSize: 13, fontWeight: 600 },
  btnRefresh: { padding: '8px 16px', background: '#e8f0fe', color: '#1A4A7A', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 },
  carteForm: { background: '#fff', borderRadius: 12, padding: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' },
  carteEv: { background: '#fff', borderRadius: 10, padding: 16, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  btnSupprimer: { background: '#fee', border: 'none', padding: '6px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 16 },
  champ: { marginBottom: 14 },
  label: { display: 'block', marginBottom: 5, fontWeight: 600, color: '#333', fontSize: 14 },
  input: { width: '100%', padding: '10px 14px', border: '1px solid #ddd', borderRadius: 8, fontSize: 15, boxSizing: 'border-box' },
  bouton: { width: '100%', padding: 12, background: '#1A4A7A', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: 'pointer', marginTop: 4 },
}
