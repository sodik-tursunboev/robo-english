// Absolute-zero starting point. Before ANY reading passage makes sense, a
// learner needs the alphabet, the sounds English has that Russian doesn't,
// and the spelling rules that make English readable. Russian transcriptions
// are approximate — the audio button is the real reference.

export const ALPHABET = [
  { letter: 'A a', name: 'эй', note: 'cat [кэт], name [нейм]' },
  { letter: 'B b', name: 'би', note: 'как «б»' },
  { letter: 'C c', name: 'си', note: '«к» (cat) или «с» (city)' },
  { letter: 'D d', name: 'ди', note: 'как «д»' },
  { letter: 'E e', name: 'и', note: 'egg [эг], me [ми]' },
  { letter: 'F f', name: 'эф', note: 'как «ф»' },
  { letter: 'G g', name: 'джи', note: '«г» (go) или «дж» (gym)' },
  { letter: 'H h', name: 'эйч', note: 'лёгкий выдох, как «х» без шума' },
  { letter: 'I i', name: 'ай', note: 'it [ит], like [лайк]' },
  { letter: 'J j', name: 'джей', note: 'как «дж»' },
  { letter: 'K k', name: 'кей', note: 'как «к»' },
  { letter: 'L l', name: 'эл', note: 'твёрже, чем в русском' },
  { letter: 'M m', name: 'эм', note: 'как «м»' },
  { letter: 'N n', name: 'эн', note: 'как «н»' },
  { letter: 'O o', name: 'оу', note: 'not [нот], go [гоу]' },
  { letter: 'P p', name: 'пи', note: 'как «п», с придыханием' },
  { letter: 'Q q', name: 'кью', note: 'почти всегда qu = «кв»' },
  { letter: 'R r', name: 'ар', note: 'язык не касается нёба — не раскатистое' },
  { letter: 'S s', name: 'эс', note: '«с» или «з» (is)' },
  { letter: 'T t', name: 'ти', note: 'как «т», с придыханием' },
  { letter: 'U u', name: 'ю', note: 'cup [кап], use [юз]' },
  { letter: 'V v', name: 'ви', note: 'как «в», нижняя губа к верхним зубам' },
  { letter: 'W w', name: 'дабл-ю', note: 'губы трубочкой: «у-в»' },
  { letter: 'X x', name: 'экс', note: 'как «кс»' },
  { letter: 'Y y', name: 'уай', note: 'yes [йес], my [май]' },
  { letter: 'Z z', name: 'зед / зи', note: 'как «з»' },
];

// Sounds that have no direct Russian equivalent — the hardest part for
// Russian speakers, so they get their own section (replaces "special letters").
export const SPECIAL_LETTERS = [
  { letter: 'th (звонкий)', name: 'ð', note: 'кончик языка между зубами, голос включён', example: 'this — этот' },
  { letter: 'th (глухой)', name: 'θ', note: 'кончик языка между зубами, только воздух', example: 'think — думать' },
  { letter: 'w', name: 'w', note: 'не «в»! Губы округлены, как для «у»', example: 'water — вода' },
  { letter: 'ng', name: 'ŋ', note: 'носовой звук, «г» не произносится', example: 'sing — петь' },
  { letter: 'r', name: 'r', note: 'язык поднят, но не касается нёба', example: 'red — красный' },
  { letter: 'h', name: 'h', note: 'просто выдох, без хрипа', example: 'house — дом' },
];

export const SOUND_RULES = [
  { combo: 'sh', sound: '«ш»', example: 'ship — корабль', exampleRu: 'шип' },
  { combo: 'ch', sound: '«ч»', example: 'chair — стул', exampleRu: 'чэа' },
  { combo: 'ee / ea', sound: '«и:» (долгое)', example: 'see — видеть', exampleRu: 'си:' },
  { combo: 'oo', sound: '«у» (долгое или короткое)', example: 'food — еда', exampleRu: 'фуд' },
  { combo: 'ai / ay', sound: '«эй»', example: 'day — день', exampleRu: 'дэй' },
  { combo: 'ou / ow', sound: '«ау»', example: 'house — дом', exampleRu: 'хаус' },
  { combo: 'oi / oy', sound: '«ой»', example: 'boy — мальчик', exampleRu: 'бой' },
  { combo: 'ph', sound: '«ф»', example: 'phone — телефон', exampleRu: 'фоун' },
  { combo: 'kn-', sound: '«н» (k не читается)', example: 'know — знать', exampleRu: 'ноу' },
  { combo: 'wr-', sound: '«р» (w не читается)', example: 'write — писать', exampleRu: 'райт' },
  { combo: 'тихая e', sound: 'e на конце не читается, а буква перед ней «поёт» своё имя', example: 'name — имя', exampleRu: 'нейм' },
  { combo: 'igh', sound: '«ай»', example: 'night — ночь', exampleRu: 'найт' },
];

export const FIRST_PHRASES = [
  { en: 'Hello!', ru: 'Привет!', phonetic: 'хэлоу' },
  { en: 'Good morning!', ru: 'Доброе утро!', phonetic: 'гуд монин' },
  { en: 'Good afternoon!', ru: 'Добрый день!', phonetic: 'гуд афтэнун' },
  { en: 'Good evening!', ru: 'Добрый вечер!', phonetic: 'гуд ивнин' },
  { en: 'Bye!', ru: 'Пока!', phonetic: 'бай' },
  { en: 'See you later!', ru: 'До встречи!', phonetic: 'си ю лэйтэ' },
  { en: 'Thank you!', ru: 'Спасибо!', phonetic: 'сэнк ю' },
  { en: 'Please.', ru: 'Пожалуйста.', phonetic: 'пли:з' },
  { en: 'Sorry! / Excuse me!', ru: 'Извините!', phonetic: 'сори / икскьюз ми' },
  { en: 'Yes / No', ru: 'Да / Нет', phonetic: 'йес / ноу' },
  { en: 'How are you?', ru: 'Как дела?', phonetic: 'хау ар ю' },
  { en: "I'm fine, thanks.", ru: 'Хорошо, спасибо.', phonetic: 'айм файн сэнкс' },
  { en: 'My name is…', ru: 'Меня зовут…', phonetic: 'май нейм из' },
  { en: "I don't understand.", ru: 'Я не понимаю.', phonetic: 'ай доунт андэстэнд' },
  { en: 'Do you speak Russian?', ru: 'Вы говорите по-русски?', phonetic: 'ду ю спик рашн' },
];

export const ARTICLE_RULE = {
  title: 'Артикли — a, an, the',
  body: 'В русском артиклей нет, а в английском они почти в каждой фразе. «a / an» — «один из многих» (первое упоминание), «the» — «тот самый, уже известный». Перед согласным звуком — a, перед гласным — an.',
  items: [
    { article: 'a', gender: 'один предмет (перед согласным звуком)', example: 'a table — стол' },
    { article: 'an', gender: 'один предмет (перед гласным звуком)', example: 'an apple — яблоко' },
    { article: 'the', gender: 'конкретный, уже известный предмет', example: 'the book — эта книга' },
    { article: '—', gender: 'нет артикля: множественное число и неисчисляемое в общем смысле', example: 'books — книги' },
  ],
};
