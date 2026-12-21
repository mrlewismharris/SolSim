"""Build the named-star and sky-culture index alongside hyg-v41.bin.
Pass the HYG CSV and a directory containing the four Stellarium index.json
files named modern.json, chinese.json, norse.json, hawaiian_starlines.json.
See README for attribution and CC BY-SA 4.0 licensing.
"""
import csv,json,sys
from pathlib import Path
with open(sys.argv[1],encoding='utf-8') as file:
 rows=sorted((r for r in csv.DictReader(file) if r['id']!='0'),key=lambda r:float(r['mag']))
stars={r['proper']:i for i,r in enumerate(rows) if r['proper']}
hip={int(r['hip']):i for i,r in enumerate(rows) if r['hip']}
cultures={}
for key in ['modern','chinese','norse','hawaiian_starlines']:
 groups=json.loads((Path(sys.argv[2])/(key+'.json')).read_text(encoding='utf8'))['constellations']
 figures=[]
 for group in groups:
  names=group.get('common_name',{})
  name=(names.get('native') if key in ('modern','hawaiian_starlines') else names.get('english')) or names.get('english') or names.get('native') or group['id'].split()[-1]
  lines=[]
  for line in group.get('lines',[]):
   indices=[hip.get(i) for i in line]
   if None in indices:print('unmatched',key,name,line)
   lines.append(indices)
  if lines:figures.append([name,lines])
 cultures[key]=figures
 print(key,len(figures))
print(len(stars))
out=Path(__file__).resolve().parents[1]/'data'/'sky-data.json'
out.write_text(json.dumps(dict(stars=stars,cultures=cultures),ensure_ascii=False,separators=(',',':')),encoding='utf8')
