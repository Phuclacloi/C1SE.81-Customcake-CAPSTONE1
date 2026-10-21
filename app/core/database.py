import psycopg
from psycopg.rows import dict_row
from contextlib import contextmanager
from app.core.config import settings


def get_db_connection():
    """Create a standalone direct connection to PostgreSQL."""
    return psycopg.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USERNAME,
        password=settings.DB_PASSWORD,
        dbname=settings.DB_DATABASE,
        row_factory=dict_row,
        autocommit=False
    )


@contextmanager
def get_db():
    """Context manager for FastAPI route dependencies with auto rollback/commit."""
    conn = get_db_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
