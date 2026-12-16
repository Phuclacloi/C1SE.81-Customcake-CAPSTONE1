import re
import unicodedata
from typing import Any, Dict, List, Optional, Tuple

VALID_OCCASIONS: Tuple[str, ...] = (
    "Teachers' Day Celebration",
    "Birthday",
    "Wedding Banquet",
    "Anniversary",
    "Celebration & Party",
    "Corporate & School Event",
    "Gratitude & Appreciation",
)

VALID_FROSTINGS: Tuple[str, ...] = (
    "Blush Pink",
    "Pastel Rose",
    "Ruby Red",
    "Peach Apricot",
    "Butter Cream",
    "Pastel Lemon",
    "Fresh Mint",
    "Sage Green",
    "Sky Blue",
    "Baby Lavender",
    "Dusty Lilac",
    "Pure White",
    "Soft Ganache",
)

VALID_SPONGES: Tuple[str, ...] = (
    "Valrhona Chocolate 70%",
    "Vanille de Madagascar",
    "Red Velvet & Cream Cheese",
    "Kyoto Uji Matcha Organic",
    "Earl Grey Lavender Infusion",
)

VALID_DIAMETERS: Tuple[int, ...] = (16, 20, 24, 28)

_LOWERCASE_GREETING_PARTICLES = frozenset(
    {
        "cua", "cho", "be", "em", "anh", "chi", "ban", "co", "chu", "bac",
        "ong", "ba", "thay", "me", "bo", "con", "va", "voi", "ngay",
    }
)

_GREETING_STOP_BOUNDARY = re.compile(
    r"(?:"
    r"[,.;!\n\r()\"]|"
    r"\s+(?:"
    r"mau|tone|tong|vi|cot|nhan|sponge|flavor|size|duong\s+kinh|"
    r"chu\s+de|phong\s+cach|theme|kieu|dang|hinh|"
    r"banh\s+(?:mau|vi|chu\s+de)|"
    r"voi\s+(?:mau|tone|tong|vi|chu\s+de|size|\d+\s*tang)|"
    r"(?:\d+|mot|hai|ba|bon|nam|sau)\s*tang|"
    r"\d+\s*cm"
    r")\b"
    r")",
    re.IGNORECASE,
)

_EXPLICIT_GREETING_PATTERNS: Tuple[re.Pattern[str], ...] = (
    re.compile(
        r"\b(?:ghi\s+chu|viet\s+chu|in\s+chu|khac\s+chu|dong\s+chu|"
        r"ghi\s+loi\s+chuc|viet\s+loi\s+chuc|loi\s+chuc|chu\s+tren\s+banh|"
        r"inscription|lettering)\s*(?:la\s+|:\s*|-\s*|[“\"']\s*)?",
        re.IGNORECASE,
    ),
    re.compile(r"\b(?:ghi|viet)\s+[“\"']", re.IGNORECASE),
)

_NATURAL_WISH_PATTERNS: Tuple[Tuple[re.Pattern[str], Optional[str]], ...] = (
    (re.compile(r"\bchuc\s+mung\s+sinh\s+nhat\b\s+", re.IGNORECASE), "Birthday"),
    (re.compile(r"\bhappy\s+birthday\b\s+", re.IGNORECASE), "Birthday"),
    (re.compile(r"\bhappy\s+anniversary\b(?:\s+|$)", re.IGNORECASE), "Anniversary"),
    (re.compile(r"\bhappy\s+wedding\b(?:\s+|$)", re.IGNORECASE), "Wedding Banquet"),
    (
        re.compile(
            r"\bchuc\s+mung\s+(?:ngay\s+nha\s+giao(?:\s+viet\s+nam)?(?:\s+20[/-]11)?)\b",
            re.IGNORECASE,
        ),
        "Teachers' Day Celebration",
    ),
    (re.compile(r"\bchuc\s+mung\s+ky\s+niem\b\s+", re.IGNORECASE), "Anniversary"),
    (re.compile(r"\bchuc\s+mung\s+(?:dam\s+cuoi|hanh\s+phuc)\b(?:\s+|$)", re.IGNORECASE), "Wedding Banquet"),
)


def _strip_accents(text: str) -> str:
    if not text:
        return ""
    text = text.replace("đ", "d").replace("Đ", "D")
    nfd = unicodedata.normalize("NFD", text)
    return "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn")


def _to_ascii_1to1(text: str) -> Tuple[str, str]:
    """Return (NFC original text, accent-stripped ASCII text) with identical character indices."""
    nfc = unicodedata.normalize("NFC", text or "")
    out_chars: List[str] = []
    for ch in nfc:
        if ch == "đ":
            out_chars.append("d")
        elif ch == "Đ":
            out_chars.append("D")
        else:
            stripped = "".join(
                c for c in unicodedata.normalize("NFD", ch) if unicodedata.category(c) != "Mn"
            )
            out_chars.append(stripped[0] if stripped else " ")
    return nfc, "".join(out_chars)


def _mask_span(text: str, start: int, end: int) -> str:
    return text[:start] + (" " * max(0, end - start)) + text[end:]


def _mask_pattern(nfc_text: str, ascii_text: str, pattern: re.Pattern[str]) -> Tuple[str, str]:
    for match in pattern.finditer(ascii_text):
        nfc_text = _mask_span(nfc_text, match.start(), match.end())
        ascii_text = _mask_span(ascii_text, match.start(), match.end())
    return nfc_text, ascii_text


def _mask_nfc_pattern(nfc_text: str, ascii_text: str, pattern: re.Pattern[str]) -> Tuple[str, str]:
    for match in pattern.finditer(nfc_text):
        nfc_text = _mask_span(nfc_text, match.start(), match.end())
        ascii_text = _mask_span(ascii_text, match.start(), match.end())
    return nfc_text, ascii_text


def _format_greeting(raw_greeting: str) -> str:
    cleaned = re.sub(r"\s+", " ", raw_greeting.strip().strip("\"'“”")).strip()
    if not cleaned:
        return ""

    if any(ch.isupper() for ch in cleaned):
        return cleaned[0].upper() + cleaned[1:]

    words = cleaned.split(" ")
    ascii_words = [_strip_accents(w).lower() for w in words]

    if len(ascii_words) >= 4 and ascii_words[:4] == ["chuc", "mung", "sinh", "nhat"]:
        prefix = " ".join([words[0].capitalize(), words[1], words[2], words[3]])
        tail: List[str] = []
        for idx, (w, aw) in enumerate(zip(words[4:], ascii_words[4:])):
            has_more = idx < (len(words[4:]) - 1)
            if has_more and aw in _LOWERCASE_GREETING_PARTICLES:
                tail.append(w.lower())
            else:
                tail.append(w.capitalize())
        return f"{prefix} {' '.join(tail)}".strip()

    if len(ascii_words) >= 2 and ascii_words[:2] == ["happy", "birthday"]:
        tail = [w.capitalize() for w in words[2:]]
        return " ".join(["Happy", "Birthday", *tail]).strip()

    formatted: List[str] = []
    for idx, (w, aw) in enumerate(zip(words, ascii_words)):
        if idx == 0:
            formatted.append(w.capitalize())
        elif idx < len(words) - 1 and aw in _LOWERCASE_GREETING_PARTICLES:
            formatted.append(w.lower())
        else:
            formatted.append(w.capitalize())
    return " ".join(formatted)


def _extract_greeting_and_mask(nfc: str, ascii_text: str) -> Tuple[str, Optional[str], str, str]:
    """
    Extract explicit or natural greeting inscription and mask the entire span
    from both nfc and ascii_text so person names (Trang, Hồng, Cam, Đô) never leak into specs.
    """
    ascii_lower = ascii_text.lower()

    for pat in _EXPLICIT_GREETING_PATTERNS:
        m = pat.search(ascii_lower)
        if not m:
            continue
        content_start = m.end()
        tail_ascii = ascii_lower[content_start:]
        stop_m = _GREETING_STOP_BOUNDARY.search(tail_ascii)
        content_end = content_start + (stop_m.start() if stop_m else len(tail_ascii))

        mask_end = content_end
        if content_end < len(nfc) and nfc[content_end] in "\"'”":
            mask_end += 1

        raw_piece = nfc[content_start:content_end].strip().strip("\"'“”").strip()
        if len(raw_piece) >= 1:
            lettering = _format_greeting(raw_piece)
            masked_nfc = _mask_span(nfc, m.start(), mask_end)
            masked_ascii = _mask_span(ascii_text, m.start(), mask_end)
            return lettering, None, masked_nfc, masked_ascii

    for pat, implied_occ in _NATURAL_WISH_PATTERNS:
        m = pat.search(ascii_lower)
        if not m:
            continue
        tail_ascii = ascii_lower[m.end():]
        stop_m = _GREETING_STOP_BOUNDARY.search(tail_ascii)
        span_end = m.end() + (stop_m.start() if stop_m else len(tail_ascii))
        raw_wish = nfc[m.start():span_end].strip().strip("\"'“”").strip()
        if pat.pattern.endswith(r"\s+") and span_end <= m.end():
            continue
        if len(raw_wish) >= 3:
            lettering = _format_greeting(raw_wish)
            masked_nfc = _mask_span(nfc, m.start(), span_end)
            masked_ascii = _mask_span(ascii_text, m.start(), span_end)
            return lettering, implied_occ, masked_nfc, masked_ascii

    return "", None, nfc, ascii_text


# Optional lightweight color/occasion hint helpers (NEVER restrict open-ended theme_raw)
_OPTIONAL_COLOR_HINTS: Tuple[Tuple[str, re.Pattern[str], Optional[str], Optional[str], Optional[str]], ...] = (
    (
        "doraemon",
        re.compile(r"\b(?:doraemon|doremon|doreamon|do[\s-]*re[\s-]*mon|nobita|shizuka|xuka)\b", re.IGNORECASE),
        "Sky Blue",
        None,
        None,
    ),
    (
        "spiderman",
        re.compile(r"\b(?:spiderman|spider-man|spider\s+man|nguoi\s+nhen)\b", re.IGNORECASE),
        "Ruby Red",
        None,
        None,
    ),
    (
        "batman",
        re.compile(r"\b(?:batman|bat-man|nguoi\s+doi)\b", re.IGNORECASE),
        "Soft Ganache",
        None,
        None,
    ),
    (
        "minion",
        re.compile(r"\bminions?\b", re.IGNORECASE),
        "Pastel Lemon",
        None,
        None,
    ),
    (
        "elsa",
        re.compile(r"\b(?:elsa|frozen|nu\s+hoang\s+bang\s+gia|cong\s+chua\s+tuyet)\b", re.IGNORECASE),
        "Sky Blue",
        None,
        None,
    ),
    (
        "naruto",
        re.compile(r"\b(?:naruto|ninja)\b", re.IGNORECASE),
        "Peach Apricot",
        None,
        None,
    ),
    (
        "rose",
        re.compile(r"\b(?:hoa\s+hong|roses?|floral|botanical|vuon\s+hoa|bo\s+hoa)\b", re.IGNORECASE),
        "Pastel Rose",
        None,
        None,
    ),
    (
        "teachers_day",
        re.compile(r"\b(?:nha\s+giao|thay\s+co|co\s+giao|giao\s+vien|20/11|20-11|teachers?\s*day|teacher)\b", re.IGNORECASE),
        "Pastel Lemon",
        "Teachers' Day Celebration",
        "Earl Grey Lavender Infusion",
    ),
    (
        "princess",
        re.compile(r"\b(?:cong\s+chua|princess|barbie|tiara|vuong\s+mien)\b", re.IGNORECASE),
        "Blush Pink",
        None,
        None,
    ),
    (
        "wedding",
        re.compile(r"\b(?:dam\s+cuoi|tiec\s+cuoi|banh\s+cuoi|hon\s+le|co\s+dau|chu\s+re|wedding|bridal)\b", re.IGNORECASE),
        "Pure White",
        "Wedding Banquet",
        "Valrhona Chocolate 70%",
    ),
)

_SPONGE_RULES: Tuple[Tuple[str, re.Pattern[str], str], ...] = (
    (
        "Kyoto Uji Matcha Organic",
        re.compile(r"\b(?:vi|cot|nhan|huong|banh)?\s*(?:matcha|tra\s+xanh|uji)\b", re.IGNORECASE),
        "Organic Uji matcha chiffon sponge selected from your description",
    ),
    (
        "Red Velvet & Cream Cheese",
        re.compile(r"\b(?:vi|cot|nhan|huong)?\s*(?:red\s+velvet|nhung\s+do|cream\s+cheese|pho\s+mai)\b", re.IGNORECASE),
        "Classic red velvet cocoa sponge paired with cream cheese from your description",
    ),
    (
        "Earl Grey Lavender Infusion",
        re.compile(
            r"\b(?:vi|cot|nhan|huong)?\s*(?:earl\s+grey|ba\s+tuoc|tra\s+den)\b|"
            r"\b(?:vi|cot|nhan|tra)\s+(?:hoa\s+)?(?:lavender|oai\s+huong)\b",
            re.IGNORECASE,
        ),
        "Aromatic Earl Grey black tea sponge selected from your description",
    ),
    (
        "Valrhona Chocolate 70%",
        re.compile(
            r"(?<!mau\s)(?<!tone\s)(?<!tong\s)(?<!phu\s)\b(?:(?:vi|cot|nhan|huong)\s+)?(?:valrhona|socola|so\s+co\s+la|so-co-la|chocolate|choco|cacao)\b",
            re.IGNORECASE,
        ),
        "Rich Valrhona 70% dark chocolate sponge selected from your description",
    ),
    (
        "Vanille de Madagascar",
        re.compile(r"\b(?:(?:vi|cot|nhan|huong)\s+)?(?:vani|va\s+ni|vanilla|vanille|truyen\s+thong)\b", re.IGNORECASE),
        "Madagascar vanilla bean chiffon sponge selected from your description",
    ),
)

_COLOR_RULES: Tuple[Tuple[str, Optional[re.Pattern[str]], Optional[re.Pattern[str]]], ...] = (
    (
        "Sage Green",
        re.compile(r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:xanh\s+reu|xanh\s+olive|sage\s+green|olive\s+green|sage)\b", re.IGNORECASE),
        None,
    ),
    (
        "Fresh Mint",
        re.compile(
            r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:xanh\s+la\s+cay|xanh\s+la|xanh\s+luc|xanh\s+bac\s+ha|xanh\s+com|"
            r"fresh\s+mint|lime\s+green|mint\s+green|mint|green)\b",
            re.IGNORECASE,
        ),
        re.compile(r"\b(?:(?:màu|tone|tông|kem|phủ)\s+)?bạc\s+hà\b", re.IGNORECASE),
    ),
    (
        "Sky Blue",
        re.compile(
            r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:xanh\s+duong|xanh\s+nuoc\s+bien|xanh\s+bien|xanh\s+da\s+troi|xanh\s+troi|xanh\s+ngoc|"
            r"sky\s+blue|baby\s+blue|azure|cyan|blue)\b|"
            r"\b(?:mau|tone|tong|kem|phu)\s+xanh\b",
            re.IGNORECASE,
        ),
        None,
    ),
    (
        "Blush Pink",
        re.compile(r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:hong\s+phan|hong\s+nhat|blush\s+pink|pastel\s+pink|blush)\b", re.IGNORECASE),
        None,
    ),
    (
        "Pastel Rose",
        re.compile(
            r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:pastel\s+rose|hong\s+pastel|hong\s+canh\s+sen|pink)\b|"
            r"\b(?:mau|tone|tong|kem|phu)\s+hong\b",
            re.IGNORECASE,
        ),
        re.compile(r"\b(?:(?:màu|tone|tông|kem|phủ)\s+)?hồng\b", re.IGNORECASE),
    ),
    (
        "Ruby Red",
        re.compile(
            r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:ruby\s+red|do\s+ruby|do\s+tham|do\s+tuoi|crimson|ruby|red)\b|"
            r"\b(?:mau|tone|tong|kem|phu)\s+do\b",
            re.IGNORECASE,
        ),
        re.compile(r"\b(?:(?:màu|tone|tông|kem|phủ)\s+)?đỏ\b", re.IGNORECASE),
    ),
    (
        "Peach Apricot",
        re.compile(
            r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:peach\s+apricot|cam\s+dao|peach|apricot|orange)\b|"
            r"\b(?:mau|tone|tong|kem|phu)\s+cam\b",
            re.IGNORECASE,
        ),
        None,
    ),
    (
        "Butter Cream",
        re.compile(r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:butter\s*cream|kem\s+bo|mau\s+kem|kem\s+vani|mau\s+be|ivory|beige|cream)\b", re.IGNORECASE),
        None,
    ),
    (
        "Pastel Lemon",
        re.compile(
            r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:pastel\s+lemon|vang\s+nhat|vang\s+chanh|vang\s+pastel|lemon|yellow)\b|"
            r"\b(?:mau|tone|tong|kem|phu)\s+vang\b",
            re.IGNORECASE,
        ),
        re.compile(r"\b(?:(?:màu|tone|tông|kem|phủ)\s+)?vàng\b", re.IGNORECASE),
    ),
    (
        "Dusty Lilac",
        re.compile(r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:dusty\s+lilac|tim\s+khoi|tim\s+tram|lilac|mauve)\b", re.IGNORECASE),
        None,
    ),
    (
        "Baby Lavender",
        re.compile(
            r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:baby\s+lavender|tim\s+oai\s+huong|tim\s+nhat|tim\s+pastel|lavender|purple|violet)\b|"
            r"\b(?:mau|tone|tong|kem|phu)\s+tim\b",
            re.IGNORECASE,
        ),
        re.compile(r"\b(?:(?:màu|tone|tông|kem|phủ)\s+)?tím\b", re.IGNORECASE),
    ),
    (
        "Pure White",
        re.compile(
            r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:pure\s+white|trang\s+tinh|trang\s+kem|trang\s+sua|white)\b|"
            r"\b(?:mau|tone|tong|kem|phu)\s+trang\b",
            re.IGNORECASE,
        ),
        re.compile(r"\b(?:(?:màu|tone|tông|kem|phủ)\s+)?trắng\b", re.IGNORECASE),
    ),
    (
        "Soft Ganache",
        re.compile(
            r"\b(?:(?:mau|tone|tong|kem|phu)\s+)?(?:soft\s+ganache|ganache|nau\s+den|nau\s+dam|black)\b|"
            r"\b(?:mau|tone|tong|kem|phu)\s+(?:den|socola|nau)\b",
            re.IGNORECASE,
        ),
        re.compile(r"\b(?:(?:màu|tone|tông|kem|phủ)\s+)?đen\b", re.IGNORECASE),
    ),
)

_OCCASION_RULES: Tuple[Tuple[str, re.Pattern[str], str], ...] = (
    (
        "Wedding Banquet",
        re.compile(
            r"\b(?:dam\s+cuoi|tiec\s+cuoi|banh\s+cuoi|hon\s+le|co\s+dau|chu\s+re|wedding|bridal|cuoi)\b",
            re.IGNORECASE,
        ),
        "Tailored for a ceremonial wedding banquet celebration",
    ),
    (
        "Teachers' Day Celebration",
        re.compile(
            r"\b(?:nha\s+giao|thay\s+co|co\s+giao|giao\s+vien|20/11|20-11|teachers?\s*day|teacher)\b",
            re.IGNORECASE,
        ),
        "National educator tribute celebration honoring teachers and mentors",
    ),
    (
        "Anniversary",
        re.compile(r"\b(?:ky\s+niem|anniversary|valentine|ngay\s+cuoi)\b", re.IGNORECASE),
        "Romantic commemorative celebration honoring shared milestones",
    ),
    (
        "Corporate & School Event",
        re.compile(
            r"\b(?:cong\s+ty|doanh\s+nghiep|su\s+kien|khai\s+truong|tot\s+nghiep|hop\s+lop|"
            r"corporate|company|graduation|school\s+event)\b",
            re.IGNORECASE,
        ),
        "Structured celebratory cake suited for corporate or school gatherings",
    ),
    (
        "Gratitude & Appreciation",
        re.compile(
            r"\b(?:tri\s+an|cam\s+on|biet\s+on|ngay\s+cua\s+me|ngay\s+cua\s+cha|"
            r"20/10|8/3|quoc\s+te\s+phu\s+nu|appreciation|gratitude|mother'?s\s+day|father'?s\s+day)\b",
            re.IGNORECASE,
        ),
        "Thoughtful gratitude and appreciation celebration",
    ),
    (
        "Birthday",
        re.compile(
            r"\b(?:sinh\s+nhat|thoi\s+noi|day\s+thang|mung\s+tho|mung\s+\d{1,3}\s+tuoi|\d{1,3}\s+tuoi|birthday|bday)\b",
            re.IGNORECASE,
        ),
        "Joyful birthday celebration tailored for family and friends",
    ),
)

# Subtraction patterns for extracting open-ended theme_raw directly from customer's words
_THEME_SUBTRACT_BOILERPLATE = re.compile(
    r"\b(?:"
    r"tao\s+chiec\s+banh|tao\s+banh|lam\s+chiec\s+banh|lam\s+banh|"
    r"thiet\s+ke\s+banh|dat\s+banh|ve\s+banh|tao|lam|thiet\s+ke|dat|ve|"
    r"cho\s+toi|cho\s+minh|giup\s+toi|giup\s+minh|muon|can|giup|"
    r"mot\s+chiec|mot\s+cai|chiec|cai|"
    r"banh\s+kem|banh\s+sinh\s+nhat|banh\s+cuoi|banh\s+ky\s+niem|banh|cake|"
    r"theo\s+chu\s+de|chu\s+de|phong\s+cach|theme|mau\s+sac|"
    r"nhe|nha|a"
    r")\b",
    re.IGNORECASE,
)

_THEME_SUBTRACT_SPEC_BITS = re.compile(
    r"\b(?:"
    r"(?:\d+|mot|hai|ba|bon|nam|sau)\s*tang|\d+\s*tiers?|"
    r"(?:size|duong\s+kinh|kich\s+thuoc)\s*\d{1,3}\s*(?:cm)?|"
    r"\d{1,3}\s*cm|"
    r"(?:danh\s+cho|cho|tang)\s+(?:be(?:\s+trai|\s+gai)?|em\s+be|con(?:\s+trai|\s+gai)?|chau|ban(?:\s+trai|\s+gai)?|anh|chi|em|me|bo|ba|ong|thay|co|nguoi\s+yeu|vo|chong)(?:\s+\d{1,3}\s+tuoi)?|"
    r"mung\s+\d{1,3}\s+tuoi|\d{1,3}\s*tuoi|"
    r"(?:mau|tone|tong)\s+(?:sac|gi)?|"
    r"(?:vi|cot|nhan)\s+(?:banh)?|"
    r"sinh\s+nhat|thoi\s+noi|day\s+thang|mung\s+tho|ky\s+niem|tiec\s+cuoi|dam\s+cuoi|nha\s+giao|20/11|20-11|"
    r"birthday|bday|wedding|anniversary"
    r")\b",
    re.IGNORECASE,
)

_EDGE_DANGLING_PREPOSITIONS = frozenset(
    {"cua", "ve", "voi", "va", "la", "lam", "o", "trong", "cho", "tang", "mau", "theo", "hinh", "kieu", "dang"}
)

# Optional compact VI->EN gloss helper to enrich offline theme_en cleanly while NEVER erasing unseen words
_OFFLINE_MOTIF_GLOSS: Tuple[Tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\b(?:nobita)\b", re.IGNORECASE), "Nobita and Doraemon character celebration with edible 3D figurines and fluffy clouds"),
    (re.compile(r"\b(?:doraemon|doremon|doreamon|do[\s-]*re[\s-]*mon)\b", re.IGNORECASE), "Doraemon character celebration with edible 3D sugar figurine and fluffy clouds"),
    (re.compile(r"\b(?:shizuka|xuka)\b", re.IGNORECASE), "Shizuka and Doraemon character celebration with edible 3D sugar figurines"),
    (re.compile(r"\b(?:xe\s+o\s+to|o\s+to|oto|xe\s+hoi|sieu\s+xe|xe\s+dua|dua\s+xe|mcqueen|g-?wagon|audi)\b", re.IGNORECASE), "miniature 3D edible toy cars and race cars cruising along a piped fondant race track with checkered flags"),
    (re.compile(r"\b(?:may\s+xuc|xe\s+cau|can\s+cau|xe\s+ui|xe\s+ben|cong\s+trinh)\b", re.IGNORECASE), "3D edible yellow construction excavator and crane toppers with cookie dirt mounds"),
    (re.compile(r"\b(?:phi\s+hanh\s+gia)\b", re.IGNORECASE), "3D fondant astronaut figurine"),
    (re.compile(r"\b(?:ten\s+lua)\b", re.IGNORECASE), "sleek retro space rocket topper"),
    (re.compile(r"\b(?:vu\s+tru|ngan\s+ha|hanh\s+tinh)\b", re.IGNORECASE), "space planets, stars, and galaxy sugar accents"),
    (re.compile(r"\b(?:gau\s+pooh|winnie(?:\s+the\s+pooh)?|pooh)\b", re.IGNORECASE), "cute 3D fondant Winnie the Pooh figurine with honey pot"),
    (re.compile(r"\b(?:gau\s+bong|chu\s+gau|con\s+gau|gau\s+nau)\b", re.IGNORECASE), "sculpted cute 3D fondant teddy bear figurine"),
    (re.compile(r"\b(?:meo\s+con|chu\s+meo|con\s+meo)\b", re.IGNORECASE), "cute handcrafted 3D fondant kitten figurine"),
    (re.compile(r"\b(?:gau\s+tho|tho\s+con|con\s+tho)\b", re.IGNORECASE), "cute handcrafted 3D fondant bunny figurine"),
    (re.compile(r"\b(?:khung\s+long)\b", re.IGNORECASE), "cute 3D fondant baby dinosaurs and tropical palm leaves"),
    (re.compile(r"\b(?:dan\s+guitar(?:\s+acoustic)?|guitar(?:\s+acoustic)?)\b", re.IGNORECASE), "handcrafted 3D edible acoustic guitar topper"),
    (re.compile(r"\b(?:dan\s+piano|piano)\b", re.IGNORECASE), "handcrafted 3D edible grand piano and musical note toppers"),
    (re.compile(r"\b(?:not\s+nhac|am\s+nhac)\b", re.IGNORECASE), "piped sugar musical notes"),
    (re.compile(r"\b(?:hoa\s+huong\s+duong)\b", re.IGNORECASE), "handcrafted edible golden sunflowers"),
    (re.compile(r"\b(?:hoa\s+hong)\b", re.IGNORECASE), "artisanal handcrafted pastel sugar roses"),
    (re.compile(r"\b(?:hoa\s+cuc)\b", re.IGNORECASE), "delicate piped white daisy blossoms"),
    (re.compile(r"\b(?:bong\s+da|trai\s+bong|san\s+co)\b", re.IGNORECASE), "3D black-and-white edible fondant soccer ball on buttercream grass tufts"),
    (re.compile(r"\b(?:nang\s+tien\s+ca|tien\s+ca)\b", re.IGNORECASE), "iridescent handcrafted sugar mermaid tail and pearl seashells"),
    (re.compile(r"\b(?:tau\s+ngam)\b", re.IGNORECASE), "3D fondant miniature submarine topper"),
    (re.compile(r"\b(?:may\s+bay|phi\s+co)\b", re.IGNORECASE), "3D fondant airplane topper with fluffy sugar clouds"),
    (re.compile(r"\b(?:nguoi\s+nhen|spiderman|spider-man)\b", re.IGNORECASE), "Spider-Man superhero emblem and piped web lattice"),
    (re.compile(r"\b(?:nguoi\s+doi|batman)\b", re.IGNORECASE), "Batman dark knight emblem and skyline accents"),
    (re.compile(r"\b(?:cong\s+chua|vuong\s+mien)\b", re.IGNORECASE), "royal princess tiara crown and sugar pearl accents"),
    (re.compile(r"\b(?:ky\s+lan|unicorn)\b", re.IGNORECASE), "pastel handcrafted 3D unicorn horn and rainbow cloud toppers"),
    (re.compile(r"\b(?:cho\s+cuu\s+ho|paw\s+patrol)\b", re.IGNORECASE), "cute 3D fondant rescue puppy toppers"),
    (re.compile(r"\b(?:bi\s+ngo|halloween)\b", re.IGNORECASE), "playful fondant pumpkin and cute smiling sugar ghost toppers"),
    (re.compile(r"\b(?:thay\s+co|co\s+giao|giao\s+vien|nha\s+giao)\b", re.IGNORECASE), "Vietnamese Teachers' Day 20/11 educator tribute with edible open book, quill, and blossoms"),
)

_CONNECTOR_SPLIT_RE = re.compile(
    r"\s*(?:,|;|\+|\bket\s+hop(?:\s+voi)?\b|\bmix(?:\s+voi)?\b|\bva\b|\bvoi\b|\bcung\b|\band\b|\bwith\b)\s*",
    re.IGNORECASE,
)


def _detect_optional_hints(scan_ascii: str) -> Tuple[str, Optional[str], Optional[str], Optional[str]]:
    """Lightweight optional color/occasion hints without constraining open-ended theme_raw."""
    for slug, pat, default_frost, implied_occ, default_sponge in _OPTIONAL_COLOR_HINTS:
        if pat.search(scan_ascii):
            return slug, default_frost, implied_occ, default_sponge
    return "open", None, None, None


def _trim_edge_prepositions(text: str) -> str:
    cleaned = re.sub(r"[,.;:!?/+\-&()\"'“”]+", " ", text)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if not cleaned:
        return ""
    tokens = cleaned.split(" ")
    while tokens and _strip_accents(tokens[0]).lower() in _EDGE_DANGLING_PREPOSITIONS:
        tokens.pop(0)
    while tokens and _strip_accents(tokens[-1]).lower() in _EDGE_DANGLING_PREPOSITIONS:
        tokens.pop()
    result = " ".join(tokens).strip()
    alpha_chars = re.findall(r"[A-Za-zÀ-ỹ0-9]", result)
    return result if len(alpha_chars) >= 2 else ""


def _extract_theme_raw(
    scan_nfc: str,
    scan_ascii: str,
    matched_color_spans: List[Tuple[int, int]],
    matched_sponge_spans: List[Tuple[int, int]],
) -> str:
    """
    Open-ended Direct Subtraction theme extractor.
    Subtracts ONLY matched color spans, matched sponge spans, tier/size tokens,
    standalone occasion words, and request boilerplate — preserving ANY customer theme intact!
    """
    rem_nfc, rem_ascii = scan_nfc, scan_ascii

    for start, end in matched_color_spans:
        rem_nfc = _mask_span(rem_nfc, start, end)
        rem_ascii = _mask_span(rem_ascii, start, end)

    for start, end in matched_sponge_spans:
        rem_nfc = _mask_span(rem_nfc, start, end)
        rem_ascii = _mask_span(rem_ascii, start, end)

    rem_nfc, rem_ascii = _mask_pattern(rem_nfc, rem_ascii, _THEME_SUBTRACT_BOILERPLATE)
    rem_nfc, rem_ascii = _mask_pattern(rem_nfc, rem_ascii, _THEME_SUBTRACT_SPEC_BITS)

    return _trim_edge_prepositions(rem_nfc)


def _enrich_chunk_en(chunk_nfc: str) -> str:
    """Enrich a single motif chunk in English while preserving any unseen words verbatim."""
    _, chunk_ascii = _to_ascii_1to1(chunk_nfc)
    for pat, gloss in _OFFLINE_MOTIF_GLOSS:
        if pat.search(chunk_ascii):
            # Preserve any extra unseen descriptor words alongside the gloss (e.g. 'xe ô tô thể thao')
            rem_nfc, _ = _mask_pattern(chunk_nfc, chunk_ascii, pat)
            extra = _trim_edge_prepositions(rem_nfc)
            if extra:
                return f"{gloss} ({extra})"
            return gloss
    return chunk_nfc.strip()


def _build_open_theme_en(theme_raw: str, occasion: str, frosting_color: str) -> str:
    if not theme_raw:
        return _build_default_theme_en(occasion, frosting_color)

    _, raw_ascii = _to_ascii_1to1(theme_raw)
    # Split on connector boundaries using 1-to-1 indices so accented text stays intact
    chunks: List[str] = []
    last_idx = 0
    for m in _CONNECTOR_SPLIT_RE.finditer(raw_ascii):
        seg = theme_raw[last_idx:m.start()].strip()
        if seg:
            chunks.append(seg)
        last_idx = m.end()
    tail = theme_raw[last_idx:].strip()
    if tail:
        chunks.append(tail)

    if not chunks:
        chunks = [theme_raw]

    enriched_parts = [_enrich_chunk_en(ch) for ch in chunks[:3]]
    if len(enriched_parts) == 1:
        return enriched_parts[0]
    if len(enriched_parts) == 2:
        return f"{enriched_parts[0]}, combined with {enriched_parts[1]}"
    return f"{enriched_parts[0]}, combined with {enriched_parts[1]} and {enriched_parts[2]}"


def _build_default_theme_en(occasion: str, frosting_color: str) -> str:
    occasion_themes = {
        "Birthday": "Joyful bespoke birthday celebration cake with piped buttercream borders",
        "Wedding Banquet": "Classic romantic wedding celebration cake with delicate Lambeth piping",
        "Anniversary": "Romantic milestone anniversary cake with delicate buttercream accents",
        "Teachers' Day Celebration": "Vietnamese Teachers' Day 20/11 educator tribute theme with edible open book, quill, and gratitude blossoms",
        "Corporate & School Event": "Refined celebration cake for corporate or school gathering",
        "Gratitude & Appreciation": "Warm gratitude celebration cake with delicate piped floral accents",
        "Celebration & Party": f"Artisanal {frosting_color} celebration cake with delicate piped borders",
    }
    return occasion_themes.get(occasion, f"Artisanal {frosting_color} celebration cake")


def _extract_tiers_and_diameter(
    scan_ascii: str, occasion: str, max_tiers: int = 2
) -> Tuple[int, str, int, str, List[str]]:
    notes: List[str] = []
    capped_max = max(1, min(3, int(max_tiers or 2)))

    tiers: Optional[int] = None
    tiers_source = "default"
    high_tier_m = re.search(
        r"\b([4-9]|\d{2,}|bon|nam|sau|bay|tam|chin|four|five|six|seven|eight|nine)[-\s]*(?:tang|tiers?)\b",
        scan_ascii,
        re.IGNORECASE,
    )
    three_tier_m = re.search(
        r"\b(?:3|ba|three)[-\s]*(?:tang|tiers?)\b",
        scan_ascii,
        re.IGNORECASE,
    )
    two_tier_m = re.search(
        r"\b(?:2|hai|double|two)[-\s]*(?:tang|tiers?)\b|\b2-tier\b",
        scan_ascii,
        re.IGNORECASE,
    )
    one_tier_m = re.search(
        r"\b(?:1|mot|single|one)[-\s]*(?:tang|tier)\b|\b1-tier\b",
        scan_ascii,
        re.IGNORECASE,
    )

    if high_tier_m:
        tiers = capped_max
        tiers_source = "prompt"
        notes.append(
            f"Requested multi-tier structure clamped to maximum {capped_max} tiers supported by online studio."
        )
    elif three_tier_m:
        tiers_source = "prompt"
        if capped_max >= 3:
            tiers = 3
        else:
            tiers = capped_max
            notes.append(
                f"Requested multi-tier structure clamped to maximum {capped_max} tiers supported by online studio."
            )
    elif two_tier_m:
        tiers_source = "prompt"
        if capped_max >= 2:
            tiers = 2
        else:
            tiers = capped_max
            notes.append(
                f"Requested multi-tier structure clamped to maximum {capped_max} tier supported by online studio."
            )
    elif one_tier_m:
        tiers = 1
        tiers_source = "prompt"
    elif occasion == "Wedding Banquet":
        tiers = min(2, capped_max)
        tiers_source = "occasion"
    else:
        tiers = 1
        tiers_source = "default"

    diameter: Optional[int] = None
    diameter_source = "default"
    exact_diam_m = re.search(
        r"\b(16|20|24|28)\s*cm\b|\b(?:size|duong\s+kinh|co)\s*(16|20|24|28)\b",
        scan_ascii,
        re.IGNORECASE,
    )
    if exact_diam_m:
        diameter = int(exact_diam_m.group(1) or exact_diam_m.group(2))
        diameter_source = "prompt"
    else:
        any_diam_m = re.search(
            r"\b(\d{2})\s*cm\b|\b(?:size|duong\s+kinh)\s*(\d{2})\b",
            scan_ascii,
            re.IGNORECASE,
        )
        if any_diam_m:
            raw_cm = int(any_diam_m.group(1) or any_diam_m.group(2))
            if raw_cm <= 17:
                diameter = 16
            elif raw_cm <= 22:
                diameter = 20
            elif raw_cm <= 26:
                diameter = 24
            else:
                diameter = 28
            diameter_source = "prompt"
            if diameter != raw_cm:
                notes.append(f"Requested diameter {raw_cm}cm mapped to nearest studio pan size {diameter}cm.")

    if diameter is None:
        if occasion == "Wedding Banquet":
            diameter = 24
            diameter_source = "occasion"
        else:
            diameter = 20
            diameter_source = "default"

    if tiers >= 3 and diameter < 24:
        diameter = 24
        notes.append("Three-tier structure requires a minimum 24cm base diameter.")
    elif tiers == 2 and diameter < 20:
        diameter = 20
        notes.append("Two-tier structure requires a minimum 20cm base diameter.")

    return tiers, tiers_source, diameter, diameter_source, notes


def extract_specs(prompt_text: str, max_tiers: int = 2) -> Dict[str, Any]:
    """
    Deterministic conflict-safe cake specification extractor.
    Priority: prompt > theme > occasion > default.
    Theme extraction is completely open-ended (no closed theme list).
    """
    raw_text = (prompt_text or "").strip()
    nfc, ascii_text = _to_ascii_1to1(raw_text)

    # 1. Extract greeting/inscription and mask span before scanning any other specs
    lettering_text, wish_occasion, scan_nfc, scan_ascii = _extract_greeting_and_mask(nfc, ascii_text)
    lettering_source = "prompt" if lettering_text else "default"

    # 2. Lightweight optional color/occasion hints (never blocks open-ended theme_raw)
    hint_slug, theme_frosting, theme_occasion, theme_sponge = _detect_optional_hints(scan_ascii)

    # Mask legacy multi-word color-trap phrases from color scanning ("hoa hồng", "đô-rê-mon")
    color_scan_nfc, color_scan_ascii = scan_nfc, scan_ascii
    for _, t_pat, _, _, _ in _OPTIONAL_COLOR_HINTS:
        color_scan_nfc, color_scan_ascii = _mask_pattern(color_scan_nfc, color_scan_ascii, t_pat)

    # 3. Detect sponge flavor & record matched spans
    sponge_flavor: Optional[str] = None
    sponge_source = "default"
    sponge_explanation = "Signature airy Madagascar vanilla chiffon base"
    matched_sponge_spans: List[Tuple[int, int]] = []
    for cand_sponge, pat, expl in _SPONGE_RULES:
        m = pat.search(scan_ascii)
        if m:
            sponge_flavor = cand_sponge
            sponge_source = "prompt"
            sponge_explanation = expl
            matched_sponge_spans.append((m.start(), m.end()))
            color_scan_nfc, color_scan_ascii = _mask_pattern(color_scan_nfc, color_scan_ascii, pat)
            break

    # 4. Detect occasion (explicit non-greeting keywords > natural wish > hint > default)
    occasion: Optional[str] = None
    occasion_source = "default"
    occasion_explanation = "Versatile celebratory concept tailored to your gathering"
    for cand_occ, pat, expl in _OCCASION_RULES:
        if pat.search(scan_ascii):
            occasion = cand_occ
            occasion_source = "prompt"
            occasion_explanation = expl
            break

    if occasion is None and wish_occasion is not None:
        occasion = wish_occasion
        occasion_source = "prompt"
        occasion_explanation = (
            "Joyful birthday celebration tailored for family and friends"
            if wish_occasion == "Birthday"
            else f"Tailored for {wish_occasion}"
        )
    elif occasion is None and theme_occasion is not None:
        occasion = theme_occasion
        occasion_source = "theme"
        occasion_explanation = f"Tailored for {theme_occasion}"
    elif occasion is None:
        occasion = "Celebration & Party"
        occasion_source = "default"

    # 5. Detect explicit frosting color & record matched spans (for clean subtraction)
    frosting_color: Optional[str] = None
    frosting_source = "default"
    matched_color_spans: List[Tuple[int, int]] = []
    for cand_color, ascii_pat, nfc_pat in _COLOR_RULES:
        m = ascii_pat.search(color_scan_ascii) if ascii_pat is not None else None
        if m is None and nfc_pat is not None:
            m = nfc_pat.search(color_scan_nfc)
        if m is not None:
            frosting_color = cand_color
            frosting_source = "prompt"
            matched_color_spans.append((m.start(), m.end()))
            break

    if frosting_color is not None:
        frosting_explanation = f"Silky {frosting_color} buttercream palette selected from your description"
    elif theme_frosting is not None:
        frosting_color = theme_frosting
        if hint_slug in ("teachers_day", "wedding"):
            frosting_source = "occasion"
            frosting_explanation = f"Classic {theme_frosting} finish suited for {occasion}"
        else:
            frosting_source = "theme"
            frosting_explanation = f"Signature {theme_frosting} palette matched to the cake theme"
    elif occasion == "Teachers' Day Celebration":
        frosting_color = "Pastel Lemon"
        frosting_source = "occasion"
        frosting_explanation = "Warm Pastel Lemon palette suited for Teachers' Day"
    elif occasion == "Wedding Banquet":
        frosting_color = "Pure White"
        frosting_source = "occasion"
        frosting_explanation = "Pristine Pure White buttercream finish for wedding banquets"
    elif occasion == "Anniversary":
        frosting_color = "Blush Pink"
        frosting_source = "occasion"
        frosting_explanation = "Soft Blush Pink buttercream finish for romantic milestones"
    else:
        frosting_color = "Butter Cream"
        frosting_source = "default"
        frosting_explanation = "Classic Butter Cream celebration finish"

    # 6. Resolve sponge priority if not explicitly in prompt
    if sponge_flavor is None:
        if theme_sponge is not None:
            sponge_flavor = theme_sponge
            sponge_source = "occasion" if hint_slug in ("teachers_day", "wedding") else "theme"
            sponge_explanation = f"Recommended {sponge_flavor} crumb for {occasion}"
        elif occasion == "Teachers' Day Celebration":
            sponge_flavor = "Earl Grey Lavender Infusion"
            sponge_source = "occasion"
            sponge_explanation = "Aromatic bergamot black tea crumb suited for educator gatherings"
        elif occasion == "Wedding Banquet":
            sponge_flavor = "Valrhona Chocolate 70%"
            sponge_source = "occasion"
            sponge_explanation = "Structured Valrhona 70% sponge ideal for tiered wedding banquets"
        elif occasion == "Anniversary":
            sponge_flavor = "Red Velvet & Cream Cheese"
            sponge_source = "occasion"
            sponge_explanation = "Rich cocoa red velvet paired with cream cheese for milestone celebrations"
        else:
            sponge_flavor = "Vanille de Madagascar"
            sponge_source = "default"
            sponge_explanation = "Signature airy Madagascar vanilla chiffon base"

    # 7. Resolve tiers & diameter
    tiers, tiers_source, diameter_cm, diameter_source, notes = _extract_tiers_and_diameter(
        scan_ascii, occasion, max_tiers=max_tiers
    )

    if tiers >= 2:
        upper_cm = max(14, diameter_cm - 6)
        servings_txt = "24–30 servings" if tiers >= 3 else "16–20 servings"
        arch_explanation = f"{tiers} Tiers ({upper_cm}cm + {diameter_cm}cm, {servings_txt})"
    else:
        servings_map = {16: "4–6 servings", 20: "8–10 servings", 24: "12–15 servings", 28: "16–20 servings"}
        arch_explanation = f"1 Tier ({diameter_cm}cm, {servings_map.get(diameter_cm, '8–10 servings')})"

    # 8. Open-ended direct subtraction theme extraction
    theme_raw = _extract_theme_raw(
        scan_nfc=scan_nfc,
        scan_ascii=scan_ascii,
        matched_color_spans=matched_color_spans,
        matched_sponge_spans=matched_sponge_spans,
    )
    theme_en = _build_open_theme_en(theme_raw, occasion, frosting_color)
    theme_slug = hint_slug if hint_slug != "open" else ("open" if theme_raw else "custom")

    lettering_explanation = (
        "Exact custom inscription captured from your description"
        if lettering_source == "prompt"
        else "No custom plaque text specified"
    )

    specs: Dict[str, Any] = {
        "occasion": occasion,
        "occasion_explanation": occasion_explanation,
        "lettering_text": lettering_text,
        "lettering_explanation": lettering_explanation,
        "frosting_color": frosting_color,
        "frosting_explanation": frosting_explanation,
        "sponge_flavor": sponge_flavor,
        "sponge_explanation": sponge_explanation,
        "tiers": tiers,
        "diameter_cm": diameter_cm,
        "architecture_explanation": arch_explanation,
    }

    sources: Dict[str, str] = {
        "occasion": occasion_source,
        "frosting_color": frosting_source,
        "sponge_flavor": sponge_source,
        "tiers": tiers_source,
        "diameter_cm": diameter_source,
        "lettering_text": lettering_source,
    }

    explicit_extracted: Dict[str, Any] = {}
    for field in ("occasion", "frosting_color", "sponge_flavor", "tiers", "diameter_cm", "lettering_text"):
        if sources[field] == "prompt":
            explicit_extracted[field] = specs[field]

    return {
        "specs": specs,
        "sources": sources,
        "prompt_hints": {
            "theme_slug": theme_slug,
            "theme_raw": theme_raw,
            "theme_en": theme_en,
            "explicit_extracted": explicit_extracted,
            "notes": notes,
        },
    }
