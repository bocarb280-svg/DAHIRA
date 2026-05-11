from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from .models import Membre, Evenement, Cotisation
from .serializers import (
    MembreSerializer, MembreCreationSerializer,
    EvenementSerializer, CotisationSerializer
)


# ─────────────────────────────────────────────
# PERMISSION PERSONNALISÉE : Admins seulement
# ─────────────────────────────────────────────
class EstAdmin(permissions.BasePermission):
    """Seuls les membres avec role='admin' peuvent accéder."""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.est_admin


# ─────────────────────────────────────────────
# PROFIL DU MEMBRE CONNECTÉ
# ─────────────────────────────────────────────
@api_view(['GET'])
def mon_profil(request):
    """Retourne les infos du membre actuellement connecté."""
    serializer = MembreSerializer(request.user)
    return Response(serializer.data)


# ─────────────────────────────────────────────
# ÉVÉNEMENTS
# ─────────────────────────────────────────────
class ListeEvenements(generics.ListAPIView):
    """
    Tous les membres peuvent voir la liste des événements.
    GET /api/evenements/
    """
    queryset = Evenement.objects.all()
    serializer_class = EvenementSerializer
    permission_classes = [permissions.IsAuthenticated]


class GestionEvenements(generics.ListCreateAPIView):
    """
    Admins seulement : voir + créer des événements.
    GET  /api/admin/evenements/
    POST /api/admin/evenements/
    """
    queryset = Evenement.objects.all()
    serializer_class = EvenementSerializer
    permission_classes = [EstAdmin]

    def perform_create(self, serializer):
        # L'événement est automatiquement attribué à l'admin connecté
        serializer.save(cree_par=self.request.user)


class DetailEvenement(generics.RetrieveUpdateDestroyAPIView):
    """
    Admins seulement : voir, modifier ou supprimer un événement.
    GET/PUT/DELETE /api/admin/evenements/<id>/
    """
    queryset = Evenement.objects.all()
    serializer_class = EvenementSerializer
    permission_classes = [EstAdmin]


# ─────────────────────────────────────────────
# COTISATIONS — Vue Membre
# ─────────────────────────────────────────────
class MesCotisations(generics.ListCreateAPIView):
    """
    Membre connecté : voir ses cotisations + en ajouter une.
    GET  /api/mes-cotisations/
    POST /api/mes-cotisations/
    """
    serializer_class = CotisationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # Chaque membre ne voit QUE ses propres cotisations
        return Cotisation.objects.filter(membre=self.request.user)

    def perform_create(self, serializer):
        # La cotisation est automatiquement liée au membre connecté
        serializer.save(membre=self.request.user)


# ─────────────────────────────────────────────
# COTISATIONS — Vue Admin (temps réel)
# ─────────────────────────────────────────────
class ToutesCotisations(generics.ListAPIView):
    """
    Admin seulement : voir TOUTES les cotisations en temps réel.
    GET /api/admin/cotisations/
    Filtrable par événement : /api/admin/cotisations/?evenement=1
    """
    serializer_class = CotisationSerializer
    permission_classes = [EstAdmin]

    def get_queryset(self):
        queryset = Cotisation.objects.select_related('membre', 'evenement').all()
        # Filtre optionnel par événement
        evenement_id = self.request.query_params.get('evenement')
        if evenement_id:
            queryset = queryset.filter(evenement_id=evenement_id)
        return queryset


@api_view(['GET'])
@permission_classes([EstAdmin])
def tableau_de_bord(request):
    """
    Résumé pour le tableau de bord admin.
    GET /api/admin/dashboard/
    """
    data = {
        'total_membres': Membre.objects.filter(role='membre').count(),
        'total_evenements': Evenement.objects.count(),
        'total_cotisations_payees': Cotisation.objects.filter(statut='payé').count(),
        'montant_total_collecte': sum(
            c.montant for c in Cotisation.objects.filter(statut='payé')
        ),
        'derniers_paiements': CotisationSerializer(
            Cotisation.objects.filter(statut='payé').order_by('-date_paiement')[:5],
            many=True
        ).data,
    }
    return Response(data)


# ─────────────────────────────────────────────
# GESTION DES MEMBRES (Admin)
# ─────────────────────────────────────────────
class ListeMembres(generics.ListCreateAPIView):
    """
    Admin : voir tous les membres + en créer un.
    GET  /api/admin/membres/
    POST /api/admin/membres/
    """
    queryset = Membre.objects.all()
    permission_classes = [EstAdmin]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return MembreCreationSerializer
        return MembreSerializer


class DetailMembre(generics.RetrieveUpdateDestroyAPIView):
    """
    Admin : voir, modifier ou désactiver un membre.
    GET/PUT/DELETE /api/admin/membres/<id>/
    """
    queryset = Membre.objects.all()
    serializer_class = MembreSerializer
    permission_classes = [EstAdmin]
