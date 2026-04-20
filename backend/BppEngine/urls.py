from django.urls import path
from . import views

urlpatterns = [
    path('search', views.search),
    path('select', views.select),
    path('init', views.init),
    path('confirm', views.confirm),
]
