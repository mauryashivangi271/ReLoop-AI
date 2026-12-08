"""Add 30 clearly labeled demo listings and local images; never overwrite existing listings."""
import argparse, hashlib, json, os, sqlite3, sys, textwrap
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from io import BytesIO
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlparse
from PIL import Image, ImageDraw, ImageFont, ImageOps

GROUPS = [
 ('Electronics', ['smartphones','mobile-accessories'], [('Android Smartphone',35000),('Wireless Headphones',6500),('Digital Camera',48000),('Bluetooth Speaker',4500),('Smartwatch',8000)]),
 ('Laptops',['laptops'], [('Student Laptop',42000),('Business Notebook',65000),('Slim Laptop',55000),('Gaming Laptop',85000),('Travel Notebook',38000)]),
 ('Furniture',['furniture','home-decoration'], [('Reading Chair',9500),('Coffee Table',7000),('Wooden Desk',11000),('Side Cabinet',8500),('Bedside Table',4500)]),
 ('Fashion',['womens-bags','mens-shirts','womens-dresses','mens-shoes','womens-shoes'], [('Canvas Tote Bag',1800),('Cotton Shirt',1900),('Casual Dress',3200),('Running Shoes',5500),('Classic Handbag',4000)]),
 ('Books',[], [('Python Crash Course',2800),('Atomic Habits',900),('The Psychology of Money',700),('Clean Code',2600),('The Pragmatic Programmer',3500)]),
 ('Other',['sports-accessories','kitchen-accessories','home-decoration'], [('Yoga Mat',1500),('Badminton Racket',2500),('Table Lamp',2400),('Travel Bottle',950),('Kitchen Scale',1600)])
]
ISBN = ['9781718502703','9780735211292','9780857197689','9780132350884','9780135957059']
COLORS=['#345e54','#395c80','#986649','#766287','#a77b39']
CONDITIONS=['Excellent','Like New','Good','Excellent','Fair']

def get_bytes(url, limit=8_000_000):
    if urlparse(url).scheme != 'https': raise ValueError('HTTPS required')
    with urlopen(Request(url, headers={'User-Agent':'ReLoop-educational-demo/1.0'}),timeout=9) as r:
        data=r.read(limit+1)
    if len(data)>limit: raise ValueError('Response too large')
    return data

def fetch_catalog():
    try:
        data=json.loads(get_bytes('https://dummyjson.com/products?limit=0&select=id,title,category,thumbnail'))
        return data['products']
    except Exception as e:
        print('Online catalog unavailable; using offline illustrated demo products:',str(e)[:150])
        return []

def records(catalog):
    used=set()
    for category, sources, defaults in GROUPS:
        pool=[]
        for source in sources:
            pool.extend(p for p in catalog if p.get('category')==source and p.get('id') not in used)
        # Interleave categories when possible rather than choosing all phones or all bags.
        if len(sources)>1:
            buckets=[[p for p in pool if p['category']==s] for s in sources]
            pool=[b[i] for i in range(max(map(len,buckets),default=0)) for b in buckets if len(b)>i]
        for i,(default,original) in enumerate(defaults):
            match=pool[i] if i<len(pool) else None
            if match: used.add(match['id'])
            title=match['title'] if match else default
            url=match.get('thumbnail') if match else ('https://covers.openlibrary.org/b/isbn/'+ISBN[i]+'-L.jpg?default=false' if category=='Books' else None)
            kind='rent' if i==3 and category in ('Electronics','Laptops','Furniture','Other') else 'exchange' if i==4 else 'sell'
            price=max(50,round(original*0.025/50)*50) if kind=='rent' else round(original*[.58,.73,.49,.64,.38][i]/50)*50
            name=title[:132]+' (Demo)'
            desc=f'Illustrative demo listing for the ReLoop AI portfolio. {title}; sample condition: {CONDITIONS[i]}. '
            desc+= 'Sample daily rental rate.' if kind=='rent' else 'Sample reference value for an exchange.' if kind=='exchange' else 'Sample resale price for testing marketplace features.'
            yield dict(name=name,description=desc,category=category,condition=CONDITIONS[i],original_price=original,selling_price=price,listing_type=kind),url,i

def font(size):
    for path in [r'C:\Windows\Fonts\segoeui.ttf','DejaVuSans.ttf']:
        try: return ImageFont.truetype(path,size)
        except OSError: pass
    return ImageFont.load_default()

def illustration(item,i):
    im=Image.new('RGB',(800,800),'#f3f5ef'); d=ImageDraw.Draw(im); c=COLORS[i]; cat=item['category']
    d.ellipse((165,520,635,575),fill='#dfe4dc')
    if cat=='Books':
        d.rounded_rectangle((245,115,555,570),18,fill=c); d.rectangle((261,125,275,560),fill='#223b38'); d.rectangle((292,175,514,410),outline='#e7eadf',width=3)
        for j,line in enumerate(textwrap.wrap(item['name'].replace(' (Demo)',''),16)[:4]): d.text((403,220+j*42),line,font=font(27),anchor='mm',fill='white')
    elif cat=='Laptops':
        d.rounded_rectangle((150,150,650,490),24,fill='#263b40'); d.rounded_rectangle((167,168,633,467),12,fill=c); d.polygon([(150,490),(650,490),(725,550),(75,550)],fill='#b4c2c0'); d.rounded_rectangle((350,510,450,535),5,fill='#7f9592')
    elif cat=='Furniture':
        d.rounded_rectangle((210,145,590,380),65,fill=c); d.rounded_rectangle((170,340,630,480),30,fill=c); d.rounded_rectangle((200,450,600,515),18,fill='#947459'); d.rectangle((220,510,255,570),fill='#584a3c'); d.rectangle((545,510,580,570),fill='#584a3c')
    elif cat=='Fashion':
        d.arc((315,95,485,320),180,360,fill=c,width=22); d.rounded_rectangle((240,225,560,550),40,fill=c); d.rounded_rectangle((275,300,525,460),20,outline='#e8e5d9',width=4)
    elif cat=='Electronics':
        d.rounded_rectangle((265,105,535,565),38,fill='#24343a'); d.rounded_rectangle((280,125,520,545),25,fill=c); d.ellipse((355,215,480,340),fill='#91b8ad'); d.rounded_rectangle((360,530,440,537),3,fill='white')
    else:
        d.rounded_rectangle((235,180,565,535),35,fill=c); d.rounded_rectangle((290,140,510,205),15,outline=c,width=18); d.ellipse((345,300,455,410),fill='#e2e8d8')
    for j,line in enumerate(textwrap.wrap(item['name'].replace(' (Demo)',''),32)[:2]): d.text((400,625+j*36),line,font=font(29),anchor='mm',fill='#223d36')
    d.text((400,755),'RELOOP AI  /  DEMO ILLUSTRATION',font=font(19),anchor='mm',fill='#60796d')
    return im


def seed(data):
    from secrets import token_urlsafe
    from app.database import SessionLocal
    from app.models.user import User
    from app.models.product import Product
    from app.utils.security import hash_password
    marker=data/'.demo-seeded'
    if marker.exists(): return
    base_url=os.environ.get('PUBLIC_BASE_URL') or os.environ.get('RENDER_EXTERNAL_URL') or 'http://localhost:10000'
    if not base_url.startswith(('http://','https://')): raise RuntimeError('Invalid public base URL')
    with SessionLocal() as db:
        seller=db.query(User).filter_by(email='catalog-seller@example.invalid').first()
        if not seller:
            seller=User(name='ReLoop Demo Catalog',email='catalog-seller@example.invalid',password_hash=hash_password(token_urlsafe(48)),role='user')
            db.add(seller); db.flush()
        for item,_,i in records([]):
            name='catalog-'+hashlib.sha256(item['name'].encode()).hexdigest()[:16]+'.jpg'
            dest=data/'uploads'/name
            if not dest.exists(): illustration(item,i).save(dest,'JPEG',quality=91)
            if not db.query(Product).filter_by(name=item['name']).first():
                db.add(Product(**item,seller_id=seller.id,status='available',image=base_url.rstrip('/')+'/uploads/'+name))
        db.commit()
    marker.touch()
