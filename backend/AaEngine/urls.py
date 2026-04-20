from django.urls import path
from . import views

urlpatterns = [
    path('consent/request', views.request_consent),
]
