from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', include('django_prometheus.urls')),
    path('api/bap/', include('BapEngine.urls')),
    path('api/bpp/', include('BppEngine.urls')),
    path('api/aa/', include('AaEngine.urls')),
]
