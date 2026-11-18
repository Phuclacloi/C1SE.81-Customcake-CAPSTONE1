"""Idempotent importer for the curated real cake photo catalog.

Deduplicates source photos in ``CAKE_IMG/Cake_catalog_images`` by SHA-256,
applies EXIF orientation correction, crops Instagram UI bars on screenshot
files, resizes to max side <= 1200 px, writes clean JPEGs to
``CODE/FE_cakeAI_1.0/public/images/cakes/<slug>.jpg``, and upserts rows into
PostgreSQL ``cakes`` using existing ``cake_categories`` only.
"""

from __future__ import annotations

import argparse
import hashlib
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

from PIL import Image, ImageOps

BE_ROOT = Path(__file__).resolve().parent.parent
REPO_ROOT = BE_ROOT.parent.parent
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.core.database import get_db

SOURCE_IMG_DIR = REPO_ROOT / "CAKE_IMG" / "Cake_catalog_images"
DEST_IMG_DIR = REPO_ROOT / "CODE" / "FE_cakeAI_1.0" / "public" / "images" / "cakes"

# Exact (top_y, bottom_y) crop bounds removing Instagram headers & icon/action bars
SCREENSHOT_CROP_BOUNDS_Y: Dict[str, Tuple[int, int]] = {
    "4fcfef154bba7104c4f9f5ad7e444897.JPG": (50, 1418),
    "IMG_3217.JPG": (0, 1440),
    "aa5c951aa353d86b25845ab7b3a414cb.JPG": (28, 1458),
}


@dataclass(frozen=True)
class CakeImportSpec:
    source_name: str
    slug: str
    cake_name: str
    category_name: str
    base_price: int
    fulfillment_type: str
    daily_stock: int
    prep_time_minutes: int


CATALOG_SPECS: Tuple[CakeImportSpec, ...] = (
    # --- 7 READY_TO_EAT Bento Cakes (Petite & Bento Boxes) ---
    CakeImportSpec("IMG_4424.JPG", "bento_sky_daisy", "Sky Daisy Bento Cake", "Petite & Bento Boxes", 65000, "READY_TO_EAT", 12, 15),
    CakeImportSpec("IMG_5084.JPG", "bento_sunny_heart", "Sunny Heart Bento Cake", "Petite & Bento Boxes", 65000, "READY_TO_EAT", 10, 15),
    CakeImportSpec("IMG_5088.JPG", "bento_rainbow_letter", "Rainbow Letter Bento Cake", "Petite & Bento Boxes", 60000, "READY_TO_EAT", 12, 15),
    CakeImportSpec("IMG_5089.JPG", "bento_pastel_trio", "Pastel Trio Bento Set", "Petite & Bento Boxes", 75000, "READY_TO_EAT", 8, 15),
    CakeImportSpec("IMG_5512.jpg", "bento_bear_bunny_set", "Bear & Bunny Bento Set", "Petite & Bento Boxes", 75000, "READY_TO_EAT", 8, 15),
    CakeImportSpec("4a6e0b6bf922dc4dd20d4e2af1c6c7d3.JPG", "bento_brown_bear", "Brown Bear Bento Cake", "Petite & Bento Boxes", 65000, "READY_TO_EAT", 12, 15),
    CakeImportSpec("388017af9742944ab3ca4301652f9f11.JPG", "bento_lavender_daisy", "Lavender Daisy Bento Cake", "Petite & Bento Boxes", 65000, "READY_TO_EAT", 12, 15),

    # --- Wedding Cakes (PRE_ORDER) ---
    CakeImportSpec("IMG_3216.JPG", "wedding_white_gold_twotier", "White Gold 2-Tier Celebration Cake", "Wedding Cakes", 165000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_9170.jpg", "wedding_ivory_pearl_crown", "Ivory Pearl Crown Cake", "Wedding Cakes", 145000, "PRE_ORDER", 0, 180),

    # --- Anniversary Cakes (PRE_ORDER) ---
    CakeImportSpec("IMG_2836.JPG", "anniv_rainbow_brushstroke", "Rainbow Brushstroke Anniversary Cake", "Anniversary Cakes", 110000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_2837.JPG", "anniv_blush_first_anniversary", "Blush First Anniversary Cake", "Anniversary Cakes", 120000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_2839.JPG", "anniv_crimson_love", "Crimson Love Anniversary Cake", "Anniversary Cakes", 115000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_4404.JPG", "anniv_matcha_heart_berry", "Matcha Heart Berry Cake", "Anniversary Cakes", 130000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_4405.JPG", "anniv_velvet_heart_duo", "Velvet Heart Duo Cake", "Anniversary Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_4408.JPG", "anniv_matcha_heart_oreo", "Matcha Heart Oreo Cake", "Anniversary Cakes", 125000, "PRE_ORDER", 0, 180),
    CakeImportSpec("8430b8dbb35fd329c47e837c6c375255.JPG", "anniv_sweetheart_mini", "Sweetheart Mini Anniversary Cake", "Anniversary Cakes", 105000, "PRE_ORDER", 0, 180),
    CakeImportSpec("9e09caf2326e1e3dc01d4300a589dab2.JPG", "anniv_charcoal_gold_whiskey", "Charcoal Gold Whiskey Cake", "Anniversary Cakes", 155000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_1208.JPG", "anniv_passion_fruit_cheesecake", "Passion Fruit Cheesecake", "Anniversary Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_3219 2.JPG", "anniv_oreo_ribbon", "Oreo Ribbon Cake", "Anniversary Cakes", 125000, "PRE_ORDER", 0, 180),

    # --- Birthday Cakes (PRE_ORDER) ---
    CakeImportSpec("0bb8ad879a3d7b46f6901f5e13acb98a.JPG", "bday_spiderman_action", "Spider-Man Action Birthday Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("1645419845629.JPG", "bday_iron_man_red", "Iron Man Red Velvet Cake", "Birthday Cakes", 130000, "PRE_ORDER", 0, 180),
    CakeImportSpec("193554a23e290e2d8cf35e0583cc0602.JPG", "bday_gentleman_blue", "Classic Gentleman Blue Cake", "Birthday Cakes", 145000, "PRE_ORDER", 0, 180),
    CakeImportSpec("1J5IQHTU8_ABJEGD.JPG", "bday_yellow_crane", "Yellow Crane Construction Cake", "Birthday Cakes", 140000, "PRE_ORDER", 0, 180),
    CakeImportSpec("1J5IQHTVF_ABJEGD.JPG", "bday_blue_gwagon", "Blue G-Wagon 3D Car Cake", "Birthday Cakes", 150000, "PRE_ORDER", 0, 180),
    CakeImportSpec("1J5IQHTVU_ABJEGD.JPG", "bday_bulldozer_quarry", "Bulldozer Quarry Birthday Cake", "Birthday Cakes", 140000, "PRE_ORDER", 0, 180),
    CakeImportSpec("1J5IQHU0C_ABJEGD.JPG", "bday_excavator_pastel", "Excavator Pastel Construction Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("1J5IQHU0O_ABJEGD.JPG", "bday_checkered_racing", "Checkered Flag Racing Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("1J5IQHU12_ABJEGD.JPG", "bday_white_gwagon", "White G-Wagon 3D Car Cake", "Birthday Cakes", 150000, "PRE_ORDER", 0, 180),
    CakeImportSpec("1J5IQHU37_ABJEGD.JPG", "bday_speedway_track", "Speedway Cars Track Cake", "Birthday Cakes", 140000, "PRE_ORDER", 0, 180),
    CakeImportSpec("1J5IQHU41_ABJEGD.JPG", "bday_tower_crane", "Tower Crane Construction Cake", "Birthday Cakes", 145000, "PRE_ORDER", 0, 180),
    CakeImportSpec("290ae1abf945c013740042015eae6ce7.JPG", "bday_pastel_bear_cloud", "Pastel Bear Cloud Cake", "Birthday Cakes", 125000, "PRE_ORDER", 0, 180),
    CakeImportSpec("39f432108c558f2a30b088181255a174.JPG", "bday_space_rocket_galaxy", "Space Rocket Galaxy Cake", "Birthday Cakes", 145000, "PRE_ORDER", 0, 180),
    CakeImportSpec("4fcfef154bba7104c4f9f5ad7e444897.JPG", "bday_sky_rainbow_cars", "Sky Rainbow Cars Cake", "Birthday Cakes", 130000, "PRE_ORDER", 0, 180),
    CakeImportSpec("584c365e4415f73480aa0ee5d051bb0f.JPG", "bday_halloween_pumpkin_ghost", "Halloween Pumpkin & Ghost Cake", "Birthday Cakes", 105000, "PRE_ORDER", 0, 180),
    CakeImportSpec("58a575ed9cfc6060131359ee600fdcd9.JPG", "bday_pastel_bento_quartet", "Pastel Mini Bento Quartet", "Birthday Cakes", 115000, "PRE_ORDER", 0, 180),
    CakeImportSpec("666b4b3c1a0bb9e392ec2d98cac54060.JPG", "bday_alphabet_y_fruit", "Alphabet Y Fruit Cake", "Birthday Cakes", 130000, "PRE_ORDER", 0, 180),
    CakeImportSpec("7529737a96b55996b5583bc00dc94f51.JPG", "bday_astronaut_moon_orbit", "Astronaut Moon Orbit Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("853b7a1dd2a90d7d6a126b94e8e8d25f.JPG", "bday_blue_monster_plush", "Blue Monster Plush Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("9e0c7b17c10710ba797a9c21324fb15f.JPG", "bday_emerald_beer_crate", "Emerald Beer Crate Cake", "Birthday Cakes", 145000, "PRE_ORDER", 0, 180),
    CakeImportSpec("DSCF0572.JPG", "bday_3d_doraemon_classic", "3D Doraemon Classic Cake", "Birthday Cakes", 150000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_0477.jpg", "bday_superhero_squad_dark", "Superhero Squad Dark Cake", "Birthday Cakes", 150000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_0794.JPG", "bday_elsa_anna_frozen", "Elsa & Anna Frozen Cake", "Birthday Cakes", 145000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_1130.JPG", "bday_tropical_jungle_monkey", "Tropical Jungle Monkey Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_1552.JPG", "bday_roblox_avatar", "Roblox Avatar Birthday Cake", "Birthday Cakes", 140000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_1606.JPG", "bday_minecraft_world", "Minecraft Pixel World Cake", "Birthday Cakes", 145000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_1770.JPG", "bday_pastel_bear_balloon", "Pastel Bear Balloon Cake", "Birthday Cakes", 125000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_2838.JPG", "bday_fluffy_cream_lamb", "Fluffy Cream Lamb Cake", "Birthday Cakes", 115000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_2841.JPG", "bday_soft_pink_pearl", "Soft Pink Pearl Lettering Cake", "Birthday Cakes", 110000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_2843.JPG", "bday_rosy_cheek_doodle", "Cute Rosy Cheek Doodle Cake", "Birthday Cakes", 105000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_3025.JPG", "bday_terracotta_palette", "Rustic Terracotta Palette Cake", "Birthday Cakes", 95000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_3179.jpg", "bday_paw_patrol_rescue", "Paw Patrol Rescue Cake", "Birthday Cakes", 140000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_3185.jpg", "bday_sky_avengers_hero", "Sky Blue Avengers Hero Cake", "Birthday Cakes", 145000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_3187.jpg", "bday_space_shuttle_drip", "Space Shuttle Drip Cake", "Birthday Cakes", 140000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_3190.jpg", "bday_little_aviator_cloud", "Little Aviator Cloud Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_3192.jpg", "bday_gotham_hero_duo", "Gotham Hero Duo Cake", "Birthday Cakes", 150000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_3201.JPG", "bday_among_us_galaxy", "Among Us Galaxy Cake", "Birthday Cakes", 130000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_3217.JPG", "bday_golden_speedway_racing", "Golden Speedway Racing Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_3218.JPG", "bday_batman_charcoal_star", "Batman Charcoal Star Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_3228.jpg", "bday_golden_squirrel", "Golden Squirrel Full-Month Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_3247.JPG", "bday_winnie_pooh_macaron", "Winnie Pooh Macaron Cake", "Birthday Cakes", 130000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_5119.jpg", "bday_mountain_cars", "Mountain Cars Adventure Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_5432.JPG", "bday_my_little_pony", "My Little Pony Rainbow Cake", "Birthday Cakes", 140000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_5514.jpg", "bday_red_heart_bear_mini", "Red Heart Bear Mini Cake", "Birthday Cakes", 95000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_6297.JPG", "bday_teddy_hot_air_balloon", "Teddy Hot Air Balloon Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_6302.JPG", "bday_super_wings_jungle", "Super Wings Jungle Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_6303.JPG", "bday_soccer_jersey_ball", "Soccer Jersey & Ball Cake", "Birthday Cakes", 130000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_6305.JPG", "bday_first_teddy_bear", "First Birthday Teddy Bear Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_6609.jpg", "bday_cute_tiger_bento", "Cute Tiger Bento Cake", "Birthday Cakes", 90000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_7742.JPG", "bday_golden_pooh_ribbon", "Golden Pooh Ribbon Cake", "Birthday Cakes", 130000, "PRE_ORDER", 0, 180),
    CakeImportSpec("IMG_9002.JPG", "bday_doraemon_blue_cloud", "Doraemon Blue Cloud Cake", "Birthday Cakes", 140000, "PRE_ORDER", 0, 180),
    CakeImportSpec("a560df91fcf4a741d8feb4a6386451de.JPG", "bday_alphabet_m_fruit", "Alphabet M Fruit Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("aa5c951aa353d86b25845ab7b3a414cb.JPG", "bday_audi_racing_cars", "Audi Racing Cars Cake", "Birthday Cakes", 140000, "PRE_ORDER", 0, 180),
    CakeImportSpec("d0d9994850c80a6e79476710ed3dad98.JPG", "bday_heineken_party_green", "Heineken Party Green Cake", "Birthday Cakes", 145000, "PRE_ORDER", 0, 180),
    CakeImportSpec("d4b93caa90ce77f12294ce1c6d65e61e.JPG", "bday_spiderman_skyline", "Spider-Man City Skyline Cake", "Birthday Cakes", 145000, "PRE_ORDER", 0, 180),
    CakeImportSpec("e69daf14fcf9c85f6c656db490329aea.JPG", "bday_city_traffic_cars", "City Traffic Cars Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("ea120b445de2c43eb7a2b3f67ead46c3.JPG", "bday_plants_vs_zombies", "Plants vs Zombies Cake", "Birthday Cakes", 140000, "PRE_ORDER", 0, 180),
    CakeImportSpec("f2d097fd76ab883d3583787a405373f5.JPG", "bday_alphabet_t_fruit", "Alphabet T Fruit Cake", "Birthday Cakes", 135000, "PRE_ORDER", 0, 180),
    CakeImportSpec("f8fcae624cae2bc9597ef5497640f6ca.JPG", "bday_apollo_space_launch", "Apollo Space Launch Cake", "Birthday Cakes", 150000, "PRE_ORDER", 0, 180),
)


def deduplicate_source_files(src_dir: Path = SOURCE_IMG_DIR) -> tuple[List[Path], List[Tuple[str, str]]]:
    """Return unique image files (preferring non-'(1)' filenames) and duplicate pairs."""
    by_hash: Dict[str, Path] = {}
    duplicates: List[Tuple[str, str]] = []
    for path in sorted(src_dir.iterdir()):
        if not path.is_file():
            continue
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if digest not in by_hash:
            by_hash[digest] = path
        elif "(1)" in by_hash[digest].name and "(1)" not in path.name:
            duplicates.append((by_hash[digest].name, path.name))
            by_hash[digest] = path
        else:
            duplicates.append((path.name, by_hash[digest].name))
    return sorted(by_hash.values(), key=lambda p: p.name), duplicates


def process_and_save_image(
    src_path: Path,
    dest_path: Path,
    max_side: int = 1200,
) -> tuple[int, int]:
    """Apply EXIF transpose, optional UI-bar crop, resize <= max_side, and save JPEG."""
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src_path) as raw_img:
        img = ImageOps.exif_transpose(raw_img).convert("RGB")
        bounds = SCREENSHOT_CROP_BOUNDS_Y.get(src_path.name)
        if bounds is not None:
            top_y, bottom_y = bounds
            top_y = max(0, top_y)
            bottom_y = min(img.height, bottom_y)
            if bottom_y > top_y:
                img = img.crop((0, top_y, img.width, bottom_y))

        if max(img.width, img.height) > max_side:
            img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)

        img.save(dest_path, format="JPEG", quality=90, optimize=True)
        return img.size


def run_import(dry_run: bool = False, skip_images: bool = False) -> Dict[str, int]:
    """Process unique catalog photos and idempotently upsert them into PostgreSQL."""
    unique_files, duplicates = deduplicate_source_files(SOURCE_IMG_DIR)
    spec_by_source = {s.source_name: s for s in CATALOG_SPECS}

    if len({s.cake_name for s in CATALOG_SPECS}) != len(CATALOG_SPECS):
        raise ValueError("Duplicate cake_name detected in CATALOG_SPECS.")
    if len({s.slug for s in CATALOG_SPECS}) != len(CATALOG_SPECS):
        raise ValueError("Duplicate slug detected in CATALOG_SPECS.")

    missing_specs = [f.name for f in unique_files if f.name not in spec_by_source]
    if missing_specs:
        raise ValueError(f"Unmapped unique source files found: {missing_specs}")

    cropped_count = 0
    processed_count = 0
    if not dry_run and not skip_images:
        for src_file in unique_files:
            spec = spec_by_source[src_file.name]
            dest_file = DEST_IMG_DIR / f"{spec.slug}.jpg"
            process_and_save_image(src_file, dest_file)
            processed_count += 1
            if src_file.name in SCREENSHOT_CROP_BOUNDS_Y:
                cropped_count += 1

    inserted = 0
    updated = 0
    total_active = 0

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT category_id, category_name FROM cake_categories;")
            cat_map = {str(r["category_name"]): r["category_id"] for r in cur.fetchall()}

            for src_file in unique_files:
                spec = spec_by_source[src_file.name]
                if spec.category_name not in cat_map:
                    raise ValueError(
                        f"Existing category '{spec.category_name}' not found in cake_categories."
                    )
                category_id = cat_map[spec.category_name]
                image_url = f"/images/cakes/{spec.slug}.jpg"

                cur.execute(
                    """
                    SELECT cake_id
                    FROM cakes
                    WHERE image_url = %s OR cake_name = %s
                    LIMIT 1;
                    """,
                    (image_url, spec.cake_name),
                )
                existing = cur.fetchone()
                if existing:
                    if not dry_run:
                        cur.execute(
                            """
                            UPDATE cakes
                            SET category_id = %s,
                                cake_name = %s,
                                image_url = %s,
                                base_price = %s,
                                daily_stock = %s,
                                fulfillment_type = %s,
                                prep_time_minutes = %s,
                                is_available = TRUE
                            WHERE cake_id = %s;
                            """,
                            (
                                category_id,
                                spec.cake_name,
                                image_url,
                                spec.base_price,
                                spec.daily_stock,
                                spec.fulfillment_type,
                                spec.prep_time_minutes,
                                existing["cake_id"],
                            ),
                        )
                    updated += 1
                else:
                    if not dry_run:
                        cur.execute(
                            """
                            INSERT INTO cakes (
                                category_id, cake_name, image_url, base_price,
                                daily_stock, fulfillment_type, prep_time_minutes, is_available
                            )
                            VALUES (%s, %s, %s, %s, %s, %s, %s, TRUE);
                            """,
                            (
                                category_id,
                                spec.cake_name,
                                image_url,
                                spec.base_price,
                                spec.daily_stock,
                                spec.fulfillment_type,
                                spec.prep_time_minutes,
                            ),
                        )
                    inserted += 1

            cur.execute("SELECT COUNT(*) AS cnt FROM cakes WHERE is_available = TRUE;")
            total_active = int(cur.fetchone()["cnt"] or 0)

    return {
        "source_unique": len(unique_files),
        "duplicates_skipped": len(duplicates),
        "images_processed": processed_count,
        "screenshots_cropped": cropped_count,
        "inserted": inserted,
        "updated": updated,
        "total_active_cakes": total_active,
    }


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Import real cake catalog images into PostgreSQL.")
    parser.add_argument("--dry-run", action="store_true", help="Validate without modifying files or DB.")
    parser.add_argument("--skip-images", action="store_true", help="Skip JPEG writing and upsert DB only.")
    args = parser.parse_args(argv)

    summary = run_import(dry_run=args.dry_run, skip_images=args.skip_images)
    tag = "DRY-RUN" if args.dry_run else "EXECUTED"
    print(
        f"[{tag}] unique={summary['source_unique']}, dups_dropped={summary['duplicates_skipped']}, "
        f"images_saved={summary['images_processed']}, cropped={summary['screenshots_cropped']}, "
        f"inserted={summary['inserted']}, updated={summary['updated']}, "
        f"total_active_cakes={summary['total_active_cakes']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
