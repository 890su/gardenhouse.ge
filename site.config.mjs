// Единственное место, где меняются контакты, цены и режим публикации.
// После правок: node build.mjs

export const site = {
  // Адрес сайта без слэша в конце, например 'https://ezo.ge'. Нужен для canonical, hreflang и Open Graph.
  baseUrl: 'https://gardenhouse.ge',
  // false — страницы закрыты от индексации (прототип). Перед запуском поставить true.
  index: true,

  // Контакты. Пустое значение — кнопка ведёт к форме заявки.
  phone: '', // '+995 5XX XX XX XX'
  whatsapp: '', // только цифры: '9955XXXXXXXX'
  telegram: '', // имя пользователя без @
  email: '',

  // Приём заявок. POST JSON на этот адрес (Make, Zapier, n8n, свой сервер, Formspree и т. п.).
  // Пустое значение + заполненный whatsapp — заявка открывается в WhatsApp с готовым текстом.
  // Оба пустые — демо-режим: заявка нигде не сохраняется.
  formEndpoint: '',

  // Campaign terms must be confirmed before a real discount/code is advertised.
  // delayMs counts foreground viewing time. Exit/scroll popups are intentionally off.
  promo: { code: '', discount: '', forAll: false, delayMs: 30000, revision: 'banner-30s-v2', exitIntent: false },

  // Цены. Публикуем только подтверждённое.
  priceFrom: 12000, // GEL, домокомплект при самовывозе
  assemblyPct: [15, 20], // сборка на готовом фундаменте с финишной кровлей, % от цены комплекта
  productionMonths: '1,5–2', // срок изготовления при отсутствии на складе, после предоплаты

  // Экспозиция
  showroomOpen: false,
};

// Модели. price: null — «по запросу». Поставьте число в GEL, и калькулятор начнёт считать.
// Площади и упаковка — по каталогу Борисовского ДОКа 2025, стр. в поле page.
export const models = [
  { id: 'elza', w: 3.8, d: 4.8, wall: 44, rooms: [['room', 11.3], ['terrace', 4.2]], packs: 1, packLen: 5, weight: 1723, price: null, page: 35, stock: false },
  { id: 'diogu', w: 5, d: 4, wall: 44, rooms: [['room', 17.5]], packs: 1, packLen: 5.5, weight: 1830, price: null, page: 37, stock: false },
  { id: 'naina', w: 5, d: 5, wall: 44, rooms: [['room', 19.1], ['bath', 2.9]], packs: 2, packLen: 6, weight: 2543, price: null, page: 74, stock: false },
];

// ОЦЕНКА: «комплект от» по моделям для сайта и квиза. Не подтверждено владельцем — проверьте до запуска.
// Пустой объект или null у модели — сайт пишет «цена по запросу».
export const priceEstimate = {
  confirmed: false, // true — убрать пометку «ориентир» на сайте
  kitFrom: { elza: 12000, diogu: 18000, naina: 28000 }, // GEL, комплект при самовывозе
  deliveryNote: true, // доставка всегда «по адресу», в диапазон не входит
};

// Вариант «Наины» для дома с участком
export const naina66 = { id: 'naina66', w: 6, d: 6, wall: 44, rooms: [['room', 28.6], ['bath', 3.3]], page: 74 };

export const catalogUrl = 'https://borisovdok.by/storage/docs/June2025/ZJ2F9cX56oCyrsxGApw1.pdf';

// Изолированные демонстрационные тарифы конфигуратора. Не являются ценами каталога.
// После утверждения прайса: demo=false, заполнить models[].price и confirmedRates.
export const calculator = {
  demo: true,
  demoKitPrices: { elza: 12000, diogu: 18000, naina: 28000 },
  demoRates: {
    foundation: [1800, 3500], roof: [1400, 2400], treatment: [800, 1400],
    terrace: [2200, 3600], insulationPerM2: [150, 240], utilities: [6500, 9500],
    delivery: { batumi: [900, 1600], tbilisi: [1700, 2800] },
  },
  confirmedRates: {},
  // Полный срок — демонстрационный. Подтверждён только срок изготовления 1,5–2 мес.
  demoDays: {
    production: [45, 60], stock: [0, 3], foundation: [4, 9], assembly: [2, 5],
    roof: [1, 2], treatment: [2, 4], terrace: [1, 3], insulation: [3, 6], utilities: [4, 8],
    delivery: { batumi: [10, 18], tbilisi: [12, 21] },
    localDelivery: { batumi: [1, 3], tbilisi: [2, 5] },
  },
};

// Каталог калькулятора. ОЦЕНКА: признак «для круглогодичного проживания» (с утеплением) — подтвердить до запуска.
// При фильтре «круглый год» калькулятор сразу отмечает опцию утепления.
export const catalogMeta = { yearRound: { elza: false, diogu: true, naina: true } };
