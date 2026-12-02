from fastapi import APIRouter

router = APIRouter()

@router.get("/health", tags=["Системные"], summary="Проверка состояния")
async def health_check() -> dict:
    return {"status": "ok"}
