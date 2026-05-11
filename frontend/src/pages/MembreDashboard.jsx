import { useState, useEffect } from 'react'
import api from '../api/axios'

export default function MembreDashboard() {
  const [evenements, setEvenements]   = useState([])
  const [cotisations, setCotisations] = useState([])
  const [onglet, setOnglet]           = useState('evenements')
  const [formCot, setFormCot]         = useState({ evenement: '', montant: '', note: '' })
  const [message, setMessage]         = useState('')

  const nom = localStorage.getItem('nom') || 'Membre'

  // Charger les données au démarrage
  useEffect(() => {
    api.get('/evenements/').then(r => setEvenements(r.data))
    api.get('/mes-cotisations/').then(r => setCotisations(r.data))
  }, [])

  // Soumettre une cotisation
  const soumettreCotisation = async (e) => {
    e.preventDefault()
    try {
      await api.post('/mes-cotisations/', {
        evenement: parseInt(formCot.evenement),
        montant: parseFloat(formCot.montant),
        statut: 'payé',
        note: formCot.note,
      })
      setMessage('✅ Cotisation enregistrée avec succès !')
      setFormCot({ evenement: '', montant: '', note: '' })
      // Rafraîchir la liste
      const r = await api.get('/mes-cotisations/')
      setCotisations(r.data)
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.non_field_errors?.[0] || 'Erreur lors de l\'enregistrement.'))
    }
  }

  const deconnexion = () => {
    localStorage.clear()
    window.location.href = '/login'
  }

  return (
    <div style={styles.page}>
      {/* Barre de navigation */}
      <nav style={styles.nav}>
        <span style={styles.navTitre}>🕌 Dahira — Espace Membre</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ color: '#fff', fontSize: 14 }}>👤 {nom}</span>
          <button onClick={deconnexion} style={styles.btnDeconnexion}>Déconnexion</button>
        </div>
      </nav>

      <div style={styles.contenu}>
        {/* Onglets */}
        <div style={styles.onglets}>
          {['evenements', 'cotiser', 'historique'].map(o => (
            <button
              key={o}
              onClick={() => setOnglet(o)}
              style={{ ...styles.onglet, ...(onglet === o ? styles.ongletActif : {}) }}
            >
              {{ evenements: '📅 Événements', cotiser: '💰 Cotiser', historique: '📋 Historique' }[o]}
            </button>
          ))}
        </div>

        {/* ─── Onglet : Événements ───────────────────────── */}
        {onglet === 'evenements' && (
          <div>
            <h2 style={styles.titre}>Prochains événements</h2>
            {evenements.length === 0
              ? <p style={styles.vide}>Aucun événement prévu pour le moment.</p>
              : evenements.map(ev => (
                <div key={ev.id} style={styles.carte}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h3 style={styles.carteTitre}>{ev.titre}</h3>
                      <p style={styles.carteMeta}>📅 {new Date(ev.date).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                      {ev.lieu && <p style={styles.carteMeta}>📍 {ev.lieu}</p>}
                      {ev.description && <p style={{ color: '#555', marginTop: 8 }}>{ev.description}</p>}
                    </div>
                    <div style={styles.badge}>
                      {ev.montant_cotisation} FCFA
                    </div>
                  </div>
                </div>
              ))
            }
          </div>
        )}

        {/* ─── Onglet : Cotiser ──────────────────────────── */}
        {onglet === 'cotiser' && (
          <div style={{ maxWidth: 500 }}>
            <h2 style={styles.titre}>Enregistrer ma cotisation</h2>
            {message && <p style={{ padding: 12, background: message.startsWith('✅') ? '#e8f5e9' : '#fee', borderRadius: 8, marginBottom: 16 }}>{message}</p>}
            <form onSubmit={soumettreCotisation}>
              <div style={styles.champ}>
                <label style={styles.label}>Événement concerné</label>
                <select style={styles.input} value={formCot.evenement} onChange={e => setFormCot({ ...formCot, evenement: e.target.value })} required>
                  <option value="">-- Choisir un événement --</option>
                  {evenements.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.titre} — {new Date(ev.date).toLocaleDateString('fr-FR')}</option>
                  ))}
                </select>
              </div>
              <div style={styles.champ}>
                <label style={styles.label}>Montant versé (FCFA)</label>
                <input style={styles.input} type="number" min="0" value={formCot.montant} onChange={e => setFormCot({ ...formCot, montant: e.target.value })} required />
              </div>
              <div style={styles.champ}>
                <label style={styles.label}>Note (optionnel)</label>
                <textarea style={{ ...styles.input, height: 80, resize: 'vertical' }} value={formCot.note} onChange={e => setFormCot({ ...formCot, note: e.target.value })} placeholder="Ex: paiement par Wave" />
              </div>
              <button style={styles.bouton} type="submit">Enregistrer la cotisation</button>
            </form>
          </div>
        )}

        {/* ─── Onglet : Historique ───────────────────────── */}
        {onglet === 'historique' && (
          <div>
            <h2 style={styles.titre}>Historique de mes cotisations</h2>
            {cotisations.length === 0
              ? <p style={styles.vide}>Vous n'avez encore effectué aucune cotisation.</p>
              : <table style={styles.table}>
                <thead>
                  <tr style={{ background: '#1A4A7A', color: '#fff' }}>
                    {['Événement', 'Montant', 'Statut', 'Date'].map(h => (
                      <th key={h} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cotisations.map((c, i) => (
                    <tr key={c.id} style={{ background: i % 2 === 0 ? '#f8f9ff' : '#fff' }}>
                      <td style={styles.td}>{c.evenement_titre}</td>
                      <td style={styles.td}>{Number(c.montant).toLocaleString()} FCFA</td>
                      <td style={styles.td}>
                        <span style={{ ...styles.statut, background: c.statut === 'payé' ? '#e8f5e9' : '#fff3e0', color: c.statut === 'payé' ? '#2e7d32' : '#e65100' }}>
                          {c.statut}
                        </span>
                      </td>
                      <td style={styles.td}>{new Date(c.date_paiement).toLocaleDateString('fr-FR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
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
  contenu: { maxWidth: 900, margin: '32px auto', padding: '0 16px' },
  onglets: { display: 'flex', gap: 8, marginBottom: 24 },
  onglet: { padding: '10px 20px', border: '2px solid #ddd', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  ongletActif: { background: '#1A4A7A', color: '#fff', borderColor: '#1A4A7A' },
  titre: { color: '#1A4A7A', marginBottom: 20 },
  vide: { color: '#888', fontStyle: 'italic' },
  carte: { background: '#fff', borderRadius: 12, padding: 20, marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' },
  carteTitre: { color: '#1A4A7A', margin: '0 0 8px', fontSize: 18 },
  carteMeta: { color: '#666', margin: '4px 0', fontSize: 14 },
  badge: { background: '#e8f0fe', color: '#1A4A7A', fontWeight: 700, padding: '6px 14px', borderRadius: 20, whiteSpace: 'nowrap' },
  champ: { marginBottom: 16 },
  label: { display: 'block', marginBottom: 6, fontWeight: 600, color: '#333', fontSize: 14 },
  input: { width: '100%', padding: '10px 14px', border: '1px solid #ddd', borderRadius: 8, fontSize: 15, boxSizing: 'border-box' },
  bouton: { width: '100%', padding: 12, background: '#1A4A7A', color: '#fff', border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: 'pointer', marginTop: 8 },
  table: { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' },
  th: { padding: '12px 16px', textAlign: 'left', fontWeight: 600 },
  td: { padding: '12px 16px', borderTop: '1px solid #eee' },
  statut: { padding: '4px 10px', borderRadius: 12, fontSize: 13, fontWeight: 600 },
}
