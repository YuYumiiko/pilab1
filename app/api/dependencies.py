from __future__ import annotations

from collections.abc import Generator

from fastapi import Depends
from sqlalchemy.orm import Session

from app.domain.repositories import ITodoRepository
from app.domain.services import TodoService
from app.infrastructure.database import get_session
from app.infrastructure.repository import SqlAlchemyTodoRepo


async def get_repository(session: Session = Depends(get_session)) -> ITodoRepository:
    return SqlAlchemyTodoRepo(session)

async def get_service(repository: ITodoRepository = Depends(get_repository)) -> TodoService:
    return TodoService(repository)