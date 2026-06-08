import psycopg2
import os
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.environ.get("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/university")

def get_connection():
    return psycopg2.connect(DB_URL)

def init_db():
    """Initializes the global tables in the public schema."""
    conn = get_connection()
    cursor = conn.cursor()
    
    # Global tables for multi-tenancy
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS organizations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        domain VARCHAR(255) UNIQUE NOT NULL,
        schema_name VARCHAR(255) UNIQUE NOT NULL
    );
    """)
    
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL, -- 'admin' or 'user'
        org_id INT REFERENCES organizations(id)
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS tenant_databases (
        id SERIAL PRIMARY KEY,
        org_id INT REFERENCES organizations(id),
        name VARCHAR(255) NOT NULL,
        schema_name VARCHAR(255) UNIQUE NOT NULL,
        is_deleted BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # Migration: Populate tenant_databases with existing org schemas if not already there
    cursor.execute("SELECT id, name, schema_name FROM organizations")
    orgs = cursor.fetchall()
    for org_id, org_name, schema_name in orgs:
        cursor.execute("SELECT id FROM tenant_databases WHERE schema_name = %s", (schema_name,))
        if not cursor.fetchone():
            cursor.execute(
                "INSERT INTO tenant_databases (org_id, name, schema_name) VALUES (%s, %s, %s)",
                (org_id, f"{org_name} Primary", schema_name)
            )
    
    conn.commit()
    conn.close()

def create_tenant_schema(schema_name: str):
    """Creates a new schema for a new organization."""
    conn = get_connection()
    cursor = conn.cursor()
    # Sanitize schema_name (though it should be safe from our logic)
    cursor.execute(f"CREATE SCHEMA IF NOT EXISTS {schema_name};")
    conn.commit()
    conn.close()

def get_schema(schema_name: str = "public") -> str:
    """Returns the database schema for a specific tenant as a string."""
    conn = get_connection()
    cursor = conn.cursor()
    query = """
    SELECT table_name, column_name, data_type 
    FROM information_schema.columns 
    WHERE table_schema = %s 
    ORDER BY table_name, ordinal_position;
    """
    cursor.execute(query, (schema_name,))
    columns = cursor.fetchall()
    conn.close()
    
    if not columns:
        return "No tables found in this organization's database."
    
    schema_dict = {}
    for table, col, dtype in columns:
        if table not in schema_dict:
            schema_dict[table] = []
        schema_dict[table].append(f"{col} ({dtype})")
        
    schema_str = f"Schema for {schema_name}:\n"
    for table, cols in schema_dict.items():
        schema_str += f"Table {table} (\n  " + ",\n  ".join(cols) + "\n);\n\n"
    return schema_str

def execute_tenant_read_query(query: str, schema_name: str):
    """Executes a purely read-based query within a specific tenant schema."""
    conn = get_connection()
    cursor = conn.cursor()
    try:
        # Isolate to the tenant schema
        cursor.execute(f"SET search_path TO {schema_name};")
        cursor.execute(query)
        rows = cursor.fetchall()
        columns = [desc[0] for desc in cursor.description] if cursor.description else []
        return {"columns": columns, "rows": rows, "error": None}
    except Exception as e:
        return {"columns": [], "rows": [], "error": str(e)}
    finally:
        conn.close()

def execute_schema_script(script: str, schema_name: str):
    """Executes a DDL script (like table creation) within a tenant schema."""
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(f"SET search_path TO {schema_name};")
        cursor.execute(script)
        conn.commit()
        return {"success": True, "error": None}
    except Exception as e:
        conn.rollback()
        return {"success": False, "error": str(e)}
    finally:
        conn.close()

def get_tenant_databases(org_id: int, include_deleted: bool = False):
    conn = get_connection()
    cursor = conn.cursor()
    if include_deleted:
        query = "SELECT id, name, schema_name, is_deleted, created_at FROM tenant_databases WHERE org_id = %s"
    else:
        query = "SELECT id, name, schema_name, is_deleted, created_at FROM tenant_databases WHERE org_id = %s AND is_deleted = FALSE"
    cursor.execute(query, (org_id,))
    rows = cursor.fetchall()
    conn.close()
    return [{"id": r[0], "name": r[1], "schema_name": r[2], "is_deleted": r[3], "created_at": r[4]} for r in rows]

def add_tenant_database(org_id: int, name: str, schema_name: str):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO tenant_databases (org_id, name, schema_name) VALUES (%s, %s, %s) RETURNING id",
        (org_id, name, schema_name)
    )
    db_id = cursor.fetchone()[0]
    conn.commit()
    conn.close()
    return db_id

def soft_delete_database(db_id: int):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE tenant_databases SET is_deleted = TRUE WHERE id = %s", (db_id,))
    conn.commit()
    conn.close()

def restore_database(db_id: int):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE tenant_databases SET is_deleted = FALSE WHERE id = %s", (db_id,))
    conn.commit()
    conn.close()

def get_database_schema_name(db_id: int):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT schema_name FROM tenant_databases WHERE id = %s", (db_id,))
    row = cursor.fetchone()
    conn.close()
    return row[0] if row else None

def get_schema_tables(schema_name: str) -> list:
    """Returns structured table+column info for a tenant schema (for the sidebar explorer)."""
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT table_name, column_name, data_type
        FROM information_schema.columns
        WHERE table_schema = %s AND column_name != 'id'
        ORDER BY table_name, ordinal_position
        """,
        (schema_name,)
    )
    rows = cursor.fetchall()
    conn.close()

    tables: dict = {}
    for table_name, col_name, data_type in rows:
        if table_name not in tables:
            tables[table_name] = []
        tables[table_name].append({"column_name": col_name, "data_type": data_type})

    return [{"table_name": t, "columns": cols} for t, cols in tables.items()]


if __name__ == "__main__":
    init_db()
    print("Meta database initialized.")
