import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
import os
from dotenv import load_dotenv

load_dotenv()

# We'll try to parse the URL or use individual components
# But to be safe against encoding issues, let's try individual params first
# if they are available, or just use the URL.

DB_URL = os.environ.get("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/university")

def check_and_create_db():
    print(f"Attempting to connect with URL: {DB_URL.split('@')[0]}@...") # Don't print password fully
    try:
        # Try connecting to the target database
        conn = psycopg2.connect(DB_URL)
        print("Successfully connected to 'university' database.")
        conn.close()
    except psycopg2.OperationalError as e:
        if 'database "university" does not exist' in str(e):
            print("Database 'university' does not exist. Attempting to create it...")
            # Try to connect to 'postgres' base db
            # We need to swap 'university' for 'postgres' in the URL
            base_url = DB_URL.replace("/university", "/postgres")
            try:
                conn = psycopg2.connect(base_url)
                conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
                cursor = conn.cursor()
                cursor.execute("CREATE DATABASE university")
                print("Database 'university' created successfully.")
                cursor.close()
                conn.close()
            except Exception as e2:
                print(f"Failed to create database: {e2}")
        else:
            print(f"Operational error: {e}")
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    check_and_create_db()
