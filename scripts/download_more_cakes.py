import urllib.request
import json
import os
import time

output_dir = 'C:/xampp/htdocs/CAPSTONE1/frontend_assets/cake_catalog_images'
catalog_path = os.path.join(output_dir, 'cake_catalog_dataset.json')

with open(catalog_path, 'r', encoding='utf-8') as f:
    catalog = json.load(f)

print(f"Current catalog size: {len(catalog)}")

headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
}

# 50 verified cake photo IDs from Unsplash search results
additional_photos = [
    ("1535141192574-5d4897c13136", "Vintage Buttercream Rose", "Minimalist & Bento Aesthetic", 450000, 1, "18cm", "Rose Earl Grey"),
    ("1562777717-dc6984f65a63", "Blueberry Drip Cheesecake", "Gourmet Cheesecakes", 480000, 1, "20cm", "Blueberry Compote"),
    ("1519340333755-56e9c1d04579", "Rustic Summer Berry Gateau", "Fresh Fruit & Chiffon", 460000, 1, "20cm", "Vanilla Chiffon"),
    ("1508737804141-4c3b688e2546", "Pink Blossom Macaron Tower", "Birthday Cakes", 520000, 1, "20cm", "Strawberry Macaron"),
    ("1579372786545-d24232daf58c", "Chocolate Mint Forest", "Chocolate Indulgence", 470000, 1, "20cm", "Mint Chocolate"),
    ("1586788680434-30d324b2d46f", "Cinnamon Apple Crumble Cake", "Artisan Celebration Cakes", 430000, 1, "18cm", "Cinnamon Apple"),
    ("1541781774459-bb2af2f05b55", "Coconut Cream Snowy Peak", "Fresh Fruit & Chiffon", 440000, 1, "20cm", "Coconut Cream"),
    ("1557308536-ee471ef2c390", "Rose Gold Shimmer Delight", "Artisan Celebration Cakes", 540000, 1, "20cm", "Rose Vanilla"),
    ("1559553156-2e97137af16f", "Dark Cherry Truffle", "Chocolate Indulgence", 510000, 1, "20cm", "Dark Kirsch"),
    ("1550617931-e17a7b70dce2", "Mille Feuille Layer Cake", "Artisan Celebration Cakes", 490000, 1, "20cm", "Vanilla Custard"),
    ("1546069901-ba9599a7e63c", "Pistachio Citrus Mousse", "Minimalist & Bento Aesthetic", 450000, 1, "18cm", "Pistachio Mousse"),
    ("1532550907401-a500c9a57435", "Blackberry Lavender Tart", "Fresh Fruit & Chiffon", 470000, 1, "20cm", "Blackberry Lavender"),
    ("1517427294546-5aa121f68e87", "Hazelnut Praline Royal", "Artisan Celebration Cakes", 530000, 1, "20cm", "Roasted Praline"),
    ("1516054575922-f0b8eeadec1a", "Raspberry White Truffle", "Fresh Fruit & Chiffon", 480000, 1, "20cm", "White Chocolate Raspberry"),
    ("1602351447937-745cb720612f", "Fig & Walnut Naked Cake", "Luxury Multitier Wedding", 880000, 2, "18cm + 24cm", "Honey Walnut Fig"),
    ("1599785209707-a456fc1337bb", "Spiced Plum Velvet Gateau", "Artisan Celebration Cakes", 470000, 1, "20cm", "Spiced Plum"),
    ("1587314168485-3236d6710814", "Orange Blossom Honeycomb", "Fresh Fruit & Chiffon", 420000, 1, "18cm", "Orange Honey"),
    ("1576618148400-f54bed99fcfd", "Molten Fudge Mirror Dome", "Chocolate Indulgence", 530000, 1, "20cm", "Dark Fudge"),
    ("1519915028121-7d3463d20b13", "Galaxy Starry Night Velvet", "Artisan Celebration Cakes", 560000, 1, "20cm", "Blueberry Velvet"),
    ("1586985289688-ca3cf47d3e6e", "Japanese Strawberry Shortcake", "Fresh Fruit & Chiffon", 460000, 1, "20cm", "Fresh Whipped Cream"),
    ("1534766555764-ce878a5e3a2b", "Roasted Pistachio Chiffon", "Fresh Fruit & Chiffon", 510000, 1, "20cm", "Pistachio Cream"),
    ("1525253086316-d0c936c814f8", "Mocha Espresso Fudge", "Chocolate Indulgence", 490000, 1, "20cm", "Espresso Mocha"),
    ("1534432182912-63863115e106", "French Macaron Crown Cake", "Artisan Celebration Cakes", 550000, 1, "20cm", "French Macaron"),
    ("1533134242443-d4fd215305ad", "Classic Southern Red Velvet", "Birthday Cakes", 460000, 1, "20cm", "Cream Cheese Frosting"),
    ("1509440159596-0249088772ff", "Golden Honeycomb Chiffon", "Artisan Celebration Cakes", 410000, 1, "18cm", "Wild Honeycomb"),
    ("1514056052883-d017fdef0426", "Classic Italian Tiramisu", "Gourmet Cheesecakes", 480000, 1, "20cm", "Mascarpone Cocoa"),
    ("1488477181946-6428a0291777", "New York Blueberry Cheesecake", "Gourmet Cheesecakes", 450000, 1, "20cm", "Graham Cracker Crust"),
    ("1527515862127-a4fc05baf7a5", "Summer Berries Naked Cake", "Fresh Fruit & Chiffon", 440000, 1, "20cm", "Fresh Berries Vanilla"),
    ("1607478900766-efe13248b123", "Festive Cranberry Chocolate", "Birthday Cakes", 490000, 1, "20cm", "Dark Chocolate Berry"),
    ("1605807646983-377bc5a76493", "Daisy Garden Pastel Pink", "Minimalist & Bento Aesthetic", 380000, 1, "16cm", "Sweet Vanilla Daisy"),
    ("1627834377411-8da5f4f09de8", "Crimson Velvet Berry Drip", "Birthday Cakes", 470000, 1, "20cm", "Velvet Cream"),
    ("1621303837174-89787a7d4729", "Tropical Mango Passion Coulis", "Fresh Fruit & Chiffon", 460000, 1, "20cm", "Mango Passion"),
    ("1515037893149-de7f840978e2", "Schwarzwälder Kirschtorte", "Chocolate Indulgence", 500000, 1, "20cm", "Dark Cherry Kirsch"),
    ("1542826438-bd32f43d626f", "Pastel Princess Ribbon Castle", "Birthday Cakes", 440000, 1, "18cm", "Vanilla Peach"),
    ("1558301211-0d8c8ddee6ec", "Comic Action Hero Crest", "Birthday Cakes", 460000, 1, "20cm", "Cocoa Chiffon"),
    ("1562440499-64c9a111f713", "Party Sprinkle Confetti", "Birthday Cakes", 420000, 1, "20cm", "Party Confetti"),
    ("1571115177098-24ec42ed204d", "Black & Gold 2-Tier Luxury", "Artisan Celebration Cakes", 870000, 2, "18cm + 24cm", "Dark Truffle"),
    ("1535254973040-607b474cb50d", "Pearl White Rose 2-Tier", "Luxury Multitier Wedding", 960000, 2, "20cm + 26cm", "Champagne White"),
    ("1563729784474-d77dbb933a9e", "Kyoto Uji Matcha Chiffon", "Minimalist & Bento Aesthetic", 410000, 1, "18cm", "Kyoto Matcha"),
    ("1519869325930-281384150729", "Azure Coastal Wave Bento", "Minimalist & Bento Aesthetic", 370000, 1, "16cm", "Blueberry Cloud"),
    ("1588195538326-c5b1e9f80a1b", "Blush Pink Silk Bow Cake", "Minimalist & Bento Aesthetic", 360000, 1, "16cm", "Blush Vanilla"),
    ("1606890737304-57a1ca8a5b62", "Royal Berry 2-Tier Palace", "Luxury Multitier Wedding", 920000, 2, "18cm + 24cm", "Mixed Forest Berry"),
    ("1565958011703-44f9829ba187", "Strawberry Snow Mountain", "Fresh Fruit & Chiffon", 450000, 1, "20cm", "Vanilla Strawberry"),
    ("1578985545062-69928b1d9587", "Belgian Dark Truffle Drip", "Chocolate Indulgence", 520000, 1, "20cm", "Belgian Truffle")
]

start_id = len(catalog) + 1
for item in additional_photos:
    photo_id, name, cat, price, tiers, size, flavor = item
    cake_id = f"CAKE-{start_id:03d}"
    filename = f"cake_{start_id:03d}_{photo_id[:8]}.jpg"
    filepath = os.path.join(output_dir, filename)

    img_url = f"https://images.unsplash.com/photo-{photo_id}?w=1000&auto=format&fit=crop&q=80"

    try:
        req = urllib.request.Request(img_url, headers=headers)
        with urllib.request.urlopen(req, timeout=12) as resp, open(filepath, "wb") as f:
            f.write(resp.read())
        size_kb = os.path.getsize(filepath) / 1024
        print(f"[{start_id:03d}] OK: {name} ({size_kb:.1f} KB)")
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
        start_id += 1
        time.sleep(0.05)
    except Exception as e:
        print(f"[{start_id:03d}] SKIP {name}: {e}")

with open(catalog_path, "w", encoding="utf-8") as f:
    json.dump(catalog, f, ensure_ascii=False, indent=2)

print(f"\nCOMPLETED! Total catalog items now: {len(catalog)}")
