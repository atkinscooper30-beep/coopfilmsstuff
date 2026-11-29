#!/usr/bin/env python3
"""Owner-only local review UI. No public admin endpoint or browser credentials."""
from __future__ import annotations
import argparse
import json
import mimetypes
import secrets
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import urlparse

from curation import ROOT, DEFAULT_CONFIG, atomic_json, publish, read_json, validate_override

PAGE = r'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Coopfilmsstuff · Local review</title>
<style>:root{color-scheme:dark;font:16px system-ui;background:#111;color:#eee}*{box-sizing:border-box}body{margin:0}header{padding:28px 5vw;border-bottom:1px solid #333;position:sticky;top:0;background:#111e;z-index:1;backdrop-filter:blur(20px)}h1{font-size:24px;margin:0 0 10px}p{color:#bbb;max-width:75ch;line-height:1.5}button,select,input{font:inherit;border:1px solid #555;background:#202020;color:#fff;border-radius:4px;padding:9px}button{cursor:pointer}button:hover,button:focus-visible{border-color:#ff5960}button:disabled{opacity:.5}button.primary{background:#ff5960;color:#101010;border:0}#toolbar{display:flex;gap:12px;align-items:center;flex-wrap:wrap}#status{min-height:1.5em;color:#ff5960}main{padding:24px 5vw;display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:24px}.card{border:1px solid #333;border-radius:8px;overflow:hidden;background:#171717}.image{width:100%;height:260px;object-fit:contain;background:#0b0b0b}.body{padding:18px}.body h2{font-size:18px;margin:0 0 10px}.body p{font-size:14px}.actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.actions button{font-size:14px}.fields{display:grid;grid-template-columns:1fr 1fr;gap:10px}.fields label{display:grid;gap:5px;font-size:13px;color:#bbb}.fields input,.fields select{width:100%;min-width:0;font-size:14px}.badge{color:#ff5960}a{color:#ff5960}details{margin:16px 0;font-size:14px}summary{cursor:pointer}dialog{background:#171717;color:#eee}footer{padding:20px 5vw;border-top:1px solid #333;font-size:14px;color:#aaa}</style>
<header><h1>COOPFILMSSTUFF <span style="font-weight:400;color:#a3a3a3">/ local curation</span></h1><p>Review every image, including carousel frames. Changes are saved to your local overrides file. Publish locally to rebuild the portfolio, then commit and push the result to update the live site.</p><div id="toolbar"><label>Show <select id="filter"><option value="all">All work</option><option value="auto">Automatic selection</option><option value="approved">Approved</option><option value="rejected">Removed</option><option value="pinned">Pinned</option></select></label><button id="publish" class="primary">Publish locally</button><button id="reload">Reload catalog</button></div><p role="status" id="status"></p></header><main id="grid"></main><footer>This reviewer runs only on your computer. It does not connect your browser to Instagram or store API credentials. AI scores are subjective editorial estimates; you have the final say.</footer>
<script>
const token='__TOKEN__';let state;const $=id=>document.getElementById(id);const note=message=>$('status').textContent=message;
const el=(tag,props={},children=[])=>{const n=document.createElement(tag);for(const[k,v]of Object.entries(props)){if(k==='text')n.textContent=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,v)}children.forEach(c=>n.append(c));return n};
async function call(path,body){const response=await fetch(path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-Review-Token':token},...(body?{body:JSON.stringify(body)}:{})});const data=await response.json();if(!response.ok)throw Error(data.error||'Request failed');return data}
async function load(){try{state=await call('/api/catalog');render();note(state.catalog.items.length?`${state.catalog.items.length} catalog assets. Overrides are saved locally.`:'No catalog yet. Run the Instagram sync after adding your credentials, then reload.')}catch(e){note(e.message)}}
async function save(id,patch,replace=false){const old=state.overrides[id]||{};const value=replace?patch:{...old,...patch};try{await call('/api/overrides',{id,override:value});state.overrides[id]=value;render();note('Override saved. Publish locally when your selection is ready.')}catch(e){note(e.message)}}
function render(){const grid=$('grid');grid.replaceChildren();const filter=$('filter').value;for(const item of state.catalog.items){const o=state.overrides[item.id]||{};const status=o.status||item.status||'auto';if(filter==='pinned'&&!o.pinned)continue;if(!['all','pinned'].includes(filter)&&status!==filter)continue;const body=el('div',{class:'body'});body.append(el('h2',{text:o.title||item.title}),el('div',{class:'badge',text:`${item.type==='video'?'Manual video review':`${o.score??item.score}/100`} · ${o.pinned?'pinned · ':''}${status}`}));body.append(el('p',{text:item.reason||'No analysis available.'}));const actions=el('div',{class:'actions'});actions.append(el('button',{text:'Approve',onclick:()=>save(item.id,{status:'approved'})}),el('button',{text:'Remove',onclick:()=>save(item.id,{status:'rejected',pinned:false})}),el('button',{text:o.pinned?'Unpin':'Pin',onclick:()=>save(item.id,{pinned:!o.pinned,...(!o.pinned?{status:'approved'}:{})})}),el('button',{text:'Let AI choose',onclick:()=>save(item.id,{status:'auto',pinned:false},true)}));body.append(actions);const fields=el('div',{class:'fields'});const score=el('input',{type:'number',min:'0',max:'100',step:'.1',value:o.score??item.score??0,'aria-label':'Score override'});const category=el('select',{'aria-label':'Category override'});for(const c of ['sports','portraits','events','videography','graphic-design'])category.append(el('option',{value:c,text:c}));category.value=o.category||item.category;const title=el('input',{value:o.title||item.title,maxlength:'500','aria-label':'Title override'});const alt=el('input',{value:o.alt||item.alt,maxlength:'500','aria-label':'Alt text override'});fields.append(el('label',{text:'Score / 100'},[score]),el('label',{text:'Category'},[category]),el('label',{text:'Title'},[title]),el('label',{text:'Alt text'},[alt]));body.append(fields,el('button',{text:'Save details',style:'margin-top:12px',onclick:()=>{const number=Number(score.value);if(!score.value||!Number.isFinite(number)||number<0||number>100){note('Enter a score from 0 to 100.');return}save(item.id,{score:number,category:category.value,title:title.value,alt:alt.value})}}));if(item.scores){const details=el('details',{},[el('summary',{text:'Scoring breakdown'})]);for(const[k,v]of Object.entries(item.scores))details.append(el('p',{text:`${k}: ${v}/100`}));body.append(details)}if(item.permalink)body.append(el('p',{},[el('a',{href:item.permalink,target:'_blank',rel:'noopener noreferrer',text:'View original on Instagram'})]));const card=el('article',{class:'card'});if(item.type!=='video'){const img=el('img',{class:'image',src:'/asset/'+encodeURIComponent(item.id),alt:item.alt,loading:'lazy'});img.addEventListener('error',()=>img.replaceWith(el('p',{text:'Original is not cached locally. Run sync to preview this image.',style:'padding:20px'})));card.append(img)}card.append(body);grid.append(card)}}
$('filter').addEventListener('change',render);$('reload').addEventListener('click',load);$('publish').addEventListener('click',async()=>{const button=$('publish');button.disabled=true;note('Preparing optimized images…');try{const result=await call('/api/publish',{});note(`Published ${result.count} assets locally. Commit and push your changes to update the live website.`)}catch(e){note(e.message)}finally{button.disabled=false}});load();
</script></html>'''


def handler_class(root, port, token):
    allowed_host = f'127.0.0.1:{port}'

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass  # Never log request bodies or query strings.

        def send(self, code, body, content_type='application/json'):
            encoded = body if isinstance(body, bytes) else json.dumps(body).encode()
            self.send_response(code)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', str(len(encoded)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Content-Security-Policy', "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
            self.end_headers()
            self.wfile.write(encoded)

        def trusted_host(self):
            if self.headers.get('Host') != allowed_host:
                self.send(403, {'error': 'Use the printed loopback URL'})
                return False
            return True

        def do_GET(self):
            if not self.trusted_host():
                return
            path = urlparse(self.path).path
            if path == '/':
                self.send(200, PAGE.replace('__TOKEN__', token).encode(), 'text/html; charset=utf-8')
            elif path == '/api/catalog':
                self.send(200, {'catalog': read_json(root / 'data/catalog.json', {'items': []}),
                                'overrides': read_json(root / 'data/overrides.json', {}),
                                'config': read_json(root / 'data/curation.json', DEFAULT_CONFIG)})
            elif path.startswith('/asset/'):
                media_id = path.removeprefix('/asset/')
                items = read_json(root / 'data/catalog.json', {'items': []})['items']
                item = next((entry for entry in items if entry['id'] == media_id), None)
                source = (root / item.get('sourceFile', '')).resolve() if item else None
                cache = (root / '.cache/instagram').resolve()
                if not source or not source.is_relative_to(cache) or not source.is_file():
                    self.send(404, {'error': 'Source image not cached; run sync locally'})
                else:
                    self.send(200, source.read_bytes(), mimetypes.guess_type(source)[0] or 'image/jpeg')
            else:
                self.send(404, {'error': 'Not found'})

        def do_POST(self):
            if not self.trusted_host():
                return
            if (self.headers.get('Origin') != 'http://' + allowed_host or
                    not secrets.compare_digest(self.headers.get('X-Review-Token', ''), token)):
                self.send(403, {'error': 'Review requests must originate from this local reviewer'})
                return
            try:
                length = int(self.headers.get('Content-Length', 0))
                if not 0 < length <= 8192:
                    raise ValueError('Invalid request size')
                body = json.loads(self.rfile.read(length))
                if self.path == '/api/overrides':
                    items = read_json(root / 'data/catalog.json', {'items': []})['items']
                    if body.get('id') not in {item['id'] for item in items}:
                        raise ValueError('Unknown image')
                    override = validate_override(body.get('override'))
                    overrides = read_json(root / 'data/overrides.json', {})
                    overrides[body['id']] = override
                    atomic_json(root / 'data/overrides.json', overrides)
                    self.send(200, {'saved': True})
                elif self.path == '/api/publish':
                    result = publish(read_json(root / 'data/catalog.json', {'items': []}),
                                     read_json(root / 'data/overrides.json', {}),
                                     read_json(root / 'data/curation.json', DEFAULT_CONFIG), root)
                    self.send(200, {'count': len(result['items'])})
                else:
                    self.send(404, {'error': 'Not found'})
            except (ValueError, TypeError, KeyError):
                self.send(400, {'error': 'Invalid request; check the score, category and text fields'})
            except FileNotFoundError:
                self.send(409, {'error': 'Original images are missing. Run sync locally before publishing.'})
            except Exception:
                self.send(500, {'error': 'Local operation failed; existing portfolio index was preserved where possible'})
    return Handler


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8765)
    args = parser.parse_args()
    server = HTTPServer(('127.0.0.1', args.port), handler_class(ROOT, args.port, secrets.token_urlsafe(32)))
    print(f'Local reviewer: http://127.0.0.1:{args.port} — Ctrl+C to stop', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()
