"""Fetch public game art at build time only."""
import json, subprocess, concurrent.futures
from pathlib import Path
base = Path('.work')
cache = base / 'art'
cache.mkdir(exist_ok=True)
def fetch(pair):
    key,url = pair
    if url.startswith('/icons/'):
        url='https://hsetools.cn/dota2mid'+url
    assert url.startswith(('https://hsetools.cn/dota2mid/icons/','https://cdn.cloudflare.steamstatic.com/apps/dota2/'))
    path=cache/(key+'.png')
    if path.exists() and path.stat().st_size>100: return
    for host in ('cdn.cloudflare.steamstatic.com','shared.fastly.steamstatic.com'):
        result=subprocess.run(['curl.exe','-fsL','--max-time','22','--retry','1',url.replace('cdn.cloudflare.steamstatic.com',host),'-o',str(path)])
        if not result.returncode and path.read_bytes().startswith((b'\x89PNG',b'RIFF')): return
    print('Missing',key,url,flush=True)
jobs=[('m_'+x['id'],x['iconUrl']) for x in json.loads((base/'184.json').read_text('utf8'))]
jobs += [('h_'+x['id'],x['portraitUrl']) for x in json.loads((base/'31.json').read_text('utf8'))]
with concurrent.futures.ThreadPoolExecutor(6) as pool:
    list(pool.map(fetch,jobs))
