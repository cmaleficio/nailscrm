import json
path = r'C:\Users\Cmarffisis\CODE\nails\graphify-out\graph.json'
with open(path, 'r', encoding='utf-8') as f:
    data = json.load(f)
print('Antes:', len(data.get('nodes', [])), 'nodos,', len(data.get('edges', [])), 'aristas,', len(data.get('hyperedges', [])), 'hyperedges')
nodes_before = len(data.get('nodes', []))
edges_before = len(data.get('edges', []))
hyper_before = len(data.get('hyperedges', []))
clean_nodes = [n for n in data.get('nodes', []) if n.get('source_file') and isinstance(n.get('source_file'), str) and n['source_file'].strip() != '']
clean_edges = [e for e in data.get('edges', []) if (
    e.get('source') and isinstance(e.get('source'), str) and e['source'].strip() != '' and
    e.get('target') and isinstance(e.get('target'), str) and e['target'].strip() != '' and
    e.get('relation') and isinstance(e.get('relation'), str) and e['relation'].strip() != '' and
    e.get('confidence') and isinstance(e.get('confidence'), str) and e['confidence'].strip() != ''
)]
clean_hyperedges = [h for h in data.get('hyperedges', []) if h.get('id') and h.get('label')]
print('Después:', len(clean_nodes), 'nodos,', len(clean_edges), 'aristas,', len(clean_hyperedges), 'hyperedges')
print('Removidos - nodos:', nodes_before - len(clean_nodes), 'aristas:', edges_before - len(clean_edges), 'hyperedges:', hyper_before - len(clean_hyperedges))
data['nodes'] = clean_nodes
data['edges'] = clean_edges
data['hyperedges'] = clean_hyperedges
data['stats'] = data.get('stats', {})
data['stats']['nodes'] = len(clean_nodes)
data['stats']['edges'] = len(clean_edges)
with open(path, 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False)
print('Archivo corregido:', path)
