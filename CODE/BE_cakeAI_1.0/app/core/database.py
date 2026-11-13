import psycopg
from psycopg.rows import dict_row
from contextlib import contextmanager
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from app.core.config import settings

# 1. Direct Psycopg3 Connection Factory (Raw SQL fast queries)
def get_db_connection(timeout: int = 3):
    """Create a standalone direct connection to PostgreSQL with fail-fast timeout."""
    return psycopg.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USERNAME,
        password=settings.DB_PASSWORD,
        dbname=settings.DB_DATABASE,
        row_factory=dict_row,
        autocommit=False,
        connect_timeout=timeout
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


# 2. SQLAlchemy 2.0 ORM Engine & Session Factory
SQLALCHEMY_DATABASE_URL = (
    f"postgresql+psycopg://{settings.DB_USERNAME}:{settings.DB_PASSWORD}"
    f"@{settings.DB_HOST}:{settings.DB_PORT}/{settings.DB_DATABASE}"
)

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    pool_size=10,
    max_overflow=20,
    pool_pre_ping=True,
    connect_args={"connect_timeout": 3}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_orm_db():
    """Dependency for routes requiring an ORM Session."""
    db: Session = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def ensure_order_email_columns() -> None:
    """Idempotently ensure orders table has notification_email and send_email_updates columns."""
    try:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("ALTER TABLE orders ADD COLUMN IF NOT EXISTS notification_email VARCHAR(255);")
                cur.execute("ALTER TABLE orders ADD COLUMN IF NOT EXISTS send_email_updates BOOLEAN NOT NULL DEFAULT TRUE;")
    except Exception as exc:
        print(f"[DB INIT WARN] ensure_order_email_columns skipped: {exc}")
