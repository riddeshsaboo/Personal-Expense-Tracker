from datetime import date, datetime, timezone
from decimal import Decimal
import re

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Expense, MonthlyBudget, User
from app.schemas import BudgetStatusOut, BudgetUpsert

router = APIRouter(prefix="/api/budgets", tags=["budgets"])
MONTH_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


def get_month_bounds(month_str: str):
    year_str, mo_str = month_str.split("-")
    year = int(year_str)
    month = int(mo_str)
    start = date(year, month, 1)
    if month == 12:
        end = date(year + 1, 1, 1)
    else:
        end = date(year, month + 1, 1)
    return start, end


def build_budget_status(db: Session, user_id: int, month_str: str):
    start, end = get_month_bounds(month_str)
    spent_raw = db.scalar(
        select(func.coalesce(func.sum(Expense.amount), 0)).where(
            Expense.user_id == user_id,
            Expense.expense_date >= start,
            Expense.expense_date < end,
        )
    )
    spent_amount = Decimal(spent_raw or 0).quantize(Decimal("0.01"))

    budget = db.scalar(
        select(MonthlyBudget).where(
            MonthlyBudget.user_id == user_id,
            MonthlyBudget.month == month_str,
        )
    )

    if budget is None:
        return BudgetStatusOut(
            month=month_str,
            budget_amount=None,
            spent_amount=spent_amount,
            remaining_amount=None,
            percentage_used=None,
            is_over_budget=False,
            is_near_limit=False,
        )

    budget_amount = Decimal(budget.amount).quantize(Decimal("0.01"))
    remaining_amount = (budget_amount - spent_amount).quantize(Decimal("0.01"))
    percentage_used = float(round((spent_amount / budget_amount) * 100, 1))
    is_over_budget = spent_amount > budget_amount
    is_near_limit = (not is_over_budget) and (percentage_used >= 80.0)

    return BudgetStatusOut(
        month=month_str,
        budget_amount=budget_amount,
        spent_amount=spent_amount,
        remaining_amount=remaining_amount,
        percentage_used=percentage_used,
        is_over_budget=is_over_budget,
        is_near_limit=is_near_limit,
    )


@router.get("", response_model=BudgetStatusOut)
def get_budget_status(
    month: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    target_month = month or datetime.now(timezone.utc).strftime("%Y-%m")
    if not MONTH_RE.match(target_month):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Month must be in YYYY-MM format",
        )
    return build_budget_status(db, current_user.id, target_month)


@router.put("", response_model=BudgetStatusOut)
def upsert_budget(
    payload: BudgetUpsert,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    budget = db.scalar(
        select(MonthlyBudget).where(
            MonthlyBudget.user_id == current_user.id,
            MonthlyBudget.month == payload.month,
        )
    )
    if budget is None:
        budget = MonthlyBudget(
            user_id=current_user.id,
            month=payload.month,
            amount=payload.amount,
        )
        db.add(budget)
    else:
        budget.amount = payload.amount

    db.commit()
    return build_budget_status(db, current_user.id, payload.month)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def delete_budget(
    month: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not MONTH_RE.match(month):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Month must be in YYYY-MM format",
        )
    budget = db.scalar(
        select(MonthlyBudget).where(
            MonthlyBudget.user_id == current_user.id,
            MonthlyBudget.month == month,
        )
    )
    if budget is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Budget not found")
    db.delete(budget)
    db.commit()
