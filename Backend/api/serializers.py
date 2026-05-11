from rest_framework import serializers
from .models import Membre, Evenement, Cotisation


# ─────────────────────────────────────────────
# MEMBRE
# ─────────────────────────────────────────────
class MembreSerializer(serializers.ModelSerializer):
    """Infos d'un membre (sans le mot de passe)."""
    class Meta:
        model = Membre
        fields = ['id', 'username', 'first_name', 'last_name',
                  'email', 'telephone', 'role', 'date_adhesion']
        read_only_fields = ['date_adhesion']


class MembreCreationSerializer(serializers.ModelSerializer):
    """Utilisé lors de la création d'un nouveau compte."""
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = Membre
        fields = ['username', 'first_name', 'last_name',
                  'email', 'telephone', 'password', 'role']

    def create(self, validated_data):
        # create_user() chiffre automatiquement le mot de passe
        return Membre.objects.create_user(**validated_data)


# ─────────────────────────────────────────────
# ÉVÉNEMENT
# ─────────────────────────────────────────────
class EvenementSerializer(serializers.ModelSerializer):
    cree_par_nom = serializers.SerializerMethodField()
    # Nombre de membres ayant déjà cotisé pour cet événement
    nb_cotisations = serializers.SerializerMethodField()

    class Meta:
        model = Evenement
        fields = ['id', 'titre', 'description', 'date', 'lieu',
                  'montant_cotisation', 'cree_par_nom',
                  'nb_cotisations', 'date_creation']

    def get_cree_par_nom(self, obj):
        if obj.cree_par:
            return f"{obj.cree_par.first_name} {obj.cree_par.last_name}"
        return "—"

    def get_nb_cotisations(self, obj):
        return obj.cotisations.filter(statut='payé').count()


# ─────────────────────────────────────────────
# COTISATION
# ─────────────────────────────────────────────
class CotisationSerializer(serializers.ModelSerializer):
    membre_nom = serializers.SerializerMethodField()
    evenement_titre = serializers.SerializerMethodField()

    class Meta:
        model = Cotisation
        fields = ['id', 'membre', 'membre_nom', 'evenement',
                  'evenement_titre', 'montant', 'statut',
                  'date_paiement', 'note']
        read_only_fields = ['date_paiement']

    def get_membre_nom(self, obj):
        return f"{obj.membre.first_name} {obj.membre.last_name}"

    def get_evenement_titre(self, obj):
        return obj.evenement.titre

    def validate(self, data):
        # Empêcher une double cotisation pour le même événement
        membre = data.get('membre')
        evenement = data.get('evenement')
        if Cotisation.objects.filter(membre=membre, evenement=evenement).exists():
            raise serializers.ValidationError(
                "Ce membre a déjà cotisé pour cet événement."
            )
        return data
