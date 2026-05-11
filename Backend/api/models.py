from django.db import models
from django.contrib.auth.models import AbstractUser


# ─────────────────────────────────────────────
# MODÈLE MEMBRE (remplace l'utilisateur Django)
# ─────────────────────────────────────────────
class Membre(AbstractUser):
    """
    Représente un membre du dahira.
    Hérite de AbstractUser → il a déjà email, password, first_name, last_name.
    On ajoute : téléphone, rôle (membre ou admin), photo de profil.
    """
    ROLE_CHOICES = [
        ('membre', 'Membre Simple'),
        ('admin', 'Administrateur'),
    ]

    telephone = models.CharField(max_length=20, blank=True)
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='membre')
    photo = models.ImageField(upload_to='photos/', blank=True, null=True)
    date_adhesion = models.DateField(auto_now_add=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.role})"

    @property
    def est_admin(self):
        return self.role == 'admin'


# ─────────────────────────────────────────────
# MODÈLE ÉVÉNEMENT
# ─────────────────────────────────────────────
class Evenement(models.Model):
    """
    Représente un événement du dahira (gamou, ziar, réunion...).
    Créé et géré uniquement par les administrateurs.
    """
    titre = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    date = models.DateTimeField()
    lieu = models.CharField(max_length=200, blank=True)
    montant_cotisation = models.DecimalField(
        max_digits=10, decimal_places=2, default=0,
        help_text="Montant attendu de chaque membre pour cet événement"
    )
    cree_par = models.ForeignKey(
        Membre, on_delete=models.SET_NULL, null=True,
        related_name='evenements_crees'
    )
    date_creation = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['date']  # triés par date croissante

    def __str__(self):
        return f"{self.titre} — {self.date.strftime('%d/%m/%Y')}"


# ─────────────────────────────────────────────
# MODÈLE COTISATION
# ─────────────────────────────────────────────
class Cotisation(models.Model):
    """
    Enregistre le paiement d'un membre pour un événement donné.
    C'est ici qu'on remplace les listes papier du bureau.
    """
    STATUT_CHOICES = [
        ('payé', 'Payé'),
        ('en_attente', 'En attente'),
        ('exonéré', 'Exonéré'),
    ]

    membre = models.ForeignKey(
        Membre, on_delete=models.CASCADE,
        related_name='cotisations'
    )
    evenement = models.ForeignKey(
        Evenement, on_delete=models.CASCADE,
        related_name='cotisations'
    )
    montant = models.DecimalField(max_digits=10, decimal_places=2)
    statut = models.CharField(max_length=20, choices=STATUT_CHOICES, default='en_attente')
    date_paiement = models.DateTimeField(auto_now_add=True)
    note = models.TextField(blank=True)

    class Meta:
        # Un membre ne peut cotiser qu'une seule fois par événement
        unique_together = ('membre', 'evenement')
        ordering = ['-date_paiement']

    def __str__(self):
        return f"{self.membre} → {self.evenement.titre} : {self.montant} FCFA ({self.statut})"
