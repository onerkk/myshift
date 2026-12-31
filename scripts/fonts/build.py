#!/usr/bin/env python3
"""Builds the app's own type (all SIL Open Font Licence 1.1):
  serif-core / serif-more   Noto Serif CJK TC Bold, cut to the characters the interface, the places, the animals and the towns use
  serif-wild                the same face: every further character in the Chinese names of the 3,000 species most often seen in Taiwan
                            (scripts/fonts/species.txt, from iNaturalist species_counts, place 7887); the phone fetches it when a name needs it
  figures                   Fraunces (optical size + weight), Latin letters and figures for large titles and numbers
  num                       Figtree (weight), Latin letters and figures for everything else
usage: python3 build.py NotoSerifCJK-Bold.ttc fraunces-latin-opsz-normal.woff2 figtree-latin-wght-normal.woff2
scripts/fonts/extra.txt: characters that scripts/preview/type-check.py found on screen and missing here (always read)."""
import json,re,glob,os,sys
from fontTools import subset
from fontTools.varLib import instancer
from fontTools.ttLib import TTFont
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));os.chdir(R)
V='485'
han=lambda t:{c for c in t if '\u3400'<=c<='\u9fff'}
def ui(files=None):
    s=set()
    for f in files or sorted(glob.glob('v4/*.js')+glob.glob('radar/*.js')):
        t=open(f,encoding='utf8').read();t=re.sub(r'/\*[\s\S]*?\*/','',t);t=re.sub(r'(^|\s)//.*','',t);s|=han(t)
    return s
CORE=ui()|han('甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥初一二三四五六七八九十廿卅正冬臘閏月立春雨水驚蟄春分清明穀雨立夏小滿芒種夏至小暑大暑立秋處暑白露秋分寒露霜降立冬小雪大雪冬至小寒大寒元旦除夕國慶紀念日補假連假端午中秋重陽跨年夜萬聖節平安情人教師勞動兒童婦女植樹青年母親父親軍人光復行憲')
if os.path.exists('scripts/fonts/extra.txt'): CORE|=han(open('scripts/fonts/extra.txt',encoding='utf8').read())
MORE=(han(json.dumps(json.load(open('images/scene/index.json')),ensure_ascii=False))|han(json.dumps(json.load(open('wild/index.json')),ensure_ascii=False))|(han(open('wx-index.json',encoding='utf8').read()) if os.path.exists('wx-index.json') else set()))-CORE
ADMIN=ui(['admin/views.js','admin/admin.js'])-CORE-MORE # headings of the admin site only: its own small file, the app never loads it
WILD=han(open('scripts/fonts/species.txt',encoding='utf8').read())-CORE-MORE-ADMIN
MARK='，。、：；！？（）「」『』《》〈〉・—…～　％／＋－×÷→←↑↓〇○●'
def opt(**k):
    o=subset.Options();o.flavor='woff2';o.hinting=False;o.notdef_outline=True;o.name_IDs=[0,1,2,13,14]
    for a,b in k.items(): setattr(o,a,b)
    return o
def serif(chars,out):
    o=opt(font_number=3,layout_features=['kern','palt']);f=subset.load_font(sys.argv[1],o);s=subset.Subsetter(o);s.populate(text=''.join(sorted(chars)));s.subset(f);subset.save_font(f,out,o);print(out,len(chars),os.path.getsize(out)//1024,'KB')
def rng(chars):
    q=sorted(map(ord,chars));o=[];a=b=q[0]
    for v in q[1:]+[None]:
        if v is not None and v==b+1: b=v;continue
        o.append(f'U+{a:X}' if a==b else f'U+{a:X}-{b:X}');a=b=v
    return ','.join(o)
LAT=''.join(map(chr,range(0x20,0x7f)))+'°·–—−×’‘“”…±àáèéêìíòóùúÀÉ′″½¼¾€£¥'
def latin(src,out,axes):
    f=TTFont(src);f=instancer.instantiateVariableFont(f,axes) if axes else f;f.save('/tmp/_f.ttf');o=opt(layout_features=['kern','tnum','pnum','lnum','ccmp','rvrn']);f=subset.load_font('/tmp/_f.ttf',o);s=subset.Subsetter(o);s.populate(text=LAT);s.subset(f);subset.save_font(f,out,o);print(out,os.path.getsize(out)//1024,'KB')
os.makedirs('fonts',exist_ok=True)
serif(CORE|set(MARK),'fonts/serif-core.woff2');serif(MORE,'fonts/serif-more.woff2');serif(WILD,'fonts/serif-wild.woff2');serif(ADMIN,'fonts/serif-admin.woff2')
latin(sys.argv[2],'fonts/figures.woff2',{'wght':(400,700)});latin(sys.argv[3],'fonts/num.woff2',{'wght':(400,800)})
css=f'''/* made by scripts/fonts/build.py · V={V} */
@font-face{{font-family:"MS Serif TC";font-weight:400 900;font-display:swap;src:url(../fonts/serif-core.woff2?v={V}) format("woff2");unicode-range:{rng(CORE|set(MARK))}}}
@font-face{{font-family:"MS Serif TC";font-weight:400 900;font-display:swap;src:url(../fonts/serif-more.woff2?v={V}) format("woff2");unicode-range:{rng(MORE)}}}
@font-face{{font-family:"MS Serif TC";font-weight:400 900;font-display:swap;src:url(../fonts/serif-wild.woff2?v={V}) format("woff2");unicode-range:{rng(WILD)}}}
@font-face{{font-family:"MS Serif TC";font-weight:400 900;font-display:swap;src:url(../fonts/serif-admin.woff2?v={V}) format("woff2");unicode-range:{rng(ADMIN)}}}
@font-face{{font-family:"MS Figures";font-weight:400 700;font-display:swap;src:url(../fonts/figures.woff2?v={V}) format("woff2")}}
@font-face{{font-family:"MS Num";font-weight:400 800;font-display:swap;src:url(../fonts/num.woff2?v={V}) format("woff2");unicode-range:U+20-7E,U+B0,U+B1,U+B7,U+D7,U+C0-FF,U+2013,U+2014,U+2018-201D,U+2026,U+2212}}
'''
open('v4/type.css','w').write(css);print('type.css',len(css)//1024,'KB')
