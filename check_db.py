import os
import psycopg2
from dotenv import load_dotenv

load_dotenv(dotenv_path="backend/.env")

DB_URL = os.environ.get("DATABASE_URL")

def check_db():
    if not DB_URL:
        print("DATABASE_URL not found in .env")
        return
        
    try:
        conn = psycopg2.connect(DB_URL)
        curr = conn.cursor()
        
        # Check public schema tables
        curr.execute("""
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public';
        """)
        tables = curr.fetchall()
        print("Tables in public schema:", [t[0] for t in tables])
        
        for t in tables:
            table_name = t[0]
            curr.execute(f"SELECT count(*) FROM public.{table_name}")
            count = curr.fetchone()[0]
            print(f"Table 'public.{table_name}' has {count} rows.")
            
        # Check other schemas (organizations)
        curr.execute("SELECT schema_name FROM public.organizations")
        org_schemas = curr.fetchall()
        for org in org_schemas:
            schema = org[0]
            print(f"\nChecking schema: {schema}")
            curr.execute(f"""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = %s;
            """, (schema,))
            org_tables = curr.fetchall()
            for ot in org_tables:
                ot_name = ot[0]
                curr.execute(f"SELECT count(*) FROM {schema}.{ot_name}")
                count = curr.fetchone()[0]
                print(f"  Table '{ot_name}' has {count} rows.")
                
        conn.close()
    except Exception as e:
        print(f"Error connecting to database: {e}")

if __name__ == "__main__":
    check_db()

