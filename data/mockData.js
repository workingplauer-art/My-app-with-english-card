/**
 * data/mockData.js — 35 заявок на разговорный клуб (домен приложения).
 * Каждая запись: контакты клиента, адрес площадки, гео-координаты,
 * история статусов, приоритет, фотографии. Данные детерминированные.
 * Фото — URI-строки: офлайн они хранятся локально, UI позже покажет заглушку.
 */

const DAY = 86400000;
const HOUR = 3600000;

export const BOOKING_STATUSES = ['new', 'confirmed', 'attended', 'cancelled'];
export const STATUS_LABELS = { new: 'Новая', confirmed: 'Подтверждена', attended: 'Посещена', cancelled: 'Отменена' };
export const PRIORITIES = ['low', 'normal', 'high'];
export const PRIORITY_LABELS = { low: 'Низкий', normal: 'Обычный', high: 'Высокий' };

const PEOPLE = [
  ['Анна Смирнова', 'anna.smirnova'], ['Дмитрий Кузнецов', 'dmitry.kuznetsov'],
  ['Мария Попова', 'maria.popova'], ['Иван Соколов', 'ivan.sokolov'],
  ['Екатерина Лебедева', 'ekaterina.lebedeva'], ['Алексей Новиков', 'alexey.novikov'],
  ['Ольга Морозова', 'olga.morozova'], ['Сергей Волков', 'sergey.volkov'],
  ['Наталья Козлова', 'natalia.kozlova'], ['Павел Орлов', 'pavel.orlov'],
  ['Юлия Соловьёва', 'yulia.solovyova'], ['Андрей Васильев', 'andrey.vasiliev'],
  ['Татьяна Зайцева', 'tatiana.zaytseva'], ['Максим Петров', 'maxim.petrov'],
  ['Елена Фёдорова', 'elena.fedorova'], ['Николай Михайлов', 'nikolay.mikhailov'],
  ['Светлана Белова', 'svetlana.belova'], ['Артём Тарасов', 'artem.tarasov'],
  ['Ирина Крылова', 'irina.krylova'], ['Виктор Сидоров', 'viktor.sidorov'],
  ['Алина Гусева', 'alina.guseva'], ['Роман Киселёв', 'roman.kiselev'],
  ['Дарья Макарова', 'darya.makarova'], ['Егор Андреев', 'egor.andreev'],
  ['Ксения Николаева', 'ksenia.nikolaeva'], ['Владимир Степанов', 'vladimir.stepanov'],
  ['Полина Сергеева', 'polina.sergeeva'], ['Денис Захаров', 'denis.zakharov'],
  ['Вероника Павлова', 'veronika.pavlova'], ['Григорий Семёнов', 'grigory.semenov'],
  ['Алёна Воронова', 'alena.voronova'], ['Станислав Голубев', 'stanislav.golubev'],
  ['Валерия Виноградова', 'valeria.vinogradova'], ['Кирилл Богданов', 'kirill.bogdanov'],
  ['Людмила Карпова', 'lyudmila.karpova'],
];

const VENUES = [
  { city: 'Москва', street: 'ул. Мясницкая, 13', venue: 'Антикафе «Циферблат»', lat: 55.7622, lng: 37.6321 },
  { city: 'Москва', street: 'ул. Покровка, 17', venue: 'Кофейня «Skuratov»', lat: 55.7596, lng: 37.6455 },
  { city: 'Санкт-Петербург', street: 'Невский пр., 60', venue: 'Антикафе «Free People»', lat: 59.9331, lng: 30.3502 },
  { city: 'Санкт-Петербург', street: 'ул. Рубинштейна, 15', venue: 'Кофейня «Больше кофе»', lat: 59.928, lng: 30.3438 },
  { city: 'Казань', street: 'ул. Баумана, 44', venue: 'Антикафе «Дом чая»', lat: 55.7921, lng: 49.1123 },
  { city: 'Екатеринбург', street: 'ул. Малышева, 51', venue: 'Библиотека «Белинка»', lat: 56.8375, lng: 60.6054 },
  { city: 'Новосибирск', street: 'Красный пр., 22', venue: 'Кофейня «Академия»', lat: 55.0302, lng: 82.9204 },
  { city: 'Нижний Новгород', street: 'ул. Большая Покровская, 18', venue: 'Антикафе «Мишка»', lat: 56.3221, lng: 43.9987 },
];

const TOPICS = ['Small Talk', 'Travel & Airports', 'Job Interview', 'Movies & Series', 'Coffee & Food', 'Business Emails', 'Music & Concerts'];
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const STATUS_PLAN = ['confirmed', 'new', 'attended', 'confirmed', 'cancelled', 'attended', 'new'];
const PRIORITY_PLAN = ['normal', 'high', 'normal', 'low', 'normal', 'high', 'normal'];
const NOTES = ['', 'Просит место у окна', 'Первая встреча, нужен куратор', 'Оплатил абонемент на месяц', 'Предпочитает вечерние встречи', 'Придёт с другом'];

function phone(i) {
  const a = String(900 + ((i * 37) % 100));
  const b = String(100 + ((i * 53) % 900));
  const c = String(10 + ((i * 17) % 90));
  const d = String(10 + ((i * 29) % 90));
  return `+7 (${a}) ${b}-${c}-${d}`;
}

function buildHistory(status, createdMs, scheduledMs, i) {
  const h = [{ status: 'new', at: new Date(createdMs).toISOString(), comment: 'Заявка создана' }];
  const viaConfirmed = status !== 'new' && !(status === 'cancelled' && i % 2 === 0);
  if (viaConfirmed) {
    h.push({ status: 'confirmed', at: new Date(createdMs + 6 * HOUR).toISOString(), comment: 'Место подтверждено администратором' });
  }
  if (status === 'attended') {
    h.push({ status: 'attended', at: new Date(scheduledMs + 2 * HOUR).toISOString(), comment: 'Ученик посетил встречу' });
  }
  if (status === 'cancelled') {
    h.push({ status: 'cancelled', at: new Date(createdMs + (viaConfirmed ? 26 : 9) * HOUR).toISOString(), comment: 'Отмена по просьбе клиента' });
  }
  return h;
}

function build() {
  return PEOPLE.map(([name, handle], i) => {
    const v = VENUES[i % VENUES.length];
    const status = STATUS_PLAN[i % STATUS_PLAN.length];
    const createdMs = Date.now() - ((i % 12) + 2) * DAY - (i % 5) * HOUR;

    const scheduled = new Date(
      status === 'attended' || status === 'cancelled'
        ? createdMs + (1 + (i % 2)) * DAY       // прошедшие встречи — в прошлом
        : Date.now() + (1 + (i % 14)) * DAY     // активные — в будущем
    );
    scheduled.setHours(19, 0, 0, 0);

    const history = buildHistory(status, createdMs, scheduled.getTime(), i);

    return {
      id: `bk-${String(i + 1).padStart(3, '0')}`,
      topic: TOPICS[i % TOPICS.length],
      level: LEVELS[i % LEVELS.length],
      client: {
        name,
        phone: phone(i),
        email: `${handle}@example.com`,
        telegram: `@${handle.replace('.', '_')}`,
      },
      address: { city: v.city, street: v.street, venue: v.venue },
      geo: { lat: +(v.lat + (i % 3) * 0.001).toFixed(4), lng: +(v.lng + (i % 4) * 0.001).toFixed(4) },
      status,
      statusHistory: history,
      priority: PRIORITY_PLAN[i % PRIORITY_PLAN.length],
      photos: [
        `https://i.pravatar.cc/150?img=${(i % 70) + 1}`,
        `https://picsum.photos/seed/club-${i + 1}/400/240`,
      ],
      seats: 4 + (i % 5),
      notes: NOTES[i % NOTES.length],
      scheduledAt: scheduled.toISOString(),
      createdAt: new Date(createdMs).toISOString(),
      updatedAt: history[history.length - 1].at,
    };
  });
}

export const MOCK_BOOKINGS = build(); // 35 записей
export default MOCK_BOOKINGS;