import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from starlette.middleware.cors import CORSMiddleware
from starlette.staticfiles import StaticFiles

from app.api.routes import router as system_router
from app.api.routes_tasks import router as tasks_router
from app.api import dependencies
from app.api.exceptions import domain_value_error_handler, not_found_error_handler
from app.config import settings
from app.domain.exceptions import TodoNotFoundError
from app.infrastructure.database import engine, init_db


#Логирование
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("todo")

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield
    await engine.dispose()

#Приложение
app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

#Middleware для логирования запросов
@app.middleware("http")
async def log_requests(request: Request, call_next):
    logger.info("→ %s %s", request.method, request.url.path)
    response = await call_next(request)
    logger.info(
        "← %s %s → %d",
        request.method,
        request.url.path,
        response.status_code,
    )
    return response

#Обработчик исключений
app.add_exception_handler(TodoNotFoundError, not_found_error_handler)
app.add_exception_handler(ValueError, domain_value_error_handler)

#Подключаем роутеры
app.include_router(system_router)
app.include_router(tasks_router)

app.mount("/", StaticFiles(directory="client", html=True), name="static")
