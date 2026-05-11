from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from . import views

urlpatterns = [

    # ── Authentification ──────────────────────────────────
    # POST /api/auth/login/    → retourne access + refresh token
    # POST /api/auth/refresh/  → renouvelle le token
    path('auth/login/',   TokenObtainPairView.as_view(),  name='login'),
    path('auth/refresh/', TokenRefreshView.as_view(),     name='refresh'),

    # ── Profil personnel ──────────────────────────────────
    # GET /api/moi/  → infos du membre connecté
    path('moi/', views.mon_profil, name='mon-profil'),

    # ── Événements (tous les membres) ─────────────────────
    # GET /api/evenements/
    path('evenements/', views.ListeEvenements.as_view(), name='evenements'),

    # ── Cotisations personnelles ──────────────────────────
    # GET  /api/mes-cotisations/
    # POST /api/mes-cotisations/
    path('mes-cotisations/', views.MesCotisations.as_view(), name='mes-cotisations'),

    # ── Routes Admin ──────────────────────────────────────
    path('admin/dashboard/',          views.tableau_de_bord,              name='dashboard'),
    path('admin/evenements/',         views.GestionEvenements.as_view(),  name='admin-evenements'),
    path('admin/evenements/<int:pk>/', views.DetailEvenement.as_view(),   name='admin-evenement-detail'),
    path('admin/cotisations/',        views.ToutesCotisations.as_view(),  name='admin-cotisations'),
    path('admin/membres/',            views.ListeMembres.as_view(),       name='admin-membres'),
    path('admin/membres/<int:pk>/',   views.DetailMembre.as_view(),       name='admin-membre-detail'),
]
