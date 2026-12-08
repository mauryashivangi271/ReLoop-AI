from pathlib import Path
from uuid import uuid4
from io import BytesIO
from PIL import Image, ImageOps
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, Request
from app.utils.dependencies import get_current_user

router = APIRouter(tags=["Image Upload"])
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
MAX_SIZE = 5 * 1024 * 1024

@router.post("/upload")
async def upload_image(request: Request, file: UploadFile = File(...), user=Depends(get_current_user)):
    try:
        content = await file.read(MAX_SIZE + 1)
        if len(content) > MAX_SIZE:
            raise HTTPException(400, "Maximum image size is 5 MB")
        try:
            with Image.open(BytesIO(content)) as img:
                if img.format not in ("JPEG", "PNG", "WEBP") or img.width * img.height > 25000000:
                    raise ValueError("Invalid image")
                image = ImageOps.exif_transpose(img).convert("RGB")
                image.thumbnail((1600, 1600))
                filename = uuid4().hex + ".jpg"
                image.save(UPLOAD_DIR / filename, "JPEG", quality=90)
        except (OSError, ValueError, Image.DecompressionBombError):
            raise HTTPException(400, "Choose a valid JPG, PNG or WebP image")
        return {"image_url": str(request.url_for("uploads", path=filename))}
    finally:
        await file.close()