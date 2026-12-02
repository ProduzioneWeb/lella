"""Extract published FAQ service entries; preserve source fragments and unverified destination links."""
import re,json,sys,html,datetime
from pathlib import Path
source='https://www.interno.gov.it/it/servizi/servizi-line'
raw=Path(sys.argv[1]).read_text()
records=[]
for block in raw.split('paragraph paragraph--type--faq')[1:]:
 title=re.search(r'<h3>(.*?)</h3>',block,re.S)
 fragment=re.search(r'href="#(paragraph-\d+)"',block)
 if not title or not fragment: continue
 body=re.search(r'field--name-field-body[^>]*>(.*?)</div>',block,re.S)
 desc=html.unescape(re.sub('<[^>]+>',' ',body.group(1) if body else ''))
 destinations=re.findall(r'href="(https?://[^"]+)"',body.group(1) if body else '')
 records.append(dict(title=html.unescape(re.sub('<[^>]+>','',title.group(1))).strip(),description='Ministero Interno catalog entry; detailed requirements and execution unverified. '+desc.strip()+' Published destinations (reverify before use): '+' ; '.join(destinations),sourceUrl=source+'#'+fragment.group(1),retrievedAt=datetime.datetime.now(datetime.timezone.utc).isoformat()))
if not records: raise ValueError('Catalog shape changed: no entries')
Path('data/procedures/interior.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
print('Indexed',len(records),'published Interior service entries; no exhaustiveness claim')
