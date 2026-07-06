from django.db import models
from django.core.serializers.json import DjangoJSONEncoder

class Flow(models.Model):
    name = models.CharField(max_length=120, unique=True)
    def __str__(self): return self.name

class Node(models.Model):
    TYPES = [
        ('start','start'),
        ('send_message','send_message'),
        ('request_input','request_input'),
        ('choice','choice'),
        ('json_api','json_api'),
        ('script','script'),
    ]
    flow = models.ForeignKey(Flow, related_name='nodes', on_delete=models.CASCADE)
    type = models.CharField(max_length=32, choices=TYPES)
    data = models.JSONField(default=dict, encoder=DjangoJSONEncoder)
    position = models.JSONField(default=dict, encoder=DjangoJSONEncoder)

class Edge(models.Model):
    flow = models.ForeignKey(Flow, related_name='edges', on_delete=models.CASCADE)
    source = models.ForeignKey(Node, related_name='out_edges', on_delete=models.CASCADE)
    target = models.ForeignKey(Node, related_name='in_edges', on_delete=models.CASCADE)
    condition = models.CharField(max_length=255, blank=True, default='')