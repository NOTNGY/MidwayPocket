"""Reconcile local snapshots into the static client catalog. Requires Pillow."""
import base64, html, io, json, re
from pathlib import Path
from PIL import Image
src = Path('.work')
out = Path('app/icons')
out.mkdir(parents=True, exist_ok=True)
def read(stem):
    return json.loads((src/(stem+'.json')).read_text('utf8'))
def icon(key, data, size):
    image = Image.open(data)
    image.thumbnail(size, Image.Resampling.LANCZOS)
    image.save(out/(key+'.webp'),quality=86)
def clean(text):
    text = re.sub(r'</?h1>|<br\s*/?>','\n',text or '')
    return re.sub(r'\s*\n\s*','\n',html.unescape(re.sub('<[^>]*>','',text))).strip()
chart, shop = read('chart'), read('store')
lookup = {'item_'+i['id']:i for i in read('117')}
items = chart['items']
heroes = {}
for h in read('31'):
    key=h['id']
    heroes[key]=dict(n=h['name'],en=h['englishName'],attr=h['primaryAttribute'])
    icon('h_'+key,src/'art'/('h_'+key+'.png'),(156,88))
cats=dict(zip('Attack Damage Spell Control Mobility Survival Area Economy Scaling Summon'.split(),'普攻 伤害 法术 控制 机动 生存 范围 经济 成长 召唤'.split()))
memo={}
for m in read('184'):
    key='m_'+m['id']
    memo[key]=dict(n=m['name'],en=m['englishName'],d=clean(m['description']),cat=cats[m['primaryCategory']],
                   main=m['mainHeroes'],flex=m['flexHeroes'],only=m['onlyHero'])
    icon(key,src/'art'/(key+'.png'),(76,76))
# Keep the event boots once. Exclude encounter-only items from the normal pool.
normal={v['itemId']:v for v in shop['items'] if not v.get('eventSource') and v['itemId']!='item_tranquil_boots'}
lto=[k for k,v in normal.items() if v.get('limitedOffer')]
relics=['item_'+i['id'] for i in read('117') if i['isAntique']]
direct={h['id']:h['antiques'] for h in chart['heroes']}
equipment={}
def add(k):
    if k in equipment: return
    if k=='item_soul_ring':
        icon(k,src/'art'/'soul.png',(88,68))
        equipment[k]=dict(n='灵魂之戒',en='Soul Ring',d='消耗生命值，暂时获得魔法值。',cost=805,
                          recipes=[['item_ring_of_protection','item_gauntlets','item_gauntlets']],fee=350)
        for part in equipment[k]['recipes'][0]: add(part)
        return
    v=items[k]
    icon(k,io.BytesIO(base64.b64decode(chart['icons'][v['icon']].split(',')[1])),(88,68))
    recipe=v['recipe'] or {}
    stats='   '.join((x.get('plus') or '')+str(x['value'])+' '+x['label'] for x in v['values'])
    desc=clean(v['desc'])
    if not desc or '%' in re.sub(r'[\d.]%','',desc) and re.search(r'%[a-z]',desc):
        desc=lookup.get(k,{}).get('description','')
    entry=equipment[k]=dict(n=v['name'],en=v['nameEn'],cost=v['cost'],d=desc,stats=stats,
                            recipes=recipe.get('components',[]),fee=recipe.get('cost',0))
    if k in relics:
        pool=[h for h in heroes if k in direct[h]]
        entry.update(mid=not pool,heroes=pool or lookup[k]['heroPools'])
    for parts in entry['recipes']:
        for part in parts: add(part)
for k in relics+list(normal)+['item_recipe']: add(k)
for h,v in heroes.items():
    v['gear']=[k for k,x in normal.items() if k not in lto and h in x['heroPools']]
    v['upgrades']=[[k,x[h]] for k,x in shop['limitedTimeOfferUpgrades'].items() if h in x]
payload=dict(version='7.42b',date='2026-12-12',heroes=heroes,memo=memo,items=equipment,relics=relics,lto=lto)
Path('app/data.js').write_text('const DB='+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n','utf8')
print(len(heroes),len(memo),len(equipment),len(relics),len(lto))
