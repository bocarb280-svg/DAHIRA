import { useState } from 'react'
import api from '../api/axios'

export default function Login() {
  const [form, setForm]     = useState({ username: '', password: '' })
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setChargement(true)
    setErreur('')

    try {
      // 1. On envoie les identifiants à Django
      const { data } = await api.post('/auth/login/', form)

      // 2. On sauvegarde les tokens dans le navigateur
      localStorage.setItem('access_token', data.access)
      localStorage.setItem('refresh_token', data.refresh)

      // 3. On récupère le profil du membre connecté
      const profil = await api.get('/moi/')
      localStorage.setItem('role', profil.data.role)
      localStorage.setItem('nom', `${profil.data.first_name} ${profil.data.last_name}`)

      // 4. On redirige selon le rôle
      if (profil.data.role === 'admin') {
        window.location.href = '/admin'
      } else {
        window.location.href = '/dashboard'
      }
    } catch {
      setErreur('Identifiants incorrects. Veuillez réessayer.')
    } finally {
      setChargement(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.titre}>🕌 Dahira</h1>
        <p style={styles.sousTitre}>Connectez-vous à votre espace</p>

        {erreur && <p style={styles.erreur}>{erreur}</p>}

        <form onSubmit={handleSubmit}>
          <div style={styles.champ}>
            <label style={styles.label}>Nom d'utilisateur</label>
            <input
              style={styles.input}
              type="text"
              placeholder="ex: mamadou.diop"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
            />
          </div>
          <div style={styles.champ}>
            <label style={styles.label}>Mot de passe</label>
            <input
              style={styles.input}
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <button style={styles.bouton} type="submit" disabled={chargement}>
            {chargement ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh', display: 'flex',
    alignItems: 'center', justifyContent: 'center',
    background: 'linear-gradient(135deg, #1A4A7A 0%, #2E75B6 100%)',
  },
  card: {
    background: '#fff', borderRadius: 16, padding: 40,
    width: 360, boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
  },
  titre: { textAlign: 'center', color: '#1A4A7A', fontSize: 28, margin: '0 0 4px' },
  sousTitre: { textAlign: 'center', color: '#888', marginBottom: 28 },
  erreur: { background: '#fee', color: '#c00', padding: 10, borderRadius: 8, marginBottom: 16 },
  champ: { marginBottom: 16 },
  label: { display: 'block', marginBottom: 6, fontWeight: 600, color: '#333', fontSize: 14 },
  input: {
    width: '100%', padding: '10px 14px', border: '1px solid #ddd',
    borderRadius: 8, fontSize: 15, boxSizing: 'border-box',
    outline: 'none',
  },
  bouton: {
    width: '100%', padding: '12px', marginTop: 8,
    background: '#1A4A7A', color: '#fff', border: 'none',
    borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: 'pointer',
  },
}
