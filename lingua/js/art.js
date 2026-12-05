'use strict';
/* 그림: 장소 건물과 NPC 얼굴을 코드로 그린다(SVG). 그림 파일이 필요 없다. */

/** 장소 목록: 이름, 표지 그림(이모지), 지붕색, 벽색 */
const PLACES = {
  market: { name: '시장', icon: '🍎', roof: '#e85d4a', wall: '#fff1dc' },
  cafe: { name: '카페', icon: '☕', roof: '#8a5a3c', wall: '#f6e7d7' },
  friend: { name: '친구 집', icon: '🧑‍🤝‍🧑', roof: '#f2a541', wall: '#fff6e0' },
  taxi: { name: '택시 승강장', icon: '🚕', roof: '#f7c600', wall: '#fffbe6' },
  restaurant: { name: '식당', icon: '🥟', roof: '#d6453d', wall: '#ffeede' },
  street: { name: '사거리', icon: '🚦', roof: '#6c8ebf', wall: '#eef3fb' },
  home: { name: '우리 집', icon: '🏠', roof: '#5aa469', wall: '#effaf0' },
  clothes: { name: '옷 가게', icon: '👕', roof: '#c46bd6', wall: '#fbefff' },
  school: { name: '학교', icon: '🏫', roof: '#4a7bd8', wall: '#eaf1ff' },
  hospital: { name: '병원', icon: '🏥', roof: '#e05a6b', wall: '#ffffff' },
  party: { name: '파티장', icon: '🎉', roof: '#ff7aa2', wall: '#fff0f5' },
  station: { name: '기차역', icon: '🚄', roof: '#3d6f8f', wall: '#e9f3f8' },
  hotel: { name: '호텔', icon: '🏨', roof: '#7a5cc7', wall: '#f3efff' },
  subway: { name: '지하철', icon: '🚇', roof: '#2e8b7a', wall: '#e6f7f3' },
  pharmacy: { name: '약국', icon: '💊', roof: '#36a66b', wall: '#eafaf1' },
  bank: { name: '은행', icon: '🏦', roof: '#b8860b', wall: '#fff8e6' },
  office: { name: '회사', icon: '💼', roof: '#475569', wall: '#eef1f5' },
  realestate: { name: '부동산', icon: '🔑', roof: '#a0522d', wall: '#fbf0e8' },
  gym: { name: '헬스장', icon: '🏋️', roof: '#ef6c00', wall: '#fff3e6' },
  salon: { name: '미용실', icon: '💇', roof: '#d16ba5', wall: '#fff0f8' },
  airport: { name: '공항', icon: '✈️', roof: '#3b82f6', wall: '#eaf3ff' },
  library: { name: '도서관', icon: '📚', roof: '#7c6f57', wall: '#f8f4ec' },
  police: { name: '파출소', icon: '👮', roof: '#1e3a8a', wall: '#e9eefb' },
  park: { name: '공원', icon: '🌳', roof: '#3f9a4b', wall: '#ecf9ee' },
  phoneshop: { name: '휴대폰 가게', icon: '📱', roof: '#334155', wall: '#eef2f7' },
  ktv: { name: '노래방', icon: '🎤', roof: '#9333ea', wall: '#f6edff' },
  travelagency: { name: '여행사', icon: '🧳', roof: '#0e9aa7', wall: '#e8fafb' },
  community: { name: '주민센터', icon: '🤝', roof: '#c2410c', wall: '#fff2ea' },
  post: { name: '택배', icon: '📦', roof: '#b45309', wall: '#fff7ea' },
  nature: { name: '산', icon: '⛰️', roof: '#4d7c0f', wall: '#f1f9e6' },
  online: { name: '온라인', icon: '💻', roof: '#0f766e', wall: '#e8f8f6' },
  supermarket: { name: '마트', icon: '🛒', roof: '#16a34a', wall: '#ecfdf3' },
  cinema: { name: '영화관', icon: '🎬', roof: '#be123c', wall: '#fff1f2' },
};

/** 구역(급수)별 이름과 색 */
const DISTRICTS = {
  1: { name: '새싹 마을', sub: 'HSK 1급', color: '#7ccf7a', sky: '#dff6ff' },
  2: { name: '시장 거리', sub: 'HSK 2급', color: '#f2b84b', sky: '#fff4d8' },
  3: { name: '도심 광장', sub: 'HSK 3급', color: '#6aa6f0', sky: '#e5f0ff' },
  4: { name: '비즈니스 구역', sub: 'HSK 4급', color: '#8b7cf0', sky: '#efebff' },
  5: { name: '문화 지구', sub: 'HSK 5급', color: '#f07ca8', sky: '#ffeaf3' },
  6: { name: '대학가', sub: 'HSK 6급', color: '#40b3a2', sky: '#e3f7f3' },
  7: { name: '전문가 타워', sub: 'HSK 7~9급', color: '#556070', sky: '#eceff3' },
};

class Art {
  /** 작은 건물 그림 (지붕 + 벽 + 문 + 창 + 간판 아이콘) */
  static building(placeKey, size = 84) {
    const p = PLACES[placeKey] || PLACES.home;
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
      <rect x="14" y="40" width="72" height="52" rx="6" fill="${p.wall}" stroke="#2b2b2b" stroke-width="3"/>
      <path d="M8 44 L50 12 L92 44 Z" fill="${p.roof}" stroke="#2b2b2b" stroke-width="3" stroke-linejoin="round"/>
      <rect x="42" y="64" width="16" height="28" rx="3" fill="${p.roof}" stroke="#2b2b2b" stroke-width="2.5"/>
      <rect x="22" y="54" width="14" height="12" rx="2" fill="#bfe6ff" stroke="#2b2b2b" stroke-width="2.5"/>
      <rect x="64" y="54" width="14" height="12" rx="2" fill="#bfe6ff" stroke="#2b2b2b" stroke-width="2.5"/>
      <circle cx="50" cy="33" r="15" fill="#fff" stroke="#2b2b2b" stroke-width="2.5"/>
      <text x="50" y="40" font-size="19" text-anchor="middle">${p.icon}</text>
    </svg>`;
  }
  /** 이름 글자로 정해지는 NPC 얼굴 (같은 이름이면 늘 같은 얼굴) */
  static face(name, size = 56) {
    let h = 0;
    for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    const skins = ['#ffd9b8', '#f5c79f', '#eab68a', '#ffe3c9'];
    const hairs = ['#2b2118', '#5b3a29', '#1c1c1c', '#8a5a2b', '#3d2b4f'];
    const shirts = ['#ff8a80', '#80cbc4', '#9fa8da', '#ffcc80', '#a5d6a7', '#f48fb1'];
    const skin = skins[h % skins.length], hair = hairs[(h >> 3) % hairs.length], shirt = shirts[(h >> 6) % shirts.length];
    const longHair = (h >> 9) % 2 === 0;
    const old = /爷|奶|阿姨|大姐|老|师傅|医生|经理|总/.test(name);
    const hairPath = longHair
      ? `<path d="M18 40 Q16 14 40 12 Q64 14 62 40 L62 58 Q56 50 56 34 Q40 26 24 34 Q24 50 18 58 Z" fill="${old ? '#cfcfcf' : hair}"/>`
      : `<path d="M20 36 Q18 12 40 12 Q62 12 60 36 Q52 24 40 26 Q28 24 20 36 Z" fill="${old ? '#cfcfcf' : hair}"/>`;
    return `<svg viewBox="0 0 80 80" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="40" cy="40" r="39" fill="#fff" stroke="#2b2b2b" stroke-width="2"/>
      <path d="M14 78 Q16 58 40 58 Q64 58 66 78 Z" fill="${shirt}" stroke="#2b2b2b" stroke-width="2"/>
      <circle cx="40" cy="38" r="20" fill="${skin}" stroke="#2b2b2b" stroke-width="2"/>
      ${hairPath}
      <circle cx="33" cy="40" r="2.6" fill="#2b2b2b"/><circle cx="47" cy="40" r="2.6" fill="#2b2b2b"/>
      <circle cx="29" cy="46" r="3" fill="#ff9e9e" opacity=".55"/><circle cx="51" cy="46" r="3" fill="#ff9e9e" opacity=".55"/>
      <path d="M35 48 Q40 52 45 48" stroke="#2b2b2b" stroke-width="2" fill="none" stroke-linecap="round"/>
      ${old ? '<path d="M30 33 h6 M44 33 h6" stroke="#2b2b2b" stroke-width="1.5"/>' : ''}
    </svg>`;
  }
  /** 내 캐릭터 */
  static me(size = 44) {
    return `<svg viewBox="0 0 80 80" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="40" cy="40" r="39" fill="#fff3c4" stroke="#2b2b2b" stroke-width="2"/>
      <path d="M14 78 Q16 58 40 58 Q64 58 66 78 Z" fill="#4a7bd8" stroke="#2b2b2b" stroke-width="2"/>
      <circle cx="40" cy="38" r="20" fill="#ffd9b8" stroke="#2b2b2b" stroke-width="2"/>
      <path d="M20 34 Q20 14 40 14 Q60 14 60 34 Q50 22 40 28 Q30 22 20 34 Z" fill="#1c1c1c"/>
      <circle cx="33" cy="40" r="2.6" fill="#2b2b2b"/><circle cx="47" cy="40" r="2.6" fill="#2b2b2b"/>
      <path d="M34 47 Q40 53 46 47" stroke="#2b2b2b" stroke-width="2" fill="none" stroke-linecap="round"/>
    </svg>`;
  }
}
