from django.db import models
import uuid

class Consent(models.Model):
    consent_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    vua = models.CharField(max_length=200)
    status = models.CharField(max_length=50, default="PENDING") # PENDING, ACTIVE, REJECTED
    transaction_id = models.CharField(max_length=200)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

class FinancialData(models.Model):
    consent = models.OneToOneField(Consent, on_delete=models.CASCADE, related_name="data")
    data_json = models.JSONField()
