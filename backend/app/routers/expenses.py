import csv
from datetime import date
from decimal import Decimal
import io
import math

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.database import get_db
from app.models import Category, Expense, User
from app.schemas import ExpenseCreate, ExpenseListOut, ExpenseOut, ExpenseUpdate

router = APIRouter(prefix="/api/expenses", tags=["expenses"])


def to_expense_out(expense: Expense):
    return ExpenseOut(
        id=expense.id,
        amount=expense.amount,
        category_id=expense.category_id,
        category_name=expense.category.name,
        category_color=expense.category.color,
        expense_date=expense.expense_date,
        note=expense.note,
        created_at=expense.created_at,
        updated_at=expense.updated_at,
    )


def get_user_category(db: Session, user_id: int, category_id: int):
    category = db.scalar(
        select(Category).where(Category.id == category_id, Category.user_id == user_id)
    )
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    return category


def get_user_expense(db: Session, user_id: int, expense_id: int):
    expense = db.scalar(
        select(Expense)
        .options(joinedload(Expense.category))
        .where(Expense.id == expense_id, Expense.user_id == user_id)
    )
    if expense is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")
    return expense


def apply_filters(stmt, user_id: int, category_id, start_date, end_date, q):
    stmt = stmt.where(Expense.user_id == user_id)
    if category_id is not None:
        stmt = stmt.where(Expense.category_id == category_id)
    if start_date is not None:
        stmt = stmt.where(Expense.expense_date >= start_date)
    if end_date is not None:
        stmt = stmt.where(Expense.expense_date <= end_date)
    if q and q.strip():
        stmt = stmt.where(Expense.note.ilike(f"%{q.strip()}%"))
    return stmt


def safe_csv_text(value: str):
    if value and value[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{value}"
    return value


@router.get("", response_model=ExpenseListOut)
def list_expenses(
    category_id: int | None = Query(default=None, gt=0),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    q: str | None = Query(default=None, max_length=200),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="start_date cannot be after end_date",
        )

    count_stmt = apply_filters(
        select(func.count(Expense.id), func.coalesce(func.sum(Expense.amount), 0)),
        current_user.id,
        category_id,
        start_date,
        end_date,
        q,
    )
    total_count, filtered_total = db.execute(count_stmt).one()

    overall_total = db.scalar(
        select(func.coalesce(func.sum(Expense.amount), 0)).where(Expense.user_id == current_user.id)
    )

    total_pages = max(1, math.ceil(total_count / page_size)) if total_count > 0 else 1
    current_page = min(page, total_pages)
    offset = (current_page - 1) * page_size

    items_stmt = apply_filters(
        select(Expense).options(joinedload(Expense.category)),
        current_user.id,
        category_id,
        start_date,
        end_date,
        q,
    ).order_by(Expense.expense_date.desc(), Expense.created_at.desc(), Expense.id.desc())

    expenses = db.scalars(items_stmt.offset(offset).limit(page_size)).all()
    items = [to_expense_out(expense) for expense in expenses]

    return ExpenseListOut(
        items=items,
        total_count=total_count,
        page=current_page,
        page_size=page_size,
        total_pages=total_pages,
        filtered_total=Decimal(filtered_total).quantize(Decimal("0.01")),
        overall_total=Decimal(overall_total or 0).quantize(Decimal("0.01")),
    )


@router.get("/export")
def export_expenses_csv(
    category_id: int | None = Query(default=None, gt=0),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    q: str | None = Query(default=None, max_length=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="start_date cannot be after end_date",
        )

    stmt = apply_filters(
        select(Expense).options(joinedload(Expense.category)),
        current_user.id,
        category_id,
        start_date,
        end_date,
        q,
    ).order_by(Expense.expense_date.desc(), Expense.created_at.desc(), Expense.id.desc())

    expenses = db.scalars(stmt).all()

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Date", "Category", "Amount", "Note"])
    for expense in expenses:
        writer.writerow([
            expense.expense_date.isoformat(),
            safe_csv_text(expense.category.name),
            f"{Decimal(expense.amount):.2f}",
            safe_csv_text(expense.note),
        ])

    return Response(
        content=buffer.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="expenses.csv"'},
    )


@router.post("", response_model=ExpenseOut, status_code=status.HTTP_201_CREATED)
def create_expense(
    payload: ExpenseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = get_user_category(db, current_user.id, payload.category_id)
    expense = Expense(
        user_id=current_user.id,
        category_id=category.id,
        amount=payload.amount,
        expense_date=payload.expense_date,
        note=payload.note,
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    expense.category = category
    return to_expense_out(expense)


@router.patch("/{expense_id}", response_model=ExpenseOut)
def update_expense(
    expense_id: int,
    payload: ExpenseUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    expense = get_user_expense(db, current_user.id, expense_id)

    if payload.category_id is not None:
        category = get_user_category(db, current_user.id, payload.category_id)
        expense.category_id = category.id
        expense.category = category
    if payload.amount is not None:
        expense.amount = payload.amount
    if payload.expense_date is not None:
        expense.expense_date = payload.expense_date
    if payload.note is not None:
        expense.note = payload.note

    db.commit()
    db.refresh(expense)
    return to_expense_out(expense)


@router.delete("/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_expense(
    expense_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    expense = get_user_expense(db, current_user.id, expense_id)
    db.delete(expense)
    db.commit()
