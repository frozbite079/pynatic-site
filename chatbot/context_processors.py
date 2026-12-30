from django.conf import settings


def chatbot(request):
    return {'CHATBOT_NAME': settings.CHATBOT_NAME, 'CHATBOT_ENABLED': bool(settings.SARVAM_API_KEY)}
