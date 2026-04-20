from django.urls import path
from . import views

urlpatterns = [
    # Trigger (Frontend)
    path('trigger/search', views.trigger_search),
    path('trigger/select', views.trigger_select),
    path('trigger/init', views.trigger_init),
    path('trigger/confirm', views.trigger_confirm),
    path('mock/advance-state', views.advance_state),
    path('session/<uuid:txn_id>', views.get_session),
    
    # Callback (BPP)
    path('on_search', views.on_search),
    path('on_select', views.on_select),
    path('on_init', views.on_init),
    path('on_confirm', views.on_confirm),
]
