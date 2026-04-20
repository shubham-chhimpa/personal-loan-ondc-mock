from django.db import models
import uuid

class Transaction(models.Model):
    transaction_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    state = models.CharField(max_length=100, default="SEARCH")
    
    # Store JSON data from callbacks
    catalog_data = models.JSONField(null=True, blank=True)
    selected_offer = models.JSONField(null=True, blank=True)
    loan_form_schema = models.JSONField(null=True, blank=True)
    aa_consent_url = models.CharField(max_length=500, null=True, blank=True)
    consent_id = models.CharField(max_length=200, null=True, blank=True)
    final_offers = models.JSONField(null=True, blank=True)
    kyc_url = models.CharField(max_length=500, null=True, blank=True)
    emandate_url = models.CharField(max_length=500, null=True, blank=True)
    esign_url = models.CharField(max_length=500, null=True, blank=True)
    loan_id = models.CharField(max_length=200, null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.transaction_id} - {self.state}"
