/**
 * Наборы карточек: 3 набора (5 / 12 / 18 слов), переводы RU + ES и примеры.
 * Язык перевода переключается в настройках и реально меняет тексты на экранах.
 */
const w = (id, en, ipa, ru, es, ex, exRu, exEs) => ({ id, en, ipa, ru, es, ex, exRu, exEs });

export const SETS = [
  {
    id: 'basic', title: 'Базовые слова', subtitle: 'Первые слова на каждый день',
    description: 'Пять знакомых ситуаций, чтобы начать говорить по-английски.',
    icon: 'albums-outline', level: 'Начальный уровень', featured: true,
    words: [
      w('b1', 'apple', '/ˈæpl/', 'яблоко', 'manzana', 'I eat an apple every day.', 'Я ем яблоко каждый день.', 'Como una manzana cada día.'),
      w('b2', 'food', '/fuːd/', 'еда', 'comida', 'Food gives us energy.', 'Еда даёт нам энергию.', 'La comida nos da energía.'),
      w('b3', 'water', '/ˈwɔːtər/', 'вода', 'agua', 'Can I have a glass of water?', 'Можно мне стакан воды?', '¿Me da un vaso de agua?'),
      w('b4', 'dad', '/dæd/', 'папа', 'papá', 'My dad works in a bank.', 'Мой папа работает в банке.', 'Mi papá trabaja en un banco.'),
      w('b5', 'mom', '/mɑːm/', 'мама', 'mamá', 'Mom makes the best soup.', 'Мама готовит лучший суп.', 'Mamá prepara la mejor sopa.'),
    ],
  },
  {
    id: 'greetings', title: 'Приветствия', subtitle: 'Знакомство и короткие диалоги',
    description: 'Вежливые фразы для первого разговора.',
    icon: 'chatbubbles-outline', level: 'Начальный уровень',
    words: [
      w('g1', 'hello', '/həˈloʊ/', 'привет', 'hola', 'Hello! How are you?', 'Привет! Как дела?', '¡Hola! ¿Cómo estás?'),
      w('g2', 'hi', '/haɪ/', 'привет (разг.)', 'hola', 'Hi, see you at five.', 'Привет, увидимся в пять.', 'Hola, nos vemos a las cinco.'),
      w('g3', 'good morning', '/ɡʊd ˈmɔːrnɪŋ/', 'доброе утро', 'buenos días', 'Good morning, everyone!', 'Доброе утро всем!', '¡Buenos días a todos!'),
      w('g4', 'good afternoon', '/ɡʊd ˌæftərˈnuːn/', 'добрый день', 'buenas tardes', 'Good afternoon, sir.', 'Добрый день, сэр.', 'Buenas tardes, señor.'),
      w('g5', 'good evening', '/ɡʊd ˈiːvnɪŋ/', 'добрый вечер', 'buenas noches', 'Good evening, friends.', 'Добрый вечер, друзья.', 'Buenas noches, amigos.'),
      w('g6', 'goodbye', '/ɡʊdˈbaɪ/', 'до свидания', 'adiós', 'Goodbye, see you tomorrow.', 'До свидания, до завтра.', 'Adiós, hasta mañana.'),
      w('g7', 'see you', '/siː juː/', 'увидимся', 'nos vemos', 'See you on Monday!', 'Увидимся в понедельник!', '¡Nos vemos el lunes!'),
      w('g8', 'please', '/pliːz/', 'пожалуйста', 'por favor', 'Two coffees, please.', 'Два кофе, пожалуйста.', 'Dos cafés, por favor.'),
      w('g9', 'thank you', '/θæŋk juː/', 'спасибо', 'gracias', 'Thank you for your help.', 'Спасибо за помощь.', 'Gracias por tu ayuda.'),
      w('g10', 'sorry', '/ˈsɑːri/', 'извините', 'perdón', 'Sorry, I am late.', 'Извините, я опоздал.', 'Perdón, llego tarde.'),
      w('g11', 'excuse me', '/ɪkˈskjuːz miː/', 'простите', 'disculpe', 'Excuse me, where is the metro?', 'Простите, где метро?', 'Disculpe, ¿dónde está el metro?'),
      w('g12', 'nice to meet you', '/naɪs tə miːt juː/', 'приятно познакомиться', 'encantado', 'Nice to meet you, Anna.', 'Приятно познакомиться, Анна.', 'Encantado, Anna.'),
    ],
  },
  {
    id: 'travel', title: 'Путешествия', subtitle: 'В аэропорту, отеле и городе',
    description: 'Слова, которые выручают в поездке.',
    icon: 'paper-plane-outline', level: 'Базовый уровень',
    words: [
      w('t1', 'airport', '/ˈerpɔːrt/', 'аэропорт', 'aeropuerto', 'The airport is far from here.', 'Аэропорт далеко отсюда.', 'El aeropuerto está lejos de aquí.'),
      w('t2', 'flight', '/flaɪt/', 'рейс', 'vuelo', 'Our flight is at noon.', 'Наш рейс в полдень.', 'Nuestro vuelo es al mediodía.'),
      w('t3', 'ticket', '/ˈtɪkɪt/', 'билет', 'billete', 'I bought a ticket online.', 'Я купил билет онлайн.', 'Compré un billete en línea.'),
      w('t4', 'passport', '/ˈpæspɔːrt/', 'паспорт', 'pasaporte', 'Show your passport, please.', 'Покажите паспорт, пожалуйста.', 'Muestre su pasaporte, por favor.'),
      w('t5', 'luggage', '/ˈlʌɡɪdʒ/', 'багаж', 'equipaje', 'My luggage is very heavy.', 'Мой багаж очень тяжёлый.', 'Mi equipaje es muy pesado.'),
      w('t6', 'hotel', '/hoʊˈtel/', 'отель', 'hotel', 'The hotel is near the beach.', 'Отель рядом с пляжем.', 'El hotel está cerca de la playa.'),
      w('t7', 'room', '/ruːm/', 'номер', 'habitación', 'Our room has a sea view.', 'Из нашего номера видно море.', 'Nuestra habitación tiene vista al mar.'),
      w('t8', 'booking', '/ˈbʊkɪŋ/', 'бронирование', 'reserva', 'I have a booking for two nights.', 'У меня бронь на две ночи.', 'Tengo una reserva para dos noches.'),
      w('t9', 'map', '/mæp/', 'карта', 'mapa', 'Check the map, please.', 'Посмотрите на карту, пожалуйста.', 'Mire el mapa, por favor.'),
      w('t10', 'city', '/ˈsɪti/', 'город', 'ciudad', 'This city is very old.', 'Этот город очень старый.', 'Esta ciudad es muy antigua.'),
      w('t11', 'museum', '/mjuˈziːəm/', 'музей', 'museo', 'The museum opens at ten.', 'Музей открывается в десять.', 'El museo abre a las diez.'),
      w('t12', 'beach', '/biːtʃ/', 'пляж', 'playa', 'We spend the day at the beach.', 'Мы проводим день на пляже.', 'Pasamos el día en la playa.'),
      w('t13', 'train', '/treɪn/', 'поезд', 'tren', 'The train leaves in an hour.', 'Поезд отправляется через час.', 'El tren sale en una hora.'),
      w('t14', 'bus', '/bʌs/', 'автобус', 'autobús', 'Take bus number seven.', 'Садитесь на автобус номер семь.', 'Tome el autobús número siete.'),
      w('t15', 'taxi', '/ˈtæksi/', 'такси', 'taxi', 'Call a taxi to the station.', 'Вызови такси до вокзала.', 'Llama un taxi a la estación.'),
      w('t16', 'street', '/striːt/', 'улица', 'calle', 'Our street is quiet at night.', 'Наша улица тихая ночью.', 'Nuestra calle es tranquila de noche.'),
      w('t17', 'souvenir', '/ˌsuːvəˈnɪr/', 'сувенир', 'recuerdo', 'I bought a small souvenir.', 'Я купил небольшой сувенир.', 'Compré un pequeño recuerdo.'),
      w('t18', 'journey', '/ˈdʒɜːrni/', 'путешествие', 'viaje', 'The journey takes two hours.', 'Путешествие занимает два часа.', 'El viaje dura dos horas.'),
    ],
  },
];

export const LANGUAGES = [
  { code: 'ru', label: 'Русский', native: 'Русский' },
  { code: 'es', label: 'Испанский', native: 'Español' },
];

export const getSet = (id) => SETS.find((s) => s.id === id);
export const languageLabel = (code) => (LANGUAGES.find((l) => l.code === code) || LANGUAGES[0]).label;
export const getTranslation = (word, lang) => word[lang] || word.ru;
export const getExampleTranslation = (word, lang) => (lang === 'es' ? word.exEs : word.exRu);