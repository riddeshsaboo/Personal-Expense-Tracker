from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Category, Expense, User
from app.schemas import CategoryCreate, CategoryOut

router = APIRouter(prefix="/api/categories", tags=["categories"])


@router.get("", response_model=list[CategoryOut])
def list_categories(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Category, func.count(Expense.id))
        .outerjoin(Expense, Expense.category_id == Category.id)
        .where(Category.user_id == current_user.id)
        .group_by(Category.id)
        .order_by(func.lower(Category.name))
    )
    rows = db.execute(stmt).all()

    result = []
    for category, count in rows:
        result.append(
            CategoryOut(
                id=category.id,
                name=category.name,
                color=category.color,
                created_at=category.created_at,
                expense_count=count,
            )
        )
    return result


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = db.scalar(
        select(Category).where(
            Category.user_id == current_user.id,
            func.lower(Category.name) == payload.name.lower(),
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Category '{payload.name}' already exists",
        )

    category = Category(
        user_id=current_user.id,
        name=payload.name,
        color=payload.color,
    )
    db.add(category)
    db.commit()
    db.refresh(category)

    return CategoryOut(
        id=category.id,
        name=category.name,
        color=category.color,
        created_at=category.created_at,
        expense_count=0,
    )


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = db.scalar(
        select(Category).where(
            Category.id == category_id,
            Category.user_id == current_user.id,
        )
    )
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    linked_count = db.scalar(
        select(func.count(Expense.id)).where(
            Expense.category_id == category.id,
            Expense.user_id == current_user.id,
        )
    )
    if linked_count and linked_count > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete a category that still has expenses",
        )

    db.delete(category)
    db.commit()
