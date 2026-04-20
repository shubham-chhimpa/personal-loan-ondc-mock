from django.http import JsonResponse

def api_response(res_data=None, res_message="", res_code=1000, status=200):
    """
    Standardized API Response block for the entire platform.
    """
    return JsonResponse({
        "res_data": res_data if res_data is not None else {},
        "res_message": res_message,
        "res_code": res_code
    }, status=status)

def send_200(res_data=None, res_message="Success", res_code=1000):
    return api_response(res_data, res_message, res_code, status=200)

def send_201(res_data=None, res_message="Created Successfully", res_code=1001):
    return api_response(res_data, res_message, res_code, status=201)

def send_400(res_message="Bad Request", res_code=2000, res_data=None):
    return api_response(res_data, res_message, res_code, status=400)

def send_401(res_message="Unauthorized", res_code=3000, res_data=None):
    return api_response(res_data, res_message, res_code, status=401)

def send_404(res_message="Not Found", res_code=2001, res_data=None):
    return api_response(res_data, res_message, res_code, status=404)

def send_500(res_message="Internal Server Error", res_code=4000, res_data=None):
    return api_response(res_data, res_message, res_code, status=500)
