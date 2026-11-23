from fastapi import APIRouter

router = APIRouter()

@router.get("/health", tags=["Системные"], summary="Проверка состояния")
async def health_check() -> dict:
    return {"status": "ok"}

@router.get("/", tags=["Системные"], summary="Корневой путь")
async def root() -> dict:
    return {
        "service": "Todo List",
        "docs": "/docs",
        "health": "/health",
    }