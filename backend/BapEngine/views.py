import json
import uuid
import requests
import traceback
from django.conf import settings
from django.views.decorators.csrf import csrf_exempt
from CoreEngine.response import send_200, send_400, send_500, api_response
from .models import Transaction

# --- UTILS ---

def log_request_response(action, direction, data):
    print(f"\n{'='*20} {action} | {direction} {'='*20}")
    print(json.dumps(data, indent=2))
    print(f"{'='*50}\n")

# --- TRIGGER APIs (For Frontend) ---

@csrf_exempt
def trigger_search(request):
    try:
        txn_id = str(uuid.uuid4())
        Transaction.objects.create(transaction_id=txn_id, state="SEARCHING")
        
        payload = {
            "context": {
                "domain": "ONDC:FIS12",
                "action": "search",
                "version": "2.0.2",
                "bap_id": settings.BAP_ID,
                "bap_uri": settings.BAP_URI,
                "transaction_id": txn_id,
                "message_id": str(uuid.uuid4()),
                "timestamp": "2024-04-20T10:00:00.000Z",
                "ttl": "PT10M"
            },
            "message": {
                "intent": {
                    "category": { "descriptor": { "code": "PERSONAL_LOAN" } }
                }
            }
        }
        
        log_request_response("SEARCH", "REQ OUT (BAP -> BPP)", payload)
        requests.post(f"{settings.BPP_URI}/api/bpp/search", json=payload, timeout=5)
        return send_200({"transaction_id": txn_id}, "Search triggered")
    except Exception as e:
        return send_500(str(e))

@csrf_exempt
def trigger_select(request):
    try:
        data = json.loads(request.body)
        txn_id = data.get('transaction_id')
        item_id = data.get('item_id')
        provider_id = data.get('provider_id')
        
        # Details required for FIS12 Offline Select
        amount = str(data.get('amount'))
        pan = str(data.get('pan'))
        employment_type = str(data.get('employment_type'))
        company = str(data.get('company'))
        salary = str(data.get('salary'))
        
        txn = Transaction.objects.get(transaction_id=txn_id)
        txn.state = "SELECTING"
        txn.save()
        
        payload = {
            "context": {
                "domain": "ONDC:FIS12",
                "action": "select",
                "version": "2.0.2",
                "bap_id": settings.BAP_ID,
                "bap_uri": settings.BAP_URI,
                "bpp_id": settings.BPP_ID,
                "bpp_uri": settings.BPP_URI,
                "transaction_id": txn_id,
                "message_id": str(uuid.uuid4()),
                "timestamp": "2024-04-20T10:00:05.000Z",
                "ttl": "PT10M"
            },
            "message": {
                "order": {
                    "provider": {"id": provider_id},
                    "items": [
                        {
                            "id": item_id,
                            "tags": [
                                {
                                    "descriptor": { "code": "LOAN_INFO" },
                                    "list": [
                                        { "descriptor": { "code": "LOAN_AMOUNT" }, "value": amount },
                                        { "descriptor": { "code": "TENURE" }, "value": "24" },
                                        { "descriptor": { "code": "TENURE_UNIT" }, "value": "MONTHS" }
                                    ]
                                },
                                {
                                    "descriptor": { "code": "CUSTOMER_INFO" },
                                    "list": [
                                        { "descriptor": { "code": "PAN" }, "value": pan },
                                        { "descriptor": { "code": "NAME" }, "value": "John Doe" }, # Mock
                                        { "descriptor": { "code": "DOB" }, "value": "1990-01-01" }, # Mock
                                        { "descriptor": { "code": "MOBILE" }, "value": "9999999999" } # Mock
                                    ]
                                },
                                {
                                    "descriptor": { "code": "EMPLOYMENT_INFO" },
                                    "list": [
                                        { "descriptor": { "code": "EMPLOYMENT_TYPE" }, "value": employment_type },
                                        { "descriptor": { "code": "COMPANY_NAME" }, "value": company },
                                        { "descriptor": { "code": "MONTHLY_SALARY" }, "value": salary }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            }
        }
        
        log_request_response("SELECT", "REQ OUT (BAP -> BPP)", payload)
        requests.post(f"{settings.BPP_URI}/api/bpp/select", json=payload, timeout=5)
        return send_200({}, "Select triggered")
    except Exception as e:
        return send_500(str(e))

@csrf_exempt
def trigger_init(request):
    try:
        data = json.loads(request.body)
        txn_id = data.get('transaction_id')
        txn = Transaction.objects.get(transaction_id=txn_id)
        txn.state = "INITIALIZING"
        txn.save()

        payload = {
            "context": {
                "domain": "ONDC:FIS12",
                "action": "init",
                "version": "2.0.2",
                "bap_id": settings.BAP_ID,
                "bap_uri": settings.BAP_URI,
                "bpp_id": settings.BPP_ID,
                "bpp_uri": settings.BPP_URI,
                "transaction_id": txn_id,
                "message_id": str(uuid.uuid4()),
                "timestamp": "2024-04-20T10:00:10.000Z",
                "ttl": "PT10M"
            },
            "message": {
                "order": {
                    "provider": {"id": "mock-lender-001"},
                    "items": [{"id": "item-personal-loan-001"}],
                    "fulfillment": {
                        "customer": {
                            "person": {"name": "John Doe"},
                            "contact": {"phone": "9999999999", "email": "john@example.com"}
                        }
                    }
                }
            }
        }

        log_request_response("INIT", "REQ OUT (BAP -> BPP)", payload)
        requests.post(f"{settings.BPP_URI}/api/bpp/init", json=payload, timeout=5)
        return send_200({}, "Init triggered")
    except Exception as e:
        return send_500(str(e))

@csrf_exempt
def trigger_confirm(request):
    try:
        data = json.loads(request.body)
        txn_id = data.get('transaction_id')
        txn = Transaction.objects.get(transaction_id=txn_id)
        txn.state = "CONFIRMING"
        txn.save()

        payload = {
            "context": {
                "domain": "ONDC:FIS12",
                "action": "confirm",
                "version": "2.0.2",
                "bap_id": settings.BAP_ID,
                "bap_uri": settings.BAP_URI,
                "bpp_id": settings.BPP_ID,
                "bpp_uri": settings.BPP_URI,
                "transaction_id": txn_id,
                "message_id": str(uuid.uuid4()),
                "timestamp": "2024-04-20T10:00:20.000Z",
                "ttl": "PT10M"
            },
            "message": {
                "order": {
                    "provider": {"id": "mock-lender-001"},
                    "items": [{"id": "item-personal-loan-001"}],
                    "payment": {"params": {"amount": "500000", "currency": "INR"}}
                }
            }
        }

        log_request_response("CONFIRM", "REQ OUT (BAP -> BPP)", payload)
        requests.post(f"{settings.BPP_URI}/api/bpp/confirm", json=payload, timeout=5)
        return send_200({}, "Confirm triggered")
    except Exception as e:
        return send_500(str(e))

def get_session(request, txn_id):
    try:
        txn = Transaction.objects.get(transaction_id=txn_id)
        return send_200({
            "transaction_id": txn.transaction_id,
            "state": txn.state,
            "catalog_data": txn.catalog_data,
            "loan_form_schema": txn.loan_form_schema,
            "loan_id": txn.loan_id
        })
    except Transaction.DoesNotExist:
        return send_400("Session not found")

# --- CALLBACK APIs (From BPP) ---

@csrf_exempt
def on_search(request):
    data = json.loads(request.body)
    log_request_response("ON_SEARCH", "REQ IN (BPP -> BAP)", data)
    txn = Transaction.objects.get(transaction_id=data['context']['transaction_id'])
    txn.catalog_data = data['message']['catalog']
    txn.state = "CATALOG_RECEIVED"
    txn.save()
    return api_response({"message": {"ack": {"status": "ACK"}}})

@csrf_exempt
def on_select(request):
    data = json.loads(request.body)
    log_request_response("ON_SELECT", "REQ IN (BPP -> BAP)", data)
    txn = Transaction.objects.get(transaction_id=data['context']['transaction_id'])
    txn.loan_form_schema = data['message']['order'].get('xinput', {}).get('form', {})
    txn.state = "FORM_FILLING"
    txn.save()
    return api_response({"message": {"ack": {"status": "ACK"}}})

@csrf_exempt
def on_init(request):
    data = json.loads(request.body)
    log_request_response("ON_INIT", "REQ IN (BPP -> BAP)", data)
    txn = Transaction.objects.get(transaction_id=data['context']['transaction_id'])
    # Transition to eMandate after init/KYC submission
    txn.state = "EMANDATE_INITIATED"
    txn.save()
    return api_response({"message": {"ack": {"status": "ACK"}}})

@csrf_exempt
def on_confirm(request):
    data = json.loads(request.body)
    log_request_response("ON_CONFIRM", "REQ IN (BPP -> BAP)", data)
    txn = Transaction.objects.get(transaction_id=data['context']['transaction_id'])
    # Final step: Loan is active
    txn.state = "LOAN_ACTIVE"
    txn.save()
    return api_response({"message": {"ack": {"status": "ACK"}}})

@csrf_exempt
def advance_state(request):
    data = json.loads(request.body)
    txn = Transaction.objects.get(transaction_id=data.get('transaction_id'))
    txn.state = data.get('next_state')
    txn.save()
    return send_200({}, "Advanced")
