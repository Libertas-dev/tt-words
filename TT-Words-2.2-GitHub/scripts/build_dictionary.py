"""Build the static lexicon from VESUM source entries and Ukrainian Wiktionary.
No generative model or external API is used at play time.
"""
import argparse, bz2, json, re, unicodedata, xml.etree.ElementTree as ET
from pathlib import Path
from collections import Counter
from datetime import date

WORD = re.compile(r"[а-щьюяєіїґ]+(?:['’][а-щьюяєіїґ]+)*\Z")
SKIP = re.compile(r'(^|[-_])(abbr|invalid|geo|names|pharm|vulgar|dot|twisters)([-_.]|$)', re.I)
BAD_TAG = re.compile(r'(?:[:\s^])(?:bad|vulg|obsc|prop|abbr)(?:[:\s,]|$)', re.I)

def normalize(s):
    s = unicodedata.normalize('NFC', s.replace('\u0301','').replace('ʼ', '’').replace("'", '’'))
    return s if 2 <= len(s) <= 5 and WORD.fullmatch(s) else None

def read_vesum(root):
    words, blocked = set(), set()
    for p in sorted((root/'data/dict').glob('*.lst')):
        excluded = bool(SKIP.search(p.name))
        for line in p.read_text(encoding='utf-8').splitlines():
            if not line or line[0].isspace() or line.startswith('#'): continue
            data = line.split('#',1)[0].split()
            if not data: continue
            w = normalize(data[0].split('/')[0])
            if w is None: continue
            if excluded or BAD_TAG.search(' '.join(data[1:])):
                if re.search(r'vulgar|invalid', p.name) or BAD_TAG.search(' '.join(data[1:])): blocked.add(w)
                continue
            words.add(w)
    return words - blocked

UK = re.compile(r'^\s*(?:\{\{\s*(?:-?uk-?|українська|мова\s*\|\s*uk)\s*\}\}|українська)\s*$',re.I)
HEAD = re.compile(r'^\s*(={1,6})\s*(.*?)\s*\1\s*$')

def definitions(text, clean):
    active = False; lang_depth = 0; result = []
    for line in text.splitlines():
        heading = HEAD.match(line)
        if heading:
            depth, name = len(heading[1]), heading[2]
            if UK.fullmatch(name): active=True; lang_depth=depth
            elif active and depth <= lang_depth: active=False
            continue
        if UK.fullmatch(line): active=True; lang_depth=2; continue
        if not active or not re.match(r'^#(?![#*:])\s*\S',line): continue
        raw = line[1:].strip()
        if re.search(r'\{\{\s*(?:форма|словоформа|відмінок|form of|мн\.|знах\.)',raw,re.I): continue
        hint = clean(raw)
        if len(hint) >= 8 and re.search(r'[а-яіїєґ]',hint,re.I):
            result.append(hint[:350].rstrip() + ('…' if len(hint)>350 else ''))
        if len(result) == 2: break
    return result

def read_wiki(path, words):
    import mwparserfromhell
    def clean(raw):
        code = mwparserfromhell.parse(raw)
        for t in code.filter_templates(recursive=False):
            name = str(t.name).strip().lower()
            replacement = ''
            if name in {'l','link','посилання','помета','позначка','термін'} and t.has(2): replacement = str(t.get(2).value)
            try: code.replace(t,replacement)
            except ValueError: pass
        for tag in code.filter_tags(recursive=False):
            if str(tag.tag).lower() in {'ref','gallery','math'}:
                try: code.remove(tag)
                except ValueError: pass
        s=code.strip_code(normalize=True,collapse=True)
        s=re.split(r'◆|\{\{|\}\}',s)[0]
        return re.sub(r'\s+',' ',s).strip(' ;,.')
    hints={}
    with bz2.open(path,'rb') as stream:
        ctx=ET.iterparse(stream,events=('start','end'))
        _, root=next(ctx)
        for event, el in ctx:
            if event != 'end' or el.tag.rsplit('}',1)[-1] != 'page': continue
            title=el.findtext('./{*}title',''); w=normalize(title)
            if w in words and el.findtext('./{*}ns','')=='0' and el.find('./{*}redirect') is None:
                txt=el.findtext('./{*}revision/{*}text','') or ''
                ds=definitions(txt,clean)
                if ds: hints[w]='; '.join(ds)
            root.clear()
    return hints

def level(z):
    return 'easy' if z>=4.5 else 'medium' if z>=3.5 else 'hard' if z>=2.5 else 'expert'

def write_data(out, entries, mode):
    out.parent.mkdir(parents=True,exist_ok=True)
    payload={'mode':mode,'updated':str(date.today()),'entries':entries}
    out.write_text('window.TT_DATA = '+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--vesum',type=Path,required=True);p.add_argument('--wiki',type=Path,required=True);p.add_argument('--output',type=Path,default=Path('site/dictionary.js'));a=p.parse_args()
    from wordfreq import zipf_frequency
    words=read_vesum(a.vesum)
    if len(words)<1000: raise SystemExit(f'Unexpectedly small VESUM import: {len(words)}')
    hints=read_wiki(a.wiki,words)
    if len(hints)<50: raise SystemExit(f'Unexpectedly low definition coverage: {len(hints)}; inspect Wiktionary parser.')
    entries=[]
    for w in sorted(words):
        z=zipf_frequency(w.replace('’',"'"),'uk')
        entries.append({'word':w,'level':level(z),'hint':hints.get(w,''),'zipf':round(z,2)})
    counts=Counter(x['level'] for x in entries)
    if any(counts[l]<5 for l in ['easy','medium','hard','expert']): raise SystemExit(f'Insufficient level coverage: {counts}')
    write_data(a.output,entries,'full'); print(f'{len(entries)} words, {len(hints)} definitions; {dict(counts)}')
