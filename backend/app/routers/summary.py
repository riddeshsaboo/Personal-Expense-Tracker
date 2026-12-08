from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import extract, func, select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Category, Expense, User
from app.schemas import CategorySummaryItem, MonthSummaryItem, SummaryOut

router = APIRouter(prefix="/api/summary", tags=["summary"])


@router.get("", response_model=SummaryOut)
def get_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    overall_row = db.execute(
        select(
            func.coalesce(func.sum(Expense.amount), 0),
            func.count(Expense.id),
        ).where(Expense.user_id == current_user.id)
    ).one()

    overall_total = Decimal(overall_row[0]).quantize(Decimal("0.01"))
    total_count = int(overall_row[1])

    cat_rows = db.execute(
        select(
            Category.id,
            Category.name,
            Category.color,
            func.coalesce(func.sum(Expense.amount), 0),
            func.count(Expense.id),
        )
        .join(Expense, Expense.category_id == Category.id)
        .where(Expense.user_id == current_user.id)
        .group_by(Category.id, Category.name, Category.color)
        .order_by(func.sum(Expense.amount).desc())
    ).all()

    by_category = []
    for cat_id, name, color, total, count in cat_rows:
        by_category.append(
            CategorySummaryItem(
                category_id=cat_id,
                category_name=name,
                category_color=color,
                total_amount=Decimal(total).quantize(Decimal("0.01")),
                expense_count=int(count),
            )
        )

    year_expr = extract("year", Expense.expense_date)
    month_expr = extract("month", Expense.expense_date)
    month_rows = db.execute(
        select(
            year_expr,
            month_expr,
            func.coalesce(func.sum(Expense.amount), 0),
            func.count(Expense.id),
        )
        .where(Expense.user_id == current_user.id)
        .group_by(year_expr, month_expr)
        .order_by(year_expr.desc(), month_expr.desc())
    ).all()

    by_month = []
    for yr, mo, total, count in month_rows:
        by_month.append(
            MonthSummaryItem(
                month=f"{int(yr):04d}-{int(mo):02d}",
                total_amount=Decimal(total).quantize(Decimal("0.01")),
                expense_count=int(count),
            )
        )

    return SummaryOut(
        overall_total=overall_total,
        total_count=total_count,
        by_category=by_category,
        by_month=by_month,
    )
