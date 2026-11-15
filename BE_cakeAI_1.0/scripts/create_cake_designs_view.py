import sys
import os
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import psycopg
from app.core.config import settings

def run():
    with psycopg.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USERNAME,
        password=settings.DB_PASSWORD,
        dbname=settings.DB_DATABASE
    ) as conn:
        with conn.cursor() as cur:
            # Check canvas_data type
            cur.execute("SELECT data_type FROM information_schema.columns WHERE table_name = 'design_blueprints' AND column_name = 'canvas_data';")
            row = cur.fetchone()
            data_type = row[0] if row else "text"
            
            # Use jsonb casting if needed
            json_expr = "b.canvas_data::jsonb" if data_type != "jsonb" else "b.canvas_data"
            
            cur.execute(f"""
                CREATE OR REPLACE VIEW cake_designs AS
                SELECT 
                    b.blueprint_id AS cake_design_id,
                    b.blueprint_id,
                    b.session_id,
                    COALESCE({json_expr}->>'occasion', s.prompt_text, 'Celebration & Party') AS occasion,
                    b.sponge_flavor,
                    b.frosting_color AS frosting_type,
                    b.frosting_color,
                    COALESCE({json_expr}->>'lettering_text', {json_expr}->>'inscription_text', '') AS inscription_text,
                    COALESCE({json_expr}->>'lettering_text', {json_expr}->>'inscription_text', '') AS lettering_text,
                    b.tiers,
                    b.diameter_cm AS size_cm,
                    b.diameter_cm,
                    COALESCE(s.prompt_text, {json_expr}->>'prompt_text', '') AS ai_prompt,
                    COALESCE(s.concept_img_url, {json_expr}->>'concept_img_url', '') AS concept_image_url,
                    b.canvas_data,
                    b.created_at
                FROM design_blueprints b
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id;
            """)
            conn.commit()
    print("cake_designs view created successfully!")

if __name__ == "__main__":
    run()
