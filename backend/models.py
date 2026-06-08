import re
from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List, Any

class OrganizationOut(BaseModel):
    id: int
    name: str
    domain: str
    schema_name: str

class AdminSignup(BaseModel):
    name: str
    email: EmailStr
    password: str
    org_name: str
    org_domain: str
    
    @field_validator('password')
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if len(v) > 72:
            raise ValueError('Password must be at most 72 characters long')
        if not re.search(r"[a-zA-Z]", v):
            raise ValueError('Password must include at least one letter')
        if not re.search(r"\d", v):
            raise ValueError('Password must include at least one number')
        return v

class UserSignup(BaseModel):
    name: str
    email: EmailStr
    password: str
    org_id: int

    @field_validator('password')
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if len(v) > 72:
            raise ValueError('Password must be at most 72 characters long')
        if not re.search(r"[a-zA-Z]", v):
            raise ValueError('Password must include at least one letter')
        if not re.search(r"\d", v):
            raise ValueError('Password must include at least one number')
        return v

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str
    org_id: int
    org_name: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    name: str
    org_name: Optional[str] = None

class ChatRequest(BaseModel):
    query: str
    database_id: Optional[int] = None

class DatabaseOut(BaseModel):
    id: int
    name: str
    schema_name: str
    is_deleted: bool
    created_at: Any

class DatabaseCreate(BaseModel):
    name: str
    sql: str

class ChatResponse(BaseModel):
    query: str
    intent: str
    sql: str
    explanation: str
    data_columns: list
    data_rows: list
    table_title: Optional[str] = "Results"
    insight_summary: str
    chart_type: str
    chart_labels_col: str
    chart_data_col: str
    error: Optional[str] = None
