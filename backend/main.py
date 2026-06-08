import os
from dotenv import load_dotenv

load_dotenv()
import re
import io
import math
from fastapi import FastAPI, HTTPException, Depends, status, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer
from typing import Dict, Any, Optional, List
from jose import JWTError, jwt

import database as db
import auth
from models import AdminSignup, UserSignup, UserLogin, Token, UserOut, OrganizationOut, ChatRequest, ChatResponse, DatabaseOut, DatabaseCreate
from agents import process_pipeline

try:
    import pandas as pd
    PANDAS_AVAILABLE = True
except ImportError:
    PANDAS_AVAILABLE = False

app = FastAPI(title="Agentic SQL Data Analyst API")

# Initialize DB on startup
@app.on_event("startup")
def startup():
    db.init_db()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        user_id: int = payload.get("id")
        role: str = payload.get("role")
        org_id: int = payload.get("org_id")
    except JWTError:
        raise credentials_exception
    
    return {"id": user_id, "email": email, "role": role, "org_id": org_id}

# --- AUTH ENDPOINTS ---

@app.post("/api/auth/admin/signup", response_model=Token)
def admin_signup(req: AdminSignup):
    conn = db.get_connection()
    cursor = conn.cursor()
    try:
        # 1. Create Organization
        schema_name = re.sub(r'[^a-zA-Z0-9]', '_', req.org_name).lower() + "_schema"
        cursor.execute(
            "INSERT INTO organizations (name, domain, schema_name) VALUES (%s, %s, %s) RETURNING id",
            (req.org_name, req.org_domain.lower(), schema_name)
        )
        org_id = cursor.fetchone()[0]
        
        # 2. Create Schema
        db.create_tenant_schema(schema_name)
        
        # 3. Create Admin User
        hashed_pw = auth.get_password_hash(req.password)
        cursor.execute(
            "INSERT INTO users (name, email, password, role, org_id) VALUES (%s, %s, %s, %s, %s)",
            (req.name, req.email.lower(), hashed_pw, "admin", org_id)
        )
        conn.commit()
        
        token = auth.create_access_token({"sub": req.email, "id": 0, "role": "admin", "org_id": org_id})
        return {"access_token": token, "token_type": "bearer", "role": "admin", "name": req.name, "org_name": req.org_name}
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=400, detail=f"Registration failed: {str(e)}")
    finally:
        conn.close()

@app.post("/api/auth/user/signup", response_model=Token)
def user_signup(req: UserSignup):
    email_domain = auth.extract_domain(req.email)
    
    conn = db.get_connection()
    cursor = conn.cursor()
    try:
        # Validate domain matches org
        cursor.execute("SELECT domain, name FROM organizations WHERE id = %s", (req.org_id,))
        org = cursor.fetchone()
        if not org:
            raise HTTPException(status_code=404, detail="Organization not found")
        
        if org[0] != email_domain:
            raise HTTPException(status_code=400, detail=f"Email domain does not match selected organization ({org[0]})")
        
        hashed_pw = auth.get_password_hash(req.password)
        cursor.execute(
            "INSERT INTO users (name, email, password, role, org_id) VALUES (%s, %s, %s, %s, %s)",
            (req.name, req.email.lower(), hashed_pw, "user", req.org_id)
        )
        conn.commit()
        
        token = auth.create_access_token({"sub": req.email, "id": 0, "role": "user", "org_id": req.org_id})
        return {"access_token": token, "token_type": "bearer", "role": "user", "name": req.name, "org_name": org[1]}
    except HTTPException:
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=400, detail=f"Signup failed: {str(e)}")
    finally:
        conn.close()

@app.post("/api/auth/login", response_model=Token)
def login(req: UserLogin):
    conn = db.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "SELECT u.password, u.role, u.org_id, u.name, o.name FROM users u JOIN organizations o ON u.org_id = o.id WHERE u.email = %s",
            (req.email.lower(),)
        )
        user = cursor.fetchone()
        if not user or not auth.verify_password(req.password, user[0]):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        token = auth.create_access_token({"sub": req.email, "id": 0, "role": user[1], "org_id": user[2]})
        return {"access_token": token, "token_type": "bearer", "role": user[1], "name": user[3], "org_name": user[4]}
    finally:
        conn.close()

@app.get("/api/orgs", response_model=List[Dict[str, Any]])
def list_orgs():
    conn = db.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, domain FROM organizations")
    rows = cursor.fetchall()
    conn.close()
    return [{"id": r[0], "name": r[1], "domain": r[2]} for r in rows]

# --- PROTECTED ENDPOINTS ---

# --- DATABASE MANAGEMENT ENDPOINTS ---

@app.get("/api/databases", response_model=List[DatabaseOut])
def list_databases(current_user: dict = Depends(get_current_user)):
    return db.get_tenant_databases(current_user["org_id"], include_deleted=False)

@app.get("/api/databases/{db_id}/schema")
def get_database_schema(db_id: int, current_user: dict = Depends(get_current_user)):
    """Returns table + column info for the sidebar schema explorer."""
    schema_name = db.get_database_schema_name(db_id)
    if not schema_name:
        raise HTTPException(status_code=404, detail="Database not found")
    tables = db.get_schema_tables(schema_name)
    return tables

@app.get("/api/admin/databases/deleted", response_model=List[DatabaseOut])
def list_deleted_databases(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can access the recycle bin")
    databases = db.get_tenant_databases(current_user["org_id"], include_deleted=True)
    return [d for d in databases if d["is_deleted"]]

@app.post("/api/admin/databases", response_model=DatabaseOut)
def create_database(req: DatabaseCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create databases")
    
    # Generate unique schema name
    schema_name = re.sub(r'[^a-zA-Z0-9]', '_', req.name).lower() + "_" + str(current_user["org_id"]) + "_" + str(int(os.getpid() + (current_user["id"] or 0))) + "_schema"
    # Create schema
    db.create_tenant_schema(schema_name)
    # Run SQL
    if req.sql:
        res = db.execute_schema_script(req.sql, schema_name)
        if not res["success"]:
            raise HTTPException(status_code=400, detail=f"Failed to initialize schema: {res['error']}")
    
    # Add to tenant_databases
    db_id = db.add_tenant_database(current_user["org_id"], req.name, schema_name)
    return {
        "id": db_id,
        "name": req.name,
        "schema_name": schema_name,
        "is_deleted": False,
        "created_at": "now"
    }

@app.put("/api/admin/databases/{db_id}")
def update_database(db_id: int, req: DatabaseCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can update databases")
    
    schema_name = db.get_database_schema_name(db_id)
    if not schema_name:
         raise HTTPException(status_code=404, detail="Database not found")
    
    # Update SQL script
    if req.sql:
        res = db.execute_schema_script(req.sql, schema_name)
        if not res["success"]:
             raise HTTPException(status_code=400, detail=res["error"])
    
    # Update name in DB
    conn = db.get_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE tenant_databases SET name = %s WHERE id = %s", (req.name, db_id))
    conn.commit()
    conn.close()
    
    return {"message": "Database updated successfully"}

@app.delete("/api/admin/databases/{db_id}")
def delete_database(db_id: int, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete databases")
    db.soft_delete_database(db_id)
    return {"message": "Database moved to recycle bin"}

@app.post("/api/admin/databases/{db_id}/restore")
def restore_database(db_id: int, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can restore databases")
    db.restore_database(db_id)
    return {"message": "Database restored successfully"}

# --- EXCEL UPLOAD ENDPOINT ---

def _sanitize_col(col_name: str) -> str:
    """Turn any column header into a valid SQL identifier."""
    col = re.sub(r'[^a-zA-Z0-9_]', '_', str(col_name)).strip('_')
    if not col or col[0].isdigit():
        col = 'col_' + col
    return col.lower()


def _pg_type(dtype) -> str:
    kind = str(dtype)
    if 'int' in kind:
        return 'BIGINT'
    if 'float' in kind:
        return 'DOUBLE PRECISION'
    if 'bool' in kind:
        return 'BOOLEAN'
    if 'datetime' in kind:
        return 'TIMESTAMP'
    return 'TEXT'


def _fmt_value(v) -> str:
    """Format a Python value as a SQL literal."""
    if v is None:
        return 'NULL'
    if isinstance(v, float) and math.isnan(v):
        return 'NULL'
    if isinstance(v, bool):
        return 'TRUE' if v else 'FALSE'
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


def _excel_to_sql(file_bytes: bytes) -> str:
    """
    Read every sheet in the Excel workbook and produce SQL DDL + DML statements.
    Returns the combined SQL string ready to be executed against the schema.
    """
    if not PANDAS_AVAILABLE:
        raise HTTPException(
            status_code=500,
            detail="pandas library is not installed on the server. Run: pip install pandas openpyxl"
        )

    xl = pd.ExcelFile(io.BytesIO(file_bytes))
    statements: List[str] = []

    for sheet_name in xl.sheet_names:
        df = xl.parse(sheet_name)
        if df.empty:
            continue

        table_name = re.sub(r'[^a-zA-Z0-9_]', '_', str(sheet_name)).strip('_').lower() or 'sheet'

        raw_cols = [_sanitize_col(c) for c in df.columns]
        # Deduplicate column names
        seen: Dict[str, int] = {}
        unique_cols: List[str] = []
        for c in raw_cols:
            if c in seen:
                seen[c] += 1
                unique_cols.append(f'{c}_{seen[c]}')
            else:
                seen[c] = 0
                unique_cols.append(c)

        col_defs = ', '.join(
            f'"{c}" {_pg_type(df[orig].dtype)}'
            for c, orig in zip(unique_cols, df.columns)
        )
        statements.append(
            f'CREATE TABLE IF NOT EXISTS "{table_name}" (id SERIAL PRIMARY KEY, {col_defs});'
        )

        col_list = ', '.join(f'"{c}"' for c in unique_cols)
        for _, row in df.iterrows():
            values = ', '.join(_fmt_value(row[orig]) for orig in df.columns)
            statements.append(f'INSERT INTO "{table_name}" ({col_list}) VALUES ({values});')

    if not statements:
        raise HTTPException(status_code=400, detail="The uploaded Excel file contains no data.")

    return '\n'.join(statements)


@app.post("/api/admin/databases/upload-excel", response_model=DatabaseOut)
async def upload_excel_database(
    name: str = Form(...),
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """
    Create a new tenant database by uploading an Excel file.
    Each sheet becomes a table in the new schema, with columns auto-detected.
    """
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can upload databases")

    filename = file.filename or ""
    if not filename.lower().endswith((".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="Only .xlsx / .xls files are supported.")

    file_bytes = await file.read()
    sql = _excel_to_sql(file_bytes)

    # Generate unique schema name
    schema_name = (
        re.sub(r'[^a-zA-Z0-9]', '_', name).lower()
        + '_' + str(current_user["org_id"])
        + '_' + str(int(os.getpid()))
        + '_schema'
    )

    db.create_tenant_schema(schema_name)
    res = db.execute_schema_script(sql, schema_name)
    if not res["success"]:
        raise HTTPException(status_code=400, detail=f"Failed to initialize schema from Excel: {res['error']}")

    db_id = db.add_tenant_database(current_user["org_id"], name, schema_name)
    return {
        "id": db_id,
        "name": name,
        "schema_name": schema_name,
        "is_deleted": False,
        "created_at": "now"
    }

# --- CHAT ENDPOINT ---

@app.post("/api/chat", response_model=ChatResponse)
def handle_chat(req: ChatRequest, current_user: dict = Depends(get_current_user)):
    if not os.environ.get("GROQ_API_KEY"):
        raise HTTPException(status_code=500, detail="GROQ_API_KEY environment variable is not set.")
        
    schema_name = None
    if req.database_id:
        schema_name = db.get_database_schema_name(req.database_id)
    
    if not schema_name:
        # Fallback to organization primary schema OR just fail if they didn't provide one
        conn = db.get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT schema_name FROM organizations WHERE id = %s", (current_user["org_id"],))
        schema_name = cursor.fetchone()[0]
        conn.close()
    
    result = process_pipeline(req.query, schema_name)
    return result

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
