"""Single-service ASGI gateway for API, uploads and React SPA."""
import os
from pathlib import Path
from secrets import token_urlsafe

from starlette.staticfiles import StaticFiles
from starlette.responses import FileResponse
from starlette.exceptions import HTTPException

base = Path(__file__).resolve().parent
data = Path(os.environ.get('RELOOP_DATA_DIR', '/data')).resolve()
data.mkdir(parents=True, exist_ok=True)
(data / 'uploads').mkdir(exist_ok=True)
link = base / 'uploads'
if not link.exists():
    link.symlink_to(data / 'uploads', target_is_directory=True)
if link.resolve() != (data / 'uploads').resolve():
    raise RuntimeError('Unexpected upload storage path')
if len(os.environ.get('SECRET_KEY', '')) < 32:
    raise RuntimeError('Set a random SECRET_KEY of at least 32 characters in hosting settings')
os.chdir(data)
from app.main import app as api
from app.database import Base, engine
from app.models.user import User
from app.models.product import Product
Base.metadata.create_all(bind=engine)
if os.environ.get('RELOOP_SEED_DEMO', '1') == '1':
    from cloud_seed import seed
    seed(data)

web = Path('/app/web')
static = StaticFiles(directory=web, html=True)
SPA = {'/', '/login','/register','/sell','/cart','/checkout','/orders','/analytics','/workspace','/account','/activity','/my-listings','/admin'}

async def app(scope, receive, send):
    if scope['type'] != 'http':
        return await api(scope, receive, send)
    path = scope['path']
    if path == '/api' or path.startswith('/api/'):
        new = dict(scope)
        new['path'] = path[4:] or '/'
        new['raw_path'] = new['path'].encode('utf-8')
        return await api(new, receive, send)
    if path == '/health' or path.startswith('/uploads/') or path in ('/docs','/redoc','/openapi.json'):
        return await api(scope, receive, send)
    if scope['method'] in ('GET','HEAD') and path.rstrip('/') in {p.rstrip('/') for p in SPA}:
        return await FileResponse(web / 'index.html')(scope, receive, send)
    try:
        return await static(scope, receive, send)
    except HTTPException as exc:
        from starlette.responses import PlainTextResponse
        return await PlainTextResponse('Not found', status_code=exc.status_code)(scope, receive, send)
