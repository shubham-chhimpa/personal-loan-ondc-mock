import json
import uuid
import requests
import threading
import traceback
from django.conf import settings
from django.views.decorators.csrf import csrf_exempt
from CoreEngine.response import api_response

# --- UTILS ---

def log_request_response(action, direction, data):
    print(f"\n{'-'*20} {action} | {direction} {'-'*20}")
    print(json.dumps(data, indent=2))
    print(f"{'-'*50}\n")

def background_callback(url, payload, action):
    try:
        log_request_response(action, "CALLBACK OUT (BPP -> BAP)", payload)
        requests.post(url, json=payload, timeout=5)
    except Exception as e:
        print(f"Callback error: {e}")

# --- BPP ENDPOINTS (FIS12 2.0.2) ---

@csrf_exempt
def search(request):
    try:
        data = json.loads(request.body)
        log_request_response("SEARCH", "REQ IN (BAP -> BPP)", data)
        
        on_search_payload = {
            "context": {**data['context'], "action": "on_search", "bpp_id": settings.BPP_ID, "bpp_uri": settings.BPP_URI},
            "message": {
                "catalog": {
                    "descriptor": {"name": "Mock Lender Bank"},
                    "providers": [{
                        "id": "mock-lender-001",
                        "descriptor": {"name": "QuickCash Bank", "short_desc": "Instant personal loans", "images": [{"url": "https://images.unsplash.com/photo-1501167786227-4cba60f6d58f?w=200"}]},
                        "items": [{
                            "id": "item-personal-loan-001",
                            "descriptor": {"name": "Personal Loan", "code": "PERSONAL_LOAN"},
                            "category_id": "PERSONAL_LOAN",
                            "tags": [{"descriptor": {"code": "LOAN_INFO"}, "list": [{"descriptor": {"code": "INTEREST_RATE_TYPE"}, "value": "FIXED"}]}]
                        }]
                    }]
                }
            }
        }
        threading.Thread(target=background_callback, args=(f"{data['context']['bap_uri']}/api/bap/on_search", on_search_payload, "ON_SEARCH")).start()
        return api_response({"message": {"ack": {"status": "ACK"}}})
    except Exception as e:
        return api_response({"message": {"ack": {"status": "NACK"}}}, status=500)

@csrf_exempt
def select(request):
    try:
        data = json.loads(request.body)
        log_request_response("SELECT", "REQ IN (BAP -> BPP)", data)
        on_select_payload = {
            "context": {**data['context'], "action": "on_select"},
            "message": {
                "order": {
                    "provider": data['message']['order']['provider'],
                    "items": data['message']['order']['items'],
                    "xinput": {"form": {"url": "http://localhost:8000/api/bpp/forms/loan-app", "mime_type": "text/html", "resubmit": False}, "required": True}
                }
            }
        }
        threading.Thread(target=background_callback, args=(f"{data['context']['bap_uri']}/api/bap/on_select", on_select_payload, "ON_SELECT")).start()
        return api_response({"message": {"ack": {"status": "ACK"}}})
    except Exception as e:
        return api_response({"message": {"ack": {"status": "NACK"}}}, status=500)

@csrf_exempt
def init(request):
    try:
        data = json.loads(request.body)
        log_request_response("INIT", "REQ IN (BAP -> BPP)", data)
        on_init_payload = {
            "context": {**data['context'], "action": "on_init"},
            "message": {
                "order": {
                    "provider": {"id": "mock-lender-001"},
                    "items": [{"id": "item-personal-loan-001"}],
                    "quote": {"price": {"currency": "INR", "value": "500000"}, "breakup": [{"title": "Principal", "price": {"currency": "INR", "value": "500000"}}]}
                }
            }
        }
        threading.Thread(target=background_callback, args=(f"{data['context']['bap_uri']}/api/bap/on_init", on_init_payload, "ON_INIT")).start()
        return api_response({"message": {"ack": {"status": "ACK"}}})
    except Exception as e:
        return api_response({"message": {"ack": {"status": "NACK"}}}, status=500)

@csrf_exempt
def confirm(request):
    try:
        data = json.loads(request.body)
        log_request_response("CONFIRM", "REQ IN (BAP -> BPP)", data)
        on_confirm_payload = {
            "context": {**data['context'], "action": "on_confirm"},
            "message": {
                "order": {
                    "id": str(uuid.uuid4()),
                    "state": "COMPLETED",
                    "provider": {"id": "mock-lender-001"},
                    "items": [{"id": "item-personal-loan-001"}]
                }
            }
        }
        threading.Thread(target=background_callback, args=(f"{data['context']['bap_uri']}/api/bap/on_confirm", on_confirm_payload, "ON_CONFIRM")).start()
        return api_response({"message": {"ack": {"status": "ACK"}}})
    except Exception as e:
        return api_response({"message": {"ack": {"status": "NACK"}}}, status=500)
