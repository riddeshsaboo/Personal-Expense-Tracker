from datetime import date, datetime
from decimal import Decimal
import re

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


HEX_COLOR_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
MONTH_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    @field_validator("name")
    @classmethod
    def check_name(cls, value: str) -> str:
        name = value.strip()
        if not name:
            raise ValueError("Name cannot be empty")
        return name

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def check_password_strength(cls, value: str) -> str:
        if len(value) < 8:
            raise ValueError("Password must be at least 8 characters long")
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must be at most 72 bytes")
        if not any(c.isupper() for c in value):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(c.islower() for c in value):
            raise ValueError("Password must contain at least one lowercase letter")
        if not any(c.isdigit() for c in value):
            raise ValueError("Password must contain at least one number")
        if not any(not c.isalnum() for c in value):
            raise ValueError("Password must contain at least one special character")
        return value


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    color: str = "#0d6efd"

    @field_validator("name")
    @classmethod
    def check_name(cls, value: str) -> str:
        name = value.strip()
        if not name:
            raise ValueError("Category name cannot be empty")
        return name

    @field_validator("color")
    @classmethod
    def check_color(cls, value: str) -> str:
        color = value.strip()
        if not HEX_COLOR_RE.match(color):
            raise ValueError("Color must be a 6-digit hex code like #0d6efd")
        return color.lower()


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    color: str
    created_at: datetime
    expense_count: int = 0


class ExpenseCreate(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    category_id: int = Field(gt=0)
    expense_date: date
    note: str = Field(default="", max_length=500)

    @field_validator("note")
    @classmethod
    def clean_note(cls, value: str) -> str:
        return value.strip()


class ExpenseUpdate(BaseModel):
    amount: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    category_id: int | None = Field(default=None, gt=0)
    expense_date: date | None = None
    note: str | None = Field(default=None, max_length=500)

    @field_validator("note")
    @classmethod
    def clean_note(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip()


class ExpenseOut(BaseModel):
    id: int
    amount: Decimal
    category_id: int
    category_name: str
    category_color: str
    expense_date: date
    note: str
    created_at: datetime
    updated_at: datetime


class ExpenseListOut(BaseModel):
    items: list[ExpenseOut]
    total_count: int
    page: int
    page_size: int
    total_pages: int
    filtered_total: Decimal
    overall_total: Decimal


class CategorySummaryItem(BaseModel):
    category_id: int
    category_name: str
    category_color: str
    total_amount: Decimal
    expense_count: int


class MonthSummaryItem(BaseModel):
    month: str
    total_amount: Decimal
    expense_count: int


class SummaryOut(BaseModel):
    overall_total: Decimal
    total_count: int
    by_category: list[CategorySummaryItem]
    by_month: list[MonthSummaryItem]


class BudgetUpsert(BaseModel):
    month: str
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)

    @field_validator("month")
    @classmethod
    def check_month(cls, value: str) -> str:
        month = value.strip()
        if not MONTH_RE.match(month):
            raise ValueError("Month must be in YYYY-MM format")
        return month


class BudgetStatusOut(BaseModel):
    month: str
    budget_amount: Decimal | None
    spent_amount: Decimal
    remaining_amount: Decimal | None
    percentage_used: float | None
    is_over_budget: bool
    is_near_limit: bool
