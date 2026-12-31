from django.db import models


class ChatConversation(models.Model):
    """One visitor's chat. The uid comes from the visitor's browser; no IP address or account is stored."""

    uid = models.UUIDField(unique=True)
    first_page = models.CharField(max_length=200, blank=True)
    started_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f'Chat {str(self.uid)[:8]}'


class ChatMessage(models.Model):
    ROLES = [('user', 'Visitor'), ('assistant', 'Assistant')]

    conversation = models.ForeignKey(ChatConversation, on_delete=models.CASCADE, related_name='messages')
    role = models.CharField(max_length=10, choices=ROLES)
    content = models.TextField()
    open_path = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at', 'pk']

    def __str__(self):
        return f'{self.role}: {self.content[:40]}'
