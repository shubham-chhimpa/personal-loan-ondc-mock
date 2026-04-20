import json
import uuid
import threading
import time
from django.views.decorators.csrf import csrf_exempt
from BapEngine.models import Transaction
from CoreEngine.response import send_200, send_400
from .models import Consent

@csrf_exempt
def request_consent(request):
    try:
        data = json.loads(request.body)
        vua = data.get('vua')
        txn_id = data.get('transaction_id')
        
        print(f"DEBUG: AA received consent request for {vua} | TXID: {txn_id}")
        
        # Create consent record
        consent = Consent.objects.create(
            vua=vua,
            transaction_id=txn_id,
            status="PENDING"
        )
        
        # Mock background approval process
        def mock_approval():
            time.sleep(3) # Simulate user checking app
            print(f"DEBUG: AA Auto-approving consent for {vua}")
            consent.status = "ACTIVE"
            consent.save()
            
            # Update BAP transaction state
            try:
                txn = Transaction.objects.get(transaction_id=txn_id)
                txn.state = "KYC_INITIATED" # Move to next stage after AA
                txn.save()
            except Transaction.DoesNotExist:
                print(f"ERROR: Transaction {txn_id} not found in AA callback")

        threading.Thread(target=mock_approval).start()
        
        return send_200({"consent_id": str(consent.consent_id)}, "Consent request initiated")
    except Exception as e:
        print(f"ERROR in request_consent: {e}")
        return send_400(str(e))
