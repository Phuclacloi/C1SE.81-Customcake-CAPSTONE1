import { NextResponse } from "next/server";

export interface PlaceSuggestion {
  id: string;
  iconType: "history" | "place" | "search";
  mainText: string;
  secondaryText: string;
  fullAddress: string;
  lat: number;
  lng: number;
  distanceKm: number;
  durationMins?: number;
  trafficCondition: "NORMAL" | "MODERATE" | "HEAVY";
  trafficStatusText: string;
  trafficSubtext: string;
}

const BAKERY_ORIGIN = {
  lat: 16.0542353,
  lng: 108.2190725,
  address: "439 Phan Chau Trinh, Binh Thuan, Hai Chau, Da Nang",
};

// Precise Haversine distance with 1.32x Da Nang urban road winding factor
function calculateHaversineRoadKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straight = R * c;
  return Math.round(straight * 1.32 * 10) / 10;
}

function normalizeVietnamese(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// In-memory cache for ultra-fast repeated lookups
const placesCache = new Map<string, PlaceSuggestion[]>();

// ============================================================================
// COMPREHENSIVE DA NANG STREET & LANDMARK DIRECTORY (ALL URBAN DISTRICTS)
// ============================================================================
interface StreetRecord {
  street: string;
  district: string;
  ward: string;
  lat: number;
  lng: number;
  drivingKm: number;
  mins: number;
  aliases?: string[];
}

const DA_NANG_STREETS: StreetRecord[] = [
  // --- HAI CHAU (Central Bakery District) ---
  { street: "Phan Chau Trinh", district: "Hai Chau", ward: "Binh Thuan", lat: 16.0544, lng: 108.2195, drivingKm: 0.1, mins: 1 },
  { street: "Hoang Dieu", district: "Hai Chau", ward: "Binh Hien", lat: 16.0560, lng: 108.2170, drivingKm: 0.6, mins: 2 },
  { street: "Le Duan", district: "Hai Chau", ward: "Hai Chau 1", lat: 16.0712, lng: 108.2194, drivingKm: 1.9, mins: 3 },
  { street: "Nguyen Van Linh", district: "Hai Chau", ward: "Nam Duong", lat: 16.0614, lng: 108.2200, drivingKm: 0.9, mins: 2 },
  { street: "Tran Phu", district: "Hai Chau", ward: "Hai Chau 1", lat: 16.0682, lng: 108.2235, drivingKm: 1.6, mins: 3 },
  { street: "Bach Dang", district: "Hai Chau", ward: "Thach Thang", lat: 16.0715, lng: 108.2241, drivingKm: 2.1, mins: 3 },
  { street: "Hung Vuong", district: "Hai Chau", ward: "Vinh Trung", lat: 16.0671, lng: 108.2133, drivingKm: 1.8, mins: 3 },
  { street: "Quang Trung", district: "Hai Chau", ward: "Thach Thang", lat: 16.0746, lng: 108.2229, drivingKm: 2.5, mins: 4 },
  { street: "Le Hong Phong", district: "Hai Chau", ward: "Phuoc Ninh", lat: 16.0630, lng: 108.2215, drivingKm: 1.1, mins: 2 },
  { street: "Pasteur", district: "Hai Chau", ward: "Hai Chau 1", lat: 16.0680, lng: 108.2210, drivingKm: 1.7, mins: 3 },
  { street: "Yen Bai", district: "Hai Chau", ward: "Hai Chau 1", lat: 16.0660, lng: 108.2220, drivingKm: 1.4, mins: 2 },
  { street: "Thai Phien", district: "Hai Chau", ward: "Phuoc Ninh", lat: 16.0640, lng: 108.2210, drivingKm: 1.2, mins: 2 },
  { street: "Tran Quoc Toan", district: "Hai Chau", ward: "Hai Chau 1", lat: 16.0650, lng: 108.2225, drivingKm: 1.3, mins: 2 },
  { street: "Trung Nu Vuong", district: "Hai Chau", ward: "Hoa Thuan Dong", lat: 16.0480, lng: 108.2150, drivingKm: 1.2, mins: 2 },
  { street: "Nui Thanh", district: "Hai Chau", ward: "Hoa Cuong Bac", lat: 16.0363, lng: 108.2223, drivingKm: 2.1, mins: 3 },
  { street: "2 Thang 9", district: "Hai Chau", ward: "Binh Hien", lat: 16.0520, lng: 108.2230, drivingKm: 0.8, mins: 2 },
  { street: "30 Thang 4", district: "Hai Chau", ward: "Hoa Cuong Bac", lat: 16.0405, lng: 108.2198, drivingKm: 1.8, mins: 3 },
  { street: "Tieu La", district: "Hai Chau", ward: "Hoa Cuong Bac", lat: 16.0420, lng: 108.2170, drivingKm: 1.6, mins: 3 },
  { street: "Huynh Tan Phat", district: "Hai Chau", ward: "Hoa Cuong Nam", lat: 16.0320, lng: 108.2210, drivingKm: 2.6, mins: 4 },
  { street: "Phan Dang Luu", district: "Hai Chau", ward: "Hoa Cuong Nam", lat: 16.0350, lng: 108.2160, drivingKm: 2.4, mins: 4 },
  { street: "Xo Viet Nghe Tinh", district: "Hai Chau", ward: "Hoa Cuong Nam", lat: 16.0290, lng: 108.2180, drivingKm: 3.1, mins: 5 },
  { street: "Duy Tan", district: "Hai Chau", ward: "Hoa Thuan Tay", lat: 16.0450, lng: 108.2080, drivingKm: 1.8, mins: 3 },
  { street: "Le Dinh Ly", district: "Hai Chau", ward: "Vinh Trung", lat: 16.0580, lng: 108.2110, drivingKm: 1.2, mins: 2 },
  { street: "Nguyen Hoang", district: "Hai Chau", ward: "Vinh Trung", lat: 16.0595, lng: 108.2130, drivingKm: 1.1, mins: 2 },
  { street: "Han Thuyen", district: "Hai Chau", ward: "Hoa Cuong Bac", lat: 16.0396, lng: 108.2178, drivingKm: 2.1, mins: 3 },
  { street: "Le Thanh Nghi", district: "Hai Chau", ward: "Hoa Cuong Bac", lat: 16.0380, lng: 108.2190, drivingKm: 2.2, mins: 3 },
  { street: "To Huu", district: "Hai Chau", ward: "Hoa Cuong Nam", lat: 16.0310, lng: 108.2160, drivingKm: 2.8, mins: 4 },
  { street: "Tran Thi Ly", district: "Hai Chau", ward: "Hoa Cuong Bac", lat: 16.0510, lng: 108.2250, drivingKm: 1.1, mins: 2 },
  { street: "Tien Son", district: "Hai Chau", ward: "Hoa Cuong Nam", lat: 16.0330, lng: 108.2250, drivingKm: 2.8, mins: 4 },
  { street: "Cao Thang", district: "Hai Chau", ward: "Thanh Binh", lat: 16.0740, lng: 108.2150, drivingKm: 2.4, mins: 4 },
  { street: "Dong Da", district: "Hai Chau", ward: "Thuan Phuoc", lat: 16.0780, lng: 108.2180, drivingKm: 2.7, mins: 4 },
  { street: "Le Loi", district: "Hai Chau", ward: "Thach Thang", lat: 16.0720, lng: 108.2210, drivingKm: 1.9, mins: 3 },
  { street: "Nguyen Thi Minh Khai", district: "Hai Chau", ward: "Thach Thang", lat: 16.0735, lng: 108.2205, drivingKm: 2.1, mins: 3 },
  { street: "Ly Tu Trong", district: "Hai Chau", ward: "Thach Thang", lat: 16.0760, lng: 108.2220, drivingKm: 2.4, mins: 4 },

  // --- THANH KHE (Western Central District) ---
  { street: "Nguyen Tri Phuong", district: "Thanh Khe", ward: "Chinh Gian", lat: 16.0622, lng: 108.2042, drivingKm: 2.1, mins: 3 },
  { street: "Ham Nghi", district: "Thanh Khe", ward: "Thac Gian", lat: 16.0625, lng: 108.2085, drivingKm: 1.6, mins: 3 },
  { street: "Dien Bien Phu", district: "Thanh Khe", ward: "Chinh Gian", lat: 16.0670, lng: 108.1998, drivingKm: 3.2, mins: 5 },
  { street: "Tran Cao Van", district: "Thanh Khe", ward: "Tam Thuan", lat: 16.0703, lng: 108.2125, drivingKm: 2.3, mins: 4 },
  { street: "Ha Huy Tap", district: "Thanh Khe", ward: "Hoa Khe", lat: 16.0620, lng: 108.1830, drivingKm: 4.5, mins: 7 },
  { street: "Nguyen Tat Thanh", district: "Thanh Khe", ward: "Xuan Ha", lat: 16.0750, lng: 108.1920, drivingKm: 3.8, mins: 6 },
  { street: "Dung Si Thanh Khe", district: "Thanh Khe", ward: "Thanh Khe Tay", lat: 16.0690, lng: 108.1750, drivingKm: 5.6, mins: 8 },
  { street: "Ky Dong", district: "Thanh Khe", ward: "Thanh Khe Dong", lat: 16.0680, lng: 108.1880, drivingKm: 4.1, mins: 6 },
  { street: "Thai Thi Boi", district: "Thanh Khe", ward: "Chinh Gian", lat: 16.0650, lng: 108.1950, drivingKm: 3.5, mins: 5 },
  { street: "Hai Phong", district: "Thanh Khe", ward: "Tan Chinh", lat: 16.0690, lng: 108.2140, drivingKm: 2.0, mins: 3 },
  { street: "Ly Thai To", district: "Thanh Khe", ward: "Thac Gian", lat: 16.0640, lng: 108.2100, drivingKm: 1.5, mins: 2 },
  { street: "Le Do", district: "Thanh Khe", ward: "Chinh Gian", lat: 16.0680, lng: 108.2040, drivingKm: 2.4, mins: 4 },
  { street: "Hoang Hoa Tham", district: "Thanh Khe", ward: "Tan Chinh", lat: 16.0695, lng: 108.2120, drivingKm: 2.1, mins: 3 },

  // --- LIEN CHIEU (Northwestern Campus & Tech Hub) ---
  { street: "Hoang Minh Thao", district: "Lien Chieu", ward: "Hoa Khanh Nam", lat: 16.0515, lng: 108.1598, drivingKm: 9.1, mins: 12, aliases: ["dtu lien chieu", "duy tan lien chieu", "duy tan hoa khanh", "building g duy tan"] },
  { street: "Ton Duc Thang", district: "Lien Chieu", ward: "Hoa Minh", lat: 16.0650, lng: 108.1680, drivingKm: 6.9, mins: 9 },
  { street: "Nguyen Luong Bang", district: "Lien Chieu", ward: "Hoa Khanh Bac", lat: 16.0748, lng: 108.1528, drivingKm: 10.6, mins: 14 },
  { street: "Pham Nhu Xuong", district: "Lien Chieu", ward: "Hoa Khanh Nam", lat: 16.0610, lng: 108.1550, drivingKm: 9.2, mins: 12 },
  { street: "Nguyen Sinh Sac", district: "Lien Chieu", ward: "Hoa Minh", lat: 16.0620, lng: 108.1620, drivingKm: 7.8, mins: 10 },
  { street: "Nam Cao", district: "Lien Chieu", ward: "Hoa Khanh Nam", lat: 16.0580, lng: 108.1510, drivingKm: 9.6, mins: 13 },
  { street: "Ngo Thi Nham", district: "Lien Chieu", ward: "Hoa Khanh Nam", lat: 16.0630, lng: 108.1580, drivingKm: 8.8, mins: 11 },
  { street: "Me Suot", district: "Lien Chieu", ward: "Hoa Khanh Nam", lat: 16.0560, lng: 108.1540, drivingKm: 9.4, mins: 12 },
  { street: "Kinh Duong Vuong", district: "Lien Chieu", ward: "Hoa Minh", lat: 16.0710, lng: 108.1690, drivingKm: 7.2, mins: 10 },

  // --- SON TRA (Eastern Beach & Tourism District) ---
  { street: "Vo Van Kiet", district: "Son Tra", ward: "An Hai Dong", lat: 16.0625, lng: 108.2380, drivingKm: 2.6, mins: 4 },
  { street: "Vo Nguyen Giap", district: "Son Tra", ward: "Phuoc My", lat: 16.0605, lng: 108.2468, drivingKm: 4.2, mins: 6 },
  { street: "Pham Van Dong", district: "Son Tra", ward: "An Hai Bac", lat: 16.0710, lng: 108.2380, drivingKm: 3.6, mins: 5 },
  { street: "Ngo Quyen", district: "Son Tra", ward: "An Hai Bac", lat: 16.0700, lng: 108.2350, drivingKm: 3.1, mins: 4 },
  { street: "Tran Hung Dao", district: "Son Tra", ward: "An Hai Tay", lat: 16.0610, lng: 108.2290, drivingKm: 1.8, mins: 3 },
  { street: "Nguyen Cong Tru", district: "Son Tra", ward: "An Hai Dong", lat: 16.0650, lng: 108.2330, drivingKm: 2.3, mins: 4 },
  { street: "Ho Nghinh", district: "Son Tra", ward: "Phuoc My", lat: 16.0680, lng: 108.2430, drivingKm: 3.8, mins: 5 },
  { street: "Vuong Thua Vu", district: "Son Tra", ward: "Phuoc My", lat: 16.0750, lng: 108.2420, drivingKm: 4.4, mins: 6 },
  { street: "Hoang Sa", district: "Son Tra", ward: "Tho Quang", lat: 16.1010, lng: 108.2770, drivingKm: 13.3, mins: 16 },

  // --- NGU HANH SON (Southeastern Coastal Corridor) ---
  { street: "Le Van Hien", district: "Ngu Hanh Son", ward: "Khue My", lat: 16.0150, lng: 108.2500, drivingKm: 6.8, mins: 9 },
  { street: "Truong Sa", district: "Ngu Hanh Son", ward: "Hoa Hai", lat: 16.0020, lng: 108.2650, drivingKm: 9.7, mins: 12 },
  { street: "Huyen Tran Cong Chua", district: "Ngu Hanh Son", ward: "Hoa Hai", lat: 16.0025, lng: 108.2635, drivingKm: 9.7, mins: 12 },
  { street: "Nam Ky Khoi Nghia", district: "Ngu Hanh Son", ward: "Hoa Quy", lat: 15.9850, lng: 108.2520, drivingKm: 11.2, mins: 15 },
  { street: "Vo Chi Cong", district: "Ngu Hanh Son", ward: "Hoa Quy", lat: 16.0050, lng: 108.2300, drivingKm: 7.2, mins: 10 },
  { street: "Ho Xuan Huong", district: "Ngu Hanh Son", ward: "My An", lat: 16.0410, lng: 108.2450, drivingKm: 3.9, mins: 6 },

  // --- CAM LE (Southern Hub) ---
  { street: "Cach Mang Thang 8", district: "Cam Le", ward: "Khue Trung", lat: 16.0250, lng: 108.2100, drivingKm: 3.8, mins: 6 },
  { street: "Nguyen Huu Tho", district: "Cam Le", ward: "Khue Trung", lat: 16.0350, lng: 108.2120, drivingKm: 2.5, mins: 4 },
  { street: "Le Dai Hanh", district: "Cam Le", ward: "Hoa Phat", lat: 16.0320, lng: 108.1950, drivingKm: 4.2, mins: 7 },
  { street: "Truong Chinh", district: "Cam Le", ward: "Hoa An", lat: 16.0480, lng: 108.1820, drivingKm: 5.1, mins: 8 },
  { street: "29 Thang 3", district: "Cam Le", ward: "Hoa Xuan", lat: 16.0089, lng: 108.2156, drivingKm: 5.9, mins: 8 },
];

// Curated Landmark places
const DA_NANG_LANDMARKS: PlaceSuggestion[] = [
  {
    id: "dtu-1",
    iconType: "place",
    mainText: "Building G, Duy Tan University",
    secondaryText: "Hoang Minh Thao, Hoa Khanh Nam, Lien Chieu, Da Nang",
    fullAddress: "Building G, Duy Tan University, Hoang Minh Thao, Hoa Khanh Nam, Lien Chieu, Da Nang",
    lat: 16.0515,
    lng: 108.1598,
    distanceKm: 9.1,
    durationMins: 12,
    trafficCondition: "MODERATE",
    trafficStatusText: "Transit via Dien Bien Phu - Ton Duc Thang",
    trafficSubtext: "Estimated 10-15 mins transit from 439 Phan Chau Trinh",
  },
  {
    id: "dtu-3",
    iconType: "place",
    mainText: "Duy Tan University (254 Nguyen Van Linh)",
    secondaryText: "254 Nguyen Van Linh, Thac Gian, Thanh Khe, Da Nang 550000, Vietnam",
    fullAddress: "254 Nguyen Van Linh, Thac Gian, Thanh Khe, Da Nang 550000, Vietnam",
    lat: 16.060057,
    lng: 108.209670,
    distanceKm: 1.7,
    durationMins: 3,
    trafficCondition: "NORMAL",
    trafficStatusText: "Free delivery qualifying (< 2 km)",
    trafficSubtext: "Under 5 mins delivery dispatch from atelier",
  },
  {
    id: "dtu-2",
    iconType: "place",
    mainText: "Duy Tan University (03 Quang Trung)",
    secondaryText: "03 Quang Trung, Thach Thang, Hai Chau, Da Nang",
    fullAddress: "Duy Tan University, 03 Quang Trung, Thach Thang, Hai Chau, Da Nang",
    lat: 16.0746,
    lng: 108.2229,
    distanceKm: 2.5,
    durationMins: 4,
    trafficCondition: "NORMAL",
    trafficStatusText: "Central Hai Chau courier route",
    trafficSubtext: "Standard courier transit",
  },
  {
    id: "dn-cham",
    iconType: "place",
    mainText: "Cham Museum of Sculpture",
    secondaryText: "02 2 Thang 9 Street, Binh Hien, Hai Chau, Da Nang",
    fullAddress: "Cham Sculpture Museum, 02 2 Thang 9 Street, Binh Hien, Hai Chau, Da Nang",
    lat: 16.0601,
    lng: 108.2227,
    distanceKm: 0.8,
    durationMins: 2,
    trafficCondition: "NORMAL",
    trafficStatusText: "Free delivery radius (≤ 2 km)",
    trafficSubtext: "Immediate vicinity of central atelier",
  },
  {
    id: "dn-dragon",
    iconType: "place",
    mainText: "Dragon Bridge Da Nang (West Bridgehead)",
    secondaryText: "Nguyen Van Linh, Phuoc Ninh, Hai Chau, Da Nang",
    fullAddress: "Dragon Bridge, Nguyen Van Linh, Phuoc Ninh, Hai Chau, Da Nang",
    lat: 16.0611,
    lng: 108.2208,
    distanceKm: 1.1,
    durationMins: 2,
    trafficCondition: "NORMAL",
    trafficStatusText: "Free delivery radius (≤ 2 km)",
    trafficSubtext: "Under 5 mins delivery dispatch",
  },
  {
    id: "dn-mykhe",
    iconType: "place",
    mainText: "My Khe Beach Da Nang",
    secondaryText: "Vo Nguyen Giap, Phuoc My, Son Tra, Da Nang",
    fullAddress: "Vo Nguyen Giap, Phuoc My, Son Tra, Da Nang",
    lat: 16.0605,
    lng: 108.2468,
    distanceKm: 4.2,
    durationMins: 6,
    trafficCondition: "NORMAL",
    trafficStatusText: "Smooth coastal boulevard flow",
    trafficSubtext: "Fast courier transit",
  },
  {
    id: "dn-conmarket",
    iconType: "place",
    mainText: "Con Market Commercial Center",
    secondaryText: "290 Hung Vuong, Vinh Trung, Hai Chau, Da Nang",
    fullAddress: "Con Market, 290 Hung Vuong, Vinh Trung, Hai Chau, Da Nang",
    lat: 16.0689,
    lng: 108.2134,
    distanceKm: 2.0,
    durationMins: 3,
    trafficCondition: "NORMAL",
    trafficStatusText: "Busy trading district",
    trafficSubtext: "Standard transit speed",
  },
];

// Clean search string for geocoder queries
function cleanSearchQuery(rawQuery: string): { cleaned: string; houseNum?: string; specificPoi?: string } {
  let q = rawQuery.trim();
  // Strip country and city duplicates
  q = q.replace(/,\s*vietnam$/i, "").replace(/,\s*da\s*nang$/i, "").trim();

  // Extract house number if present at start
  let houseNum: string | undefined;
  const numMatch = q.match(/^(?:so\s+)?([kK]?\d+[\/\d\w-]*)\s+(.*)$/i);
  if (numMatch) {
    houseNum = numMatch[1];
    q = numMatch[2].trim();
  }

  // Detect and strip internal building/room noise words
  let specificPoi: string | undefined;
  const poiMatch = q.match(/^(?:building|toa\s+nha|khu|phong|tang|lau|can\s+ho)\s+[a-z0-9-]+\s*,\s*(.*)$/i);
  if (poiMatch) {
    specificPoi = q.split(",")[0].trim();
    q = poiMatch[1].trim();
  }

  return { cleaned: q, houseNum, specificPoi };
}

// Convert Vietnamese address strings to clean, standard English notation (zero mojibake, zero Vietnamese labels)
function toEnglishAddress(text: string): string {
  if (!text) return "";
  let s = text.trim();

  // Known English POI substitutions
  const poiMap: [RegExp, string][] = [
    [/s[aâ]n\s*bay\s*(?:qu[oố]c\s*t[eế])?\s*(?:[dđ][aà]\s*n[aẵ]ng)?/gi, "Da Nang International Airport"],
    [/ch[oợ]\s*c[oồ]n/gi, "Con Market"],
    [/ch[oợ]\s*h[aà]n/gi, "Han Market"],
    [/b[eệ]nh\s*vi[eệ]n\s*[dđ]a\s*khoa\s*(?:[dđ][aà]\s*n[aẵ]ng)?/gi, "Da Nang General Hospital"],
    [/b[eệ]nh\s*vi[eệ]n\s*ph[uụ]\s*s[aả]n\s*-\s*nhi/gi, "Da Nang Hospital for Women and Children"],
    [/c[aầ]u\s*r[oồ]ng/gi, "Dragon Bridge"],
    [/c[aầ]u\s*s[oô]ng\s*h[aà]n/gi, "Han River Bridge"],
    [/c[aầ]u\s*tr[aầ]n\s*th[iị]\s*l[yý]/gi, "Tran Thi Ly Bridge"],
    [/b[aà]\s*n[aà]\s*hills?/gi, "Ba Na Hills"],
    [/b[aã]i\s*bi[eể]n\s*m[yỹ]\s*kh[eê]/gi, "My Khe Beach"],
    [/b[aảo]\s*t[aà]ng\s*ch[aă]m/gi, "Cham Museum of Sculpture"],
    [/ngh[iĩ]a\s*tr[uủ]ng\s*h[oò]a\s*vang/gi, "Hoa Vang Historical Site"],
  ];

  for (const [regex, replacement] of poiMap) {
    if (regex.test(s)) {
      return replacement;
    }
  }

  // Convert Vietnamese diacritics to clean ASCII FIRST so \b word boundaries work reliably
  s = s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");

  // Strip Vietnamese administrative prefixes (multi-word phrases FIRST so "Thanh pho" / "To dan pho" aren't broken by "Pho")
  // Only replace "Kiet" -> "Alley" when followed by an alley/house number (never corrupting "Vo Van Kiet"!)
  s = s
    .replace(/\bTo dan pho\s*\d+\b/gi, "")
    .replace(/\bThanh pho\b/gi, "")
    .replace(/\bDuong\b/gi, "")
    .replace(/\bPho\b/gi, "")
    .replace(/\bKiet(?=\s+\d)/gi, "Alley")
    .replace(/\bHem(?=\s+\d)/gi, "Alley")
    .replace(/\bQuan\b/gi, "")
    .replace(/\bHuyen\b/gi, "")
    .replace(/\bPhuong\b/gi, "")
    .replace(/\bXa\b/gi, "")
    .replace(/\bTP\.?\b/gi, "")
    .replace(/[^a-zA-Z0-9\s,\.\-\/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Clean comma spacing
  s = s
    .replace(/\s*,\s*/g, ", ")
    .replace(/,\s*,/g, ", ")
    .replace(/^,\s*/, "")
    .replace(/,\s*$/, "");
  return s;
}

function canonicalMainKey(text: string): string {
  return normalizeVietnamese(text)
    .replace(/\b(duong|pho|street|st|road|rd|avenue|ave)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isDuplicatePlace(
  existing: PlaceSuggestion[],
  mainText: string,
  lat: number,
  lng: number
): boolean {
  const key = canonicalMainKey(mainText);
  return existing.some((r) => {
    if (canonicalMainKey(r.mainText) === key) return true;
    if (Math.abs(r.lat - lat) < 0.0018 && Math.abs(r.lng - lng) < 0.0018) return true;
    return false;
  });
}

async function enrichWithRealOsrmDistances(items: PlaceSuggestion[]): Promise<void> {
  if (items.length === 0) return;
  try {
    const coordPairs = [
      `${BAKERY_ORIGIN.lng},${BAKERY_ORIGIN.lat}`,
      ...items.map((it) => `${it.lng},${it.lat}`),
    ].join(";");
    const osrmUrl = `https://router.project-osrm.org/table/v1/driving/${coordPairs}?sources=0&annotations=distance,duration`;
    const res = await fetch(osrmUrl, {
      headers: { "User-Agent": "CustomCakeAI-Delivery/1.0" },
      signal: AbortSignal.timeout(1800),
    });
    if (!res.ok) return;
    const data = await res.json();
    const dists: Array<number | null> | undefined = data?.distances?.[0];
    const durs: Array<number | null> | undefined = data?.durations?.[0];
    if (!Array.isArray(dists)) return;

    items.forEach((it, idx) => {
      // Exact bakery origin check (< 50m): prevent OSRM one-way loop from inflating 0.0 km
      const isExactOrigin =
        it.id === "atelier-origin-439" ||
        (Math.abs(it.lat - BAKERY_ORIGIN.lat) < 0.00045 &&
          Math.abs(it.lng - BAKERY_ORIGIN.lng) < 0.00045);
      if (isExactOrigin) {
        it.distanceKm = 0.0;
        it.durationMins = 0;
        it.trafficCondition = "NORMAL";
        it.trafficStatusText = "At Atelier Storefront (0.0 km)";
        it.trafficSubtext = "Exact bakery location — 0.0 km";
        return;
      }

      const m = dists[idx + 1];
      const sec = Array.isArray(durs) ? durs[idx + 1] : null;
      if (typeof m === "number" && Number.isFinite(m) && m >= 0) {
        const km = Math.round((m / 1000) * 10) / 10;
        const mins = typeof sec === "number" && Number.isFinite(sec)
          ? Math.max(1, Math.round(sec / 60))
          : Math.max(2, Math.round(km * 1.25));
        it.distanceKm = km;
        it.durationMins = mins;
        it.trafficCondition = km > 8 ? "MODERATE" : "NORMAL";
        it.trafficStatusText =
          km <= 2.0
            ? "Free delivery radius (≤ 2 km)"
            : km > 10.0
            ? "Exceeds standard 10 km radius"
            : "Smooth courier transit";
        it.trafficSubtext = `OSRM road distance: ${km.toFixed(1)} km (~${mins} mins)`;
      }
    });
  } catch {
    // Keep Haversine estimate gracefully if OSRM is slow
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();

  if (!q) {
    return NextResponse.json([]);
  }

  const cacheKey = normalizeVietnamese(q);
  if (placesCache.has(cacheKey)) {
    return NextResponse.json(placesCache.get(cacheKey)!);
  }

  const results: PlaceSuggestion[] = [];
  const qNorm = normalizeVietnamese(q);
  const { cleaned: cleanSearch, houseNum: userHouseNum, specificPoi } = cleanSearchQuery(q);

  // 1. SPECIFIC HIGH-INTENT LANDMARK MATCHING
  // Exact Atelier Storefront (439 Phan Chau Trinh, Hai Chau, Da Nang -> 0.0 km)
  if (
    (qNorm.includes("439") && qNorm.includes("phan chau trinh")) ||
    qNorm.includes("customcakeai") ||
    qNorm.includes("custom cake ai")
  ) {
    results.push({
      id: "atelier-origin-439",
      iconType: "place",
      mainText: "439 Phan Chau Trinh",
      secondaryText: "Binh Thuan, Hai Chau, Da Nang, Vietnam",
      fullAddress: "439 Phan Chau Trinh, Binh Thuan, Hai Chau, Da Nang, Vietnam",
      lat: BAKERY_ORIGIN.lat,
      lng: BAKERY_ORIGIN.lng,
      distanceKm: 0.0,
      durationMins: 0,
      trafficCondition: "NORMAL",
      trafficStatusText: "At Atelier Storefront (0.0 km)",
      trafficSubtext: "Exact bakery location — 0.0 km",
    });
  }

  // Duy Tan University campus routing (Lien Chieu vs Thanh Khe vs Hai Chau)
  if (qNorm.includes("duy tan") || qNorm.includes("dtu") || qNorm.includes("dai hoc duy tan")) {
    if (
      qNorm.includes("hoang minh thao") ||
      qNorm.includes("lien chieu") ||
      qNorm.includes("hoa khanh") ||
      qNorm.includes("building g") ||
      qNorm.includes("khu g")
    ) {
      const dtuLienChieu = DA_NANG_LANDMARKS.find((l) => l.id === "dtu-1");
      if (dtuLienChieu) results.push(dtuLienChieu);
    } else if (
      qNorm.includes("nguyen van linh") ||
      qNorm.includes("254") ||
      qNorm.includes("thanh khe") ||
      qNorm.includes("ham nghi")
    ) {
      const dtuNvl = DA_NANG_LANDMARKS.find((l) => l.id === "dtu-3");
      if (dtuNvl) results.push(dtuNvl);
    } else if (qNorm.includes("quang trung") || qNorm.includes("03") || qNorm.includes("hai chau")) {
      const dtuQt = DA_NANG_LANDMARKS.find((l) => l.id === "dtu-2");
      if (dtuQt) results.push(dtuQt);
    }
  }

  // 254 Nguyen Van Linh, Thanh Khe specific pin match
  if (qNorm.includes("254") && qNorm.includes("nguyen van linh")) {
    const nvl254 = DA_NANG_LANDMARKS.find((l) => l.id === "dtu-3");
    if (nvl254 && !results.some((r) => r.id === "nvl-254-pin")) {
      results.push({
        ...nvl254,
        id: "nvl-254-pin",
        mainText: "254 Nguyen Van Linh",
        secondaryText: "Thac Gian, Thanh Khe, Da Nang 550000, Vietnam",
        fullAddress: "254 Nguyen Van Linh, Thac Gian, Thanh Khe, Da Nang 550000, Vietnam",
      });
    }
  }

  // Check matching other curated landmarks (matches both Vietnamese & English landmark names)
  const qEngNorm = normalizeVietnamese(toEnglishAddress(q));
  for (const l of DA_NANG_LANDMARKS) {
    const mNorm = normalizeVietnamese(l.mainText);
    const matched =
      mNorm.includes(qNorm) ||
      qNorm.includes(mNorm) ||
      (qEngNorm.length >= 4 && (mNorm.includes(qEngNorm) || qEngNorm.includes(mNorm)));
    if (matched && !results.some((r) => r.id === l.id)) {
      if (l.id === "dtu-3" && (qNorm.includes("hoang minh thao") || qNorm.includes("lien chieu"))) {
        continue;
      }
      results.push({ ...l });
    }
  }

  // 2. DYNAMIC GEOCODING VIA PHOTON (OpenStreetMap Multi-Lingual Geocoder with Da Nang focus)
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      cleanSearch + " Da Nang"
    )}&lat=${BAKERY_ORIGIN.lat}&lon=${BAKERY_ORIGIN.lng}&limit=5`;

    const photonRes = await fetch(photonUrl, {
      headers: { "User-Agent": "CustomCakeAI-Delivery/1.0" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(2200),
    });

    if (photonRes.ok) {
      const pData = await photonRes.json();
      if (pData?.features && Array.isArray(pData.features)) {
        for (const feat of pData.features) {
          const coords = feat.geometry?.coordinates;
          if (!coords || coords.length < 2) continue;
          const [lon, lat] = coords;

          // Da Nang metropolitan boundary check (15.90 to 16.20 N, 108.05 to 108.35 E)
          if (lat >= 15.90 && lat <= 16.20 && lon >= 108.05 && lon <= 108.35) {
            const distanceKm = calculateHaversineRoadKm(BAKERY_ORIGIN.lat, BAKERY_ORIGIN.lng, lat, lon);
            const props = feat.properties || {};
            const rawStreet = props.street || props.name || cleanSearch;
            const streetName = toEnglishAddress(rawStreet);
            const rawDistrict = props.district || props.city || "Da Nang";
            const district = toEnglishAddress(rawDistrict);
            const house = userHouseNum || props.housenumber || "";
            const mainText = house && !streetName.toLowerCase().startsWith(house.toLowerCase())
              ? `${house} ${streetName}`
              : streetName;
            const secondaryText = `${district}, Da Nang, Vietnam`;
            const fullAddress = `${mainText}, ${secondaryText}`;

            if (!isDuplicatePlace(results, mainText, lat, lon)) {
              results.push({
                id: `photon-${props.osm_id || Date.now()}-${results.length}`,
                iconType: "place",
                mainText,
                secondaryText,
                fullAddress,
                lat,
                lng: lon,
                distanceKm,
                durationMins: Math.max(2, Math.round(distanceKm * 1.25)),
                trafficCondition: distanceKm > 8 ? "MODERATE" : "NORMAL",
                trafficStatusText:
                  distanceKm <= 2.0
                    ? "Free delivery radius (≤ 2 km)"
                    : distanceKm > 10.0
                    ? "Exceeds standard 10 km radius"
                    : "Smooth courier transit",
                trafficSubtext: `GPS distance: ${distanceKm.toFixed(1)} km (~${Math.max(2, Math.round(distanceKm * 1.25))} mins)`,
              });
            }
          }
        }
      }
    }
  } catch {
    // Graceful fallback to next engine
  }

  // 3. DYNAMIC GEOCODING VIA OPENSTREETMAP NOMINATIM (Strictly Bounded to Da Nang)
  if (results.length < 3) {
    try {
      const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        cleanSearch + ", Da Nang"
      )}&viewbox=108.05,16.15,108.35,15.95&bounded=1&format=json&limit=5`;

      const geoRes = await fetch(nominatimUrl, {
        headers: { "User-Agent": "CustomCakeAI-Delivery/1.0 (Da Nang Atelier)" },
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(2200),
      });

      if (geoRes.ok) {
        const placesData = await geoRes.json();
        if (Array.isArray(placesData) && placesData.length > 0) {
          for (const topPlace of placesData) {
            const destLat = parseFloat(topPlace.lat);
            const destLng = parseFloat(topPlace.lon);

            if (
              !isNaN(destLat) &&
              !isNaN(destLng) &&
              destLat >= 15.90 &&
              destLat <= 16.20 &&
              destLng >= 108.05 &&
              destLng <= 108.35
            ) {
              const distanceKm = calculateHaversineRoadKm(
                BAKERY_ORIGIN.lat,
                BAKERY_ORIGIN.lng,
                destLat,
                destLng
              );
              const parts = (topPlace.display_name || "")
                .split(",")
                .map((p: string) => toEnglishAddress(p))
                .filter((p: string) => Boolean(p) && !/^\d{5}$/.test(p) && p.toLowerCase() !== "vietnam");

              const rawStreetPart = parts[0] || toEnglishAddress(cleanSearch);
              const streetPart = userHouseNum && !rawStreetPart.toLowerCase().startsWith(userHouseNum.toLowerCase())
                ? `${userHouseNum} ${rawStreetPart}`
                : rawStreetPart;
              const remaining = parts.slice(1, 4).join(", ") || "Da Nang";

              if (!isDuplicatePlace(results, streetPart, destLat, destLng)) {
                results.push({
                  id: `nom-${topPlace.place_id || Date.now()}-${results.length}`,
                  iconType: "place",
                  mainText: streetPart,
                  secondaryText: remaining,
                  fullAddress: `${streetPart}, ${remaining}`,
                  lat: destLat,
                  lng: destLng,
                  distanceKm,
                  durationMins: Math.max(2, Math.round(distanceKm * 1.25)),
                  trafficCondition: distanceKm > 8 ? "MODERATE" : "NORMAL",
                  trafficStatusText:
                    distanceKm <= 2.0
                      ? "Free delivery radius (≤ 2 km)"
                      : distanceKm > 10.0
                      ? "Exceeds standard 10 km radius"
                      : "Smooth courier transit",
                  trafficSubtext: `GPS distance: ${distanceKm.toFixed(1)} km (~${Math.max(2, Math.round(distanceKm * 1.25))} mins)`,
                });
              }
            }
          }
        }
      }
    } catch {
      // Fall through to street knowledge index
    }
  }

  // 4. COMPREHENSIVE DA NANG STREET KNOWLEDGE BASE (When external geocoders yield few results)
  if (results.length < 5) {
    const matchedStreets = DA_NANG_STREETS.filter((s) => {
      const sNorm = normalizeVietnamese(s.street);
      // Prevent false positive: query with Hoang Minh Thao must not match street Duy Tan
      if (qNorm.includes("hoang minh thao") && sNorm === "duy tan") return false;
      if (s.aliases?.some((a) => qNorm.includes(a))) return true;
      return (
        qNorm.includes(sNorm) ||
        sNorm.includes(qNorm) ||
        normalizeVietnamese(cleanSearch).includes(sNorm)
      );
    });

    for (const s of matchedStreets) {
      let lat = s.lat;
      let lng = s.lng;
      let distanceKm = s.drivingKm;
      let ward = s.ward;
      let district = s.district;

      // Special thoroughfare house-number interpolation on Nguyen Van Linh
      if (s.street === "Nguyen Van Linh" && userHouseNum) {
        const numVal = parseInt(userHouseNum.replace(/\D/g, ""), 10);
        if (numVal >= 200 && numVal <= 350) {
          // Thanh Khe (near DTU 254 NVL / Ham Nghi)
          lat = 16.060057;
          lng = 108.209670;
          district = "Thanh Khe";
          ward = "Thac Gian";
          distanceKm = 1.7;
        } else if (numVal > 350) {
          // Thanh Khe (near Airport / Nguyen Tri Phuong roundabout)
          lat = 16.0592;
          lng = 108.2040;
          district = "Thanh Khe";
          ward = "Chinh Gian";
          distanceKm = 2.1;
        } else {
          // Hai Chau (near Dragon Bridge / Cham Museum)
          lat = 16.0614;
          lng = 108.2200;
          district = "Hai Chau";
          ward = "Nam Duong";
          distanceKm = 0.9;
        }
      }

      const mainText = userHouseNum ? `${userHouseNum} ${s.street}` : s.street;
      const secondaryText = `${ward}, ${district}, Da Nang`;
      const fullAddress = `${mainText}, ${secondaryText}`;

      if (!isDuplicatePlace(results, mainText, lat, lng)) {
        results.push({
          id: `street-${normalizeVietnamese(s.street)}-${userHouseNum || "main"}`,
          iconType: "place",
          mainText,
          secondaryText,
          fullAddress,
          lat,
          lng,
          distanceKm,
          durationMins: s.mins || Math.max(2, Math.round(distanceKm * 1.25)),
          trafficCondition: distanceKm > 8 ? "MODERATE" : "NORMAL",
          trafficStatusText:
            distanceKm <= 2.0
              ? "Free delivery radius (≤ 2 km)"
              : distanceKm > 10.0
              ? "Exceeds standard 10 km radius"
              : "Smooth courier transit",
          trafficSubtext: `GPS distance: ${distanceKm.toFixed(1)} km (~${s.mins || Math.max(2, Math.round(distanceKm * 1.25))} mins)`,
        });
      }
    }
  }

  // 5. DISTRICT CENTROID FALLBACK (Guarantees every Da Nang district search resolves coordinates)
  if (results.length === 0) {
    const districts: Array<{ name: string; lat: number; lng: number; km: number }> = [
      { name: "Hai Chau", lat: 16.0544, lng: 108.2195, km: 0.8 },
      { name: "Thanh Khe", lat: 16.0622, lng: 108.2042, km: 2.1 },
      { name: "Son Tra", lat: 16.0625, lng: 108.2380, km: 2.6 },
      { name: "Cam Le", lat: 16.0250, lng: 108.2100, km: 3.8 },
      { name: "Ngu Hanh Son", lat: 16.0150, lng: 108.2500, km: 6.8 },
      { name: "Lien Chieu", lat: 16.0650, lng: 108.1680, km: 8.5 },
      { name: "Hoa Vang", lat: 16.0240, lng: 108.2140, km: 6.5 },
    ];
    for (const d of districts) {
      if (qNorm.includes(normalizeVietnamese(d.name))) {
        const title = toEnglishAddress(cleanSearch) || `${d.name} Center`;
        const mainText = userHouseNum && !title.toLowerCase().startsWith(userHouseNum.toLowerCase())
          ? `${userHouseNum} ${title}`
          : title;
        results.push({
          id: `district-${d.name.toLowerCase().replace(/\s+/g, "-")}`,
          iconType: "place",
          mainText,
          secondaryText: `${d.name} District, Da Nang, Vietnam`,
          fullAddress: `${mainText}, ${d.name} District, Da Nang, Vietnam`,
          lat: d.lat,
          lng: d.lng,
          distanceKm: d.km,
          durationMins: Math.round(d.km * 1.3),
          trafficCondition: d.km > 8 ? "MODERATE" : "NORMAL",
          trafficStatusText: d.km <= 2.0 ? "Free delivery radius (≤ 2 km)" : "Standard transit speed",
          trafficSubtext: `GPS distance: ${d.km.toFixed(1)} km (~${Math.round(d.km * 1.3)} mins)`,
        });
        break;
      }
    }
  }

  const finalResults = results.slice(0, 6);
  await enrichWithRealOsrmDistances(finalResults);
  if (finalResults.length > 0) {
    placesCache.set(cacheKey, finalResults);
  }
  return NextResponse.json(finalResults);
}
