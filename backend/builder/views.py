import json
from django.http import JsonResponse, HttpResponseNotAllowed
from django.views.decorators.csrf import csrf_exempt
from django.shortcuts import get_object_or_404
from .models import Flow, Node, Edge

def serialize_flow(flow: Flow):
    return {
        "id": flow.id,
        "name": flow.name,
        "nodes": [{
            "id": n.id, "type": n.type, "data": n.data, "position": n.position
        } for n in flow.nodes.all()],
        "edges": [{
            "id": e.id, "source": e.source_id, "target": e.target_id, "condition": e.condition
        } for e in flow.edges.all()],
    }

@csrf_exempt
def flows(request):
    if request.method == 'POST':
        payload = json.loads(request.body or '{}')
        flow = Flow.objects.create(name=payload.get('name','flow'))
        return JsonResponse(serialize_flow(flow))
    if request.method == 'GET':
        return JsonResponse([serialize_flow(f) for f in Flow.objects.all()], safe=False)
    return HttpResponseNotAllowed(['GET','POST'])

def flow_by_name(request, name):
    flow = Flow.objects.filter(name=name).first()
    if not flow: 
        flow = Flow.objects.create(name=name)
    return JsonResponse(serialize_flow(flow))

@csrf_exempt
def flow_detail(request, flow_id):
    flow = get_object_or_404(Flow, pk=flow_id)
    if request.method == 'GET':
        return JsonResponse(serialize_flow(flow))
    if request.method == 'PUT':
        payload = json.loads(request.body or '{}')
        # (Optional) Validate payload here
        return JsonResponse(serialize_flow(flow))
    return HttpResponseNotAllowed(['GET','PUT'])

@csrf_exempt
def nodes(request, flow_id):
    flow = get_object_or_404(Flow, pk=flow_id)
    if request.method == 'POST':
        payload = json.loads(request.body or '{}')
        node = Node.objects.create(flow=flow, type=payload.get('type','send_message'), data=payload.get('data', {}), position=payload.get('position', {"x":0,"y":0}))
        return JsonResponse({"id": node.id, "type": node.type, "data": node.data, "position": node.position})
    return HttpResponseNotAllowed(['POST'])

@csrf_exempt
def node_detail(request, flow_id, node_id):
    flow = get_object_or_404(Flow, pk=flow_id)
    node = get_object_or_404(Node, pk=node_id, flow=flow)
    if request.method == 'PUT':
        payload = json.loads(request.body or '{}')
        if 'data' in payload:
            node.data = payload['data']
        if 'position' in payload:
            node.position = payload['position']
        if 'type' in payload:
            node.type = payload['type']
        node.save()
        return JsonResponse({"id": node.id, "type": node.type, "data": node.data, "position": node.position})
    if request.method == 'DELETE':
        node.delete()
        return JsonResponse({"ok": True})
    return HttpResponseNotAllowed(['PUT','DELETE'])

@csrf_exempt
def edges(request, flow_id):
    flow = get_object_or_404(Flow, pk=flow_id)
    if request.method == 'POST':
        payload = json.loads(request.body or '{}')
        source = get_object_or_404(Node, pk=payload.get('source'), flow=flow)
        target = get_object_or_404(Node, pk=payload.get('target'), flow=flow)
        edge = Edge.objects.create(flow=flow, source=source, target=target, condition=payload.get('condition',''))
        return JsonResponse({"id": edge.id, "source": edge.source_id, "target": edge.target_id, "condition": edge.condition})
    return HttpResponseNotAllowed(['POST'])

@csrf_exempt
def edge_detail(request, flow_id, edge_id):
    flow = get_object_or_404(Flow, pk=flow_id)
    edge = get_object_or_404(Edge, pk=edge_id, flow=flow)
    if request.method == 'PUT':
        payload = json.loads(request.body or '{}')
        if 'condition' in payload:
            edge.condition = payload['condition']
            edge.save()
        return JsonResponse({"id": edge.id, "source": edge.source_id, "target": edge.target_id, "condition": edge.condition})
    if request.method == 'DELETE':
        edge.delete()
        return JsonResponse({"ok": True})
    return HttpResponseNotAllowed(['PUT','DELETE'])

@csrf_exempt
def play_flow(request, flow_id):
    flow = get_object_or_404(Flow, pk=flow_id)
    payload = json.loads(request.body or '{}')
    context = payload.get('input', {})
    steps = []
    # Find start
    start = flow.nodes.filter(type='start').first()
    if not start:
        return JsonResponse({"steps": ["No start node. Add a 'start' node." ]})
    cur = start
    visited = set()
    # naive safety to avoid infinite loops
    for _ in range(100):
        steps.append(f"→ {cur.data.get('label', cur.type)}")
        # Handle behavior
        if cur.type == 'send_message':
            msg = cur.data.get('message','')
            steps.append(f"Bot: {msg}")
        elif cur.type == 'request_input':
            var = cur.data.get('var','answer')
            prompt = cur.data.get('prompt','')
            steps.append(f"Bot asks: {prompt}  (stores in '{var}')")
            if var not in context:
                context[var] = f'sample_{var}'
                steps.append(f"[auto-filled] {var} = {context[var]}")
        elif cur.type == 'choice':
            opts = cur.data.get('options', [])
            choice = opts[0] if opts else ''
            context['option'] = choice
            steps.append(f"User chose: {choice}")
        elif cur.type == 'json_api':
            url = cur.data.get('url','')
            steps.append(f"API call to {url} (mocked)")
            context['api_ok'] = True
        elif cur.type == 'script':
            # Dangerous to exec; simulate
            steps.append("Script executed (mocked)")
            context['script_ok'] = True
        # Move to next by condition
        out_edges = list(flow.edges.filter(source=cur))
        if not out_edges:
            steps.append("End.")
            break
        # pick first that matches condition
        nxt = None
        for e in out_edges:
            cond = e.condition.strip()
            if not cond:
                nxt = e.target
                break
            # VERY SAFE mini-eval: allow expressions like input.option == 'Clock-In'
            env = {'input': context}
            try:
                if eval(cond, {"__builtins__": {}}, env):
                    nxt = e.target
                    break
            except Exception:
                pass
        if not nxt:
            nxt = out_edges[0].target
        if nxt.id in visited:
            steps.append("Loop detected. Stopping.")
            break
        visited.add(cur.id)
        cur = nxt
    return JsonResponse({"steps": steps, "context": context})