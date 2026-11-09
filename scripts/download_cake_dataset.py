import urllib.request
import json
import os
import time

output_dir = 'C:/xampp/htdocs/CAPSTONE1/frontend_assets/cake_catalog_images'
os.makedirs(output_dir, exist_ok=True)

headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
}

# 60 Curated High-End Artistic Cake Photos from Unsplash
unsplash_photos = [
    ("1578985545062-69928b1d9587", "Dark Chocolate Raspberry Drip", "Chocolate Indulgence", 490000, 1, "20cm", "Dark Chocolate"),
    ("1565958011703-44f9829ba187", "Strawberry Chiffon Cream", "Fresh Fruit & Chiffon", 450000, 1, "20cm", "Vanilla Strawberry"),
    ("1535141192574-5d4897c13136", "Vintage Buttercream Garden", "Minimalist & Bento Aesthetic", 480000, 1, "18cm", "Earl Grey Tea"),
    ("1606890737304-57a1ca8a5b62", "Royal Berry 2-Tier Crown", "Luxury Multitier Wedding", 890000, 2, "18cm + 24cm", "Mixed Berries"),
    ("1588195538326-c5b1e9f80a1b", "Pastel Pink Ribbon Chiffon", "Minimalist & Bento Aesthetic", 350000, 1, "16cm", "Vanilla Bean"),
    ("1519869325930-281384150729", "Blue Ocean Ripple Cake", "Minimalist & Bento Aesthetic", 360000, 1, "16cm", "Blueberry Cream"),
    ("1563729784474-d77dbb933a9e", "Matcha Uji Forest Cake", "Minimalist & Bento Aesthetic", 420000, 1, "18cm", "Japanese Matcha"),
    ("1571115177098-24ec42ed204d", "Gold Leaf Truffle 2-Tier", "Artisan Celebration Cakes", 850000, 2, "18cm + 24cm", "Hazelnut Truffle"),
    ("1535254973040-607b474cb50d", "White Rose Bridal Chiffon", "Luxury Multitier Wedding", 950000, 2, "20cm + 26cm", "Champagne Cream"),
    ("1562440499-64c9a111f713", "Rainbow Carnival Sprinkle", "Birthday Cakes", 420000, 1, "20cm", "Confetti Vanilla"),
    ("1558301211-0d8c8ddee6ec", "Hero Comic Red & Blue", "Birthday Cakes", 460000, 1, "20cm", "Red Velvet"),
    ("1542826438-bd32f43d626f", "Princess Peach Velvet", "Birthday Cakes", 430000, 1, "18cm", "Peach Chiffon"),
    ("1549575184-f7b539c36214", "Caramel Drip Pecan Crunch", "Chocolate Indulgence", 470000, 1, "20cm", "Salted Caramel"),
    ("1514056052883-d017fdef0426", "Tiramisu Mascarpone Royale", "Gourmet Cheesecakes", 480000, 1, "20cm", "Espresso Kahlua"),
    ("1508737804141-4c3b688e2546", "Cherry Blossom Sakura Cake", "Minimalist & Bento Aesthetic", 440000, 1, "18cm", "Sakura Blossom"),
    ("1509440159596-0249088772ff", "Artisan Sourdough Honey Cake", "Artisan Celebration Cakes", 390000, 1, "18cm", "Wild Honey"),
    ("1488477181946-6428a0291777", "Blueberry Cheesecake Velvet", "Gourmet Cheesecakes", 450000, 1, "20cm", "Wild Blueberry"),
    ("1527515862127-a4fc05baf7a5", "Floral Summer Berry Tart Cake", "Fresh Fruit & Chiffon", 430000, 1, "20cm", "Vanilla Curd"),
    ("1518047601542-45014b90a0c8", "Golden Amber Honeycomb Drip", "Artisan Celebration Cakes", 510000, 1, "20cm", "Honey Buttercream"),
    ("1533134242443-d4fd215305ad", "Red Velvet Floral Elegance", "Birthday Cakes", 460000, 1, "20cm", "Cream Cheese Velvet"),
    ("1519340333755-56e9c1d04579", "Modern Rustic Naked Berry", "Fresh Fruit & Chiffon", 480000, 1, "22cm", "Vanilla Fresh Berry"),
    ("1534432182912-63863115e106", "White Chocolate Macaron Crown", "Artisan Celebration Cakes", 550000, 1, "20cm", "White Chocolate"),
    ("1525253086316-d0c936c814f8", "Double Espresso Fudge Cake", "Chocolate Indulgence", 490000, 1, "20cm", "Dark Roast Mocha"),
    ("1568827999250-3f0a4f5b5f83", "Lemon Lavender Chiffon", "Minimalist & Bento Aesthetic", 410000, 1, "18cm", "Meyer Lemon Curd"),
    ("1534766555764-ce878a5e3a2b", "Berry Pistachio Delight", "Fresh Fruit & Chiffon", 520000, 1, "20cm", "Roasted Pistachio"),
    ("1515037893149-de7f840978e2", "Black Forest Bavarian Cherry", "Chocolate Indulgence", 480000, 1, "20cm", "Kirsch Cherry Chocolate"),
    ("1541781774459-bb2af2f05b55", "Coconut Cloud White Velvet", "Fresh Fruit & Chiffon", 420000, 1, "18cm", "Creamy Coconut"),
    ("1557308536-ee471ef2c390", "Rose Gold Shimmer Chiffon", "Artisan Celebration Cakes", 530000, 1, "20cm", "Rose Champagne"),
    ("1551879400-111a9087cd52", "Vintage Victorian Floral Lace", "Luxury Multitier Wedding", 980000, 2, "18cm + 24cm", "Almond Buttercream"),
    ("1586985289688-ca3cf47d3e6e", "Strawberry Shortcake Classic", "Fresh Fruit & Chiffon", 450000, 1, "20cm", "Whipped Cream Berry"),
    ("1519915028121-7d3463d20b13", "Midnight Galaxy Velvet", "Artisan Celebration Cakes", 540000, 1, "20cm", "Blueberry Velvet"),
    ("1576618148400-f54bed99fcfd", "Chocolate Lava Mirror Glaze", "Chocolate Indulgence", 520000, 1, "20cm", "Belgian Dark Fudge"),
    ("1587314168485-3236d6710814", "Citrus Orange Blossom Cake", "Fresh Fruit & Chiffon", 410000, 1, "18cm", "Orange Blossom Curd"),
    ("1599785209707-a456fc1337bb", "Velvet Plum Spiced Chiffon", "Artisan Celebration Cakes", 480000, 1, "20cm", "Spiced Plum Compote"),
    ("1602351447937-745cb720612f", "Rustic Walnut Fig Naked Cake", "Luxury Multitier Wedding", 880000, 2, "18cm + 24cm", "Honey Walnut Fig"),
    ("1605807646983-377bc5a76493", "Petal Pink Daisy Chiffon", "Minimalist & Bento Aesthetic", 370000, 1, "16cm", "Sweet Strawberry Vanilla"),
    ("1607478900766-efe13248b123", "Festive Winterberry Truffle", "Birthday Cakes", 490000, 1, "20cm", "Cranberry Chocolate"),
    ("1616031037011-08726015a20d", "Espresso Caramel Macchiato", "Chocolate Indulgence", 470000, 1, "20cm", "Espresso Buttercream"),
    ("1621303837174-89787a7d4729", "Sunburst Mango Passionfruit", "Fresh Fruit & Chiffon", 460000, 1, "20cm", "Tropical Passion Puree"),
    ("1622621746612-402922e7831a", "Modern Pearl Tiered Ivory", "Luxury Multitier Wedding", 990000, 2, "20cm + 26cm", "Madagascar Vanilla"),
    ("1627834377411-8da5f4f09de8", "Ruby Red Velvet Drip", "Birthday Cakes", 460000, 1, "20cm", "Cream Cheese Red Velvet"),
    ("1628174523098-907686521a2c", "Lilac Lavender Honey Chiffon", "Minimalist & Bento Aesthetic", 390000, 1, "16cm", "Wild Lavender Honey"),
    ("1630138988355-7634f19b26d8", "Autumn Spiced Pecan Carrot", "Artisan Celebration Cakes", 450000, 1, "20cm", "Cinnamon Cream Cheese"),
    ("1631853788416-24866763e028", "Champagne Peach Blossom", "Luxury Multitier Wedding", 910000, 2, "18cm + 24cm", "White Peach Chiffon"),
    ("1635545999252-b1d54b445778", "Cookies & Cream Oreo Crunch", "Birthday Cakes", 440000, 1, "20cm", "Oreo Buttercream"),
    ("1638885859406-14fe96180779", "Lotus Biscoff Speculoos Drip", "Gourmet Cheesecakes", 480000, 1, "20cm", "Biscoff Caramelized"),
    ("1642514332994-358eed95ed02", "Bespoke Modern Square Wave", "Minimalist & Bento Aesthetic", 410000, 1, "16cm", "Vanilla Cloud"),
    ("1645004128522-83b51f0c29f6", "Pastel Blossom Korean Lettering", "Minimalist & Bento Aesthetic", 380000, 1, "16cm", "Earl Grey Milk Tea"),
    ("1648057280387-a2f2bb3845b4", "Dark Truffle Gold Leaf Cake", "Chocolate Indulgence", 540000, 1, "20cm", "Single Origin Dark Choc"),
    ("1516054575922-f0b8eeadec1a", "Raspberry White Chocolate Elegance", "Fresh Fruit & Chiffon", 470000, 1, "20cm", "Fresh Raspberries"),
    ("1517427294546-5aa121f68e87", "Golden Hazelnut Praline", "Artisan Celebration Cakes", 520000, 1, "20cm", "Roasted Praline"),
    ("1519654798468-687439158a22", "Nordic Blueberry Cloud Cake", "Fresh Fruit & Chiffon", 430000, 1, "18cm", "Wild Blueberries"),
    ("1520072959219-c595dc870360", "Caramel Macchiato Naked Cake", "Chocolate Indulgence", 460000, 1, "20cm", "Espresso Caramel"),
    ("1525640932057-b18561aca8b5", "Matcha Pistachio Celebration", "Minimalist & Bento Aesthetic", 450000, 1, "18cm", "Ceremonial Matcha"),
    ("1532550907401-a500c9a57435", "Rustic Vanilla Blackberry Gateau", "Fresh Fruit & Chiffon", 470000, 1, "20cm", "Fresh Blackberries"),
    ("1535140728325-a4d3707eee61", "Rosewater Pistachio Delight", "Artisan Celebration Cakes", 510000, 1, "20cm", "Persian Rosewater"),
    ("1546069901-ba9599a7e63c", "Avocado Lime Mousse Cake", "Minimalist & Bento Aesthetic", 420000, 1, "16cm", "Lime Mousse"),
    ("1550617931-e17a7b70dce2", "Artisan Croissant Layer Cake", "Artisan Celebration Cakes", 480000, 1, "20cm", "Butter Pastry Cream"),
    ("1551024709-8f23befc6f87", "Glazed Donut Celebration Tower", "Kids & Fantasy Collection", 450000, 1, "22cm", "Artisan Glaze"),
    ("1559553156-2e97137af16f", "Dark Cherry Chocolate Fondant", "Chocolate Indulgence", 510000, 1, "20cm", "Dark Fondant")
]

catalog = []
success_count = 0

print(f"Starting batch download of {len(unsplash_photos)} curated cakes...")

for idx, item in enumerate(unsplash_photos, 1):
    photo_id, name, cat, price, tiers, size, flavor = item
    cake_id = f"CAKE-{idx:03d}"
    filename = f"cake_{idx:03d}_{photo_id[:8]}.jpg"
    filepath = os.path.join(output_dir, filename)

    img_url = f"https://images.unsplash.com/photo-{photo_id}?w=1000&auto=format&fit=crop&q=80"
    
    if os.path.exists(filepath) and os.path.getsize(filepath) > 10000:
        success_count += 1
        catalog.append({
            "id": cake_id,
            "name": name,
            "category": cat,
            "price": price,
            "tiers": tiers,
            "size": size,
            "flavor": flavor,
            "filename": filename,
            "url": img_url
        })
        continue

    try:
        req = urllib.request.Request(img_url, headers=headers)
        with urllib.request.urlopen(req, timeout=12) as resp, open(filepath, "wb") as f:
            f.write(resp.read())
        size_kb = os.path.getsize(filepath) / 1024
        print(f"[{idx:02d}/{len(unsplash_photos)}] OK: {name} ({size_kb:.1f} KB)")
        success_count += 1
        catalog.append({
            "id": cake_id,
            "name": name,
            "category": cat,
            "price": price,
            "tiers": tiers,
            "size": size,
            "flavor": flavor,
            "filename": filename,
            "url": img_url
        })
        time.sleep(0.05)
    except Exception as e:
        print(f"[{idx:02d}/{len(unsplash_photos)}] FAIL {name}: {e}")

catalog_path = os.path.join(output_dir, "cake_catalog_dataset.json")
with open(catalog_path, "w", encoding="utf-8") as f:
    json.dump(catalog, f, ensure_ascii=False, indent=2)

print(f"\n==========================================")
print(f"Successfully collected {len(catalog)} high-res cake images!")
print(f"Saved catalog to: {catalog_path}")
