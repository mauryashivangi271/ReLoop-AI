"""Initialize a portfolio-only catalog from bundled, matching images."""
import json, os, shutil
from pathlib import Path
from secrets import token_urlsafe


def seed(data):
    from app.database import SessionLocal
    from app.models.user import User
    from app.models.product import Product
    from app.utils.security import hash_password
    data = Path(data)
    bundle = Path(__file__).resolve().parent / 'catalog_photos'
    rows = json.loads((bundle / 'manifest.json').read_text(encoding='utf-8'))
    base = (os.environ.get('PUBLIC_BASE_URL') or os.environ.get('RENDER_EXTERNAL_URL') or 'http://localhost:10000').rstrip('/')
    if not base.startswith(('https://','http://')):
        raise RuntimeError('Invalid public URL')
    uploads = data / 'uploads'
    uploads.mkdir(parents=True, exist_ok=True)
    for row in rows:
        name = row['file']
        if Path(name).name != name or not name.endswith('.jpg'):
            raise RuntimeError('Invalid catalog image name')
        dest = uploads / name
        if not dest.exists():
            shutil.copyfile(bundle / name, dest)
    with SessionLocal() as db:
        seller = db.query(User).filter_by(email='catalog-seller@example.invalid').first()
        if not seller:
            seller = User(name='ReLoop Demo Catalog', email='catalog-seller@example.invalid', password_hash=hash_password(token_urlsafe(48)), role='user')
            db.add(seller); db.flush()
        for row in rows:
            item = row['product']
            image = base + '/uploads/' + row['file']
            existing = db.query(Product).filter_by(seller_id=seller.id, name=item['name']).first()
            if existing:
                # Only update the demo image; never reactivate sold or removed rows.
                existing.image = image
            else:
                db.add(Product(**item, seller_id=seller.id, status='available', image=image))
        db.commit()
    print('Bundled photo catalog ready:', len(rows), flush=True)
