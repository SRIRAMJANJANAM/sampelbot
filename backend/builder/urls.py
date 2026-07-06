from django.urls import path
from . import views
urlpatterns = [
    path('flows/', views.flows),
    path('flows/<int:flow_id>/', views.flow_detail),
    path('flows/<str:name>/', views.flow_by_name),  # /flows/default/
    path('flows/<int:flow_id>/nodes/', views.nodes),
    path('flows/<int:flow_id>/nodes/<int:node_id>/', views.node_detail),
    path('flows/<int:flow_id>/edges/', views.edges),
    path('flows/<int:flow_id>/edges/<int:edge_id>/', views.edge_detail),
    path('flows/<int:flow_id>/play/', views.play_flow),
]