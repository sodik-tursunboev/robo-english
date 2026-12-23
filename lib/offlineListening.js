// Built-in listening tracks. Used when every AI model is busy, so the
// Listening mission never dead-ends. Audio comes from the normal TTS.

export const OFFLINE_TRACKS = [
  {
    level: 'A1',
    title: 'My Best Friend (Мой лучший друг)',
    script: 'Hi, I am Tim. I am thirteen. My best friend is Alex. He is fourteen. We go to the same school. After school we play football in the park. Alex is a good goalkeeper. I like games, and Alex likes music. On Saturday we play video games at my house.',
    translation: 'Привет, я Тим. Мне тринадцать. Мой лучший друг — Алекс. Ему четырнадцать. Мы ходим в одну школу. После школы мы играем в футбол в парке. Алекс — хороший вратарь. Я люблю игры, а Алекс любит музыку. В субботу мы играем в видеоигры у меня дома.',
    questions: [
      { question: 'Сколько лет Тиму?', options: ['12', '13', '14', '15'], answerIndex: 1 },
      { question: 'Где они играют в футбол?', options: ['В школе', 'Дома', 'В парке', 'На стадионе'], answerIndex: 2 },
      { question: 'Кем играет Алекс?', options: ['Нападающим', 'Защитником', 'Вратарём', 'Тренером'], answerIndex: 2 },
      { question: 'Что они делают в субботу?', options: ['Играют в видеоигры', 'Ходят в кино', 'Учат уроки', 'Слушают музыку'], answerIndex: 0 },
    ],
  },
  {
    level: 'A1',
    title: 'At the Shop (В магазине)',
    script: 'Good morning! Can I have a bottle of water, please? And two apples. How much is it? It is three dollars. Here you are. Thank you! Have a nice day. You too!',
    translation: 'Доброе утро! Можно бутылку воды, пожалуйста? И два яблока. Сколько это стоит? Три доллара. Вот, пожалуйста. Спасибо! Хорошего дня. И вам!',
    questions: [
      { question: 'Что покупают первым?', options: ['Сок', 'Воду', 'Хлеб', 'Молоко'], answerIndex: 1 },
      { question: 'Сколько яблок?', options: ['Одно', 'Два', 'Три', 'Пять'], answerIndex: 1 },
      { question: 'Сколько стоит покупка?', options: ['Два доллара', 'Три доллара', 'Пять долларов', 'Десять долларов'], answerIndex: 1 },
      { question: 'Какое время суток?', options: ['Утро', 'День', 'Вечер', 'Ночь'], answerIndex: 0 },
    ],
  },
  {
    level: 'A2',
    title: 'The Big Match (Большой матч)',
    script: 'Last Sunday our school team played against the team from the next town. It was raining, and the pitch was very wet. In the first half nobody scored. In the second half, our captain Daniel scored a great goal with his left foot. Ten minutes later they scored too. The final score was one-one, but everybody said it was the best match of the year.',
    translation: 'В прошлое воскресенье наша школьная команда играла против команды из соседнего города. Шёл дождь, и поле было очень мокрым. В первом тайме никто не забил. Во втором тайме наш капитан Дэниел забил отличный гол левой ногой. Через десять минут они тоже забили. Итоговый счёт был 1:1, но все сказали, что это был лучший матч года.',
    questions: [
      { question: 'Когда был матч?', options: ['В субботу', 'В воскресенье', 'В пятницу', 'В понедельник'], answerIndex: 1 },
      { question: 'Какая была погода?', options: ['Солнечно', 'Снег', 'Дождь', 'Ветер'], answerIndex: 2 },
      { question: 'Кто забил гол за школьную команду?', options: ['Вратарь', 'Тренер', 'Капитан Дэниел', 'Новый игрок'], answerIndex: 2 },
      { question: 'Чем закончился матч?', options: ['Победой 1:0', 'Поражением 0:1', 'Ничьей 1:1', 'Победой 2:1'], answerIndex: 2 },
    ],
  },
  {
    level: 'A2',
    title: 'A New Game (Новая игра)',
    script: 'Yesterday my brother bought a new video game. It is about space. You fly a small ship and you must find a lost planet. The graphics are amazing, but the game is quite difficult. I played for two hours and I only finished the first level. My mum said I must do my homework first, so I will play again tomorrow.',
    translation: 'Вчера мой брат купил новую видеоигру. Она про космос. Ты летаешь на маленьком корабле и должен найти потерянную планету. Графика потрясающая, но игра довольно сложная. Я играл два часа и прошёл только первый уровень. Мама сказала, что сначала нужно сделать домашку, так что я снова поиграю завтра.',
    questions: [
      { question: 'Кто купил игру?', options: ['Папа', 'Брат', 'Друг', 'Сам рассказчик'], answerIndex: 1 },
      { question: 'О чём игра?', options: ['О футболе', 'О машинах', 'О космосе', 'О драконах'], answerIndex: 2 },
      { question: 'Сколько уровней он прошёл?', options: ['Ни одного', 'Один', 'Два', 'Всю игру'], answerIndex: 1 },
      { question: 'Почему он перестал играть?', options: ['Сломался компьютер', 'Нужно сделать домашку', 'Стало скучно', 'Пришёл друг'], answerIndex: 1 },
    ],
  },
  {
    level: 'B1',
    title: 'Learning to Skate (Учусь кататься на скейте)',
    script: 'When I first tried skateboarding, I was sure it would be easy. I had watched hundreds of videos online, so I thought I knew everything. In reality, I fell off the board about twenty times in the first hour. My friend Mark, who has been skating for three years, told me the secret: stop looking at your feet and look where you want to go. After a week of practice I could ride down the street without falling, and now I am trying to learn my first trick.',
    translation: 'Когда я впервые попробовал скейтборд, я был уверен, что это легко. Я посмотрел сотни видео, поэтому думал, что знаю всё. На деле за первый час я упал с доски раз двадцать. Мой друг Марк, который катается уже три года, рассказал секрет: перестань смотреть на ноги и смотри туда, куда хочешь ехать. Через неделю тренировок я мог проехать по улице не падая, а сейчас пытаюсь выучить свой первый трюк.',
    questions: [
      { question: 'Почему он думал, что это будет легко?', options: ['Он раньше катался на роликах', 'Он посмотрел много видео', 'Ему так сказал Марк', 'Доска была очень хорошей'], answerIndex: 1 },
      { question: 'Сколько раз он упал в первый час?', options: ['Ни разу', 'Около пяти', 'Около двадцати', 'Сто раз'], answerIndex: 2 },
      { question: 'Какой совет дал Марк?', options: ['Купить новую доску', 'Смотреть, куда едешь, а не на ноги', 'Кататься только в парке', 'Надеть шлем'], answerIndex: 1 },
      { question: 'Что он делает сейчас?', options: ['Бросил скейт', 'Учит первый трюк', 'Учит Марка', 'Участвует в соревнованиях'], answerIndex: 1 },
    ],
  },
  {
    level: 'B2',
    title: 'Too Much Screen Time? (Слишком много экрана?)',
    script: 'Scientists have been arguing for years about whether teenagers spend too much time in front of screens. Some studies suggest that heavy social media use can affect sleep and concentration. However, other researchers point out that it really depends on what you are doing. Learning a language, building something in a game or chatting with friends is not the same as scrolling through videos for hours. Most experts agree on one simple rule: put your phone away at least an hour before you go to bed.',
    translation: 'Учёные годами спорят, не проводят ли подростки слишком много времени перед экранами. Некоторые исследования показывают, что активное использование соцсетей может влиять на сон и концентрацию. Однако другие исследователи отмечают, что всё зависит от того, чем ты занимаешься. Учить язык, строить что-то в игре или общаться с друзьями — не то же самое, что часами листать видео. Большинство экспертов сходятся в одном простом правиле: убирай телефон хотя бы за час до сна.',
    questions: [
      { question: 'На что, по некоторым исследованиям, влияют соцсети?', options: ['На рост', 'На сон и концентрацию', 'На зрение и слух', 'На оценки по математике'], answerIndex: 1 },
      { question: 'Что, по мнению других учёных, важнее всего?', options: ['Сколько стоит телефон', 'Чем именно ты занимаешься', 'Во сколько ты встаёшь', 'Какая у тебя игра'], answerIndex: 1 },
      { question: 'Что приводится как пример полезного занятия?', options: ['Листать видео', 'Учить язык', 'Смотреть рекламу', 'Спать с телефоном'], answerIndex: 1 },
      { question: 'Какое правило советуют эксперты?', options: ['Не пользоваться телефоном вообще', 'Убирать телефон за час до сна', 'Играть только по выходным', 'Выключать звук'], answerIndex: 1 },
    ],
  },
];

const ORDER = ['A1', 'A2', 'B1', 'B2'];

/** Picks a built-in track near the level, avoiding recently played titles. */
export function pickOfflineTrack(level = 'A1', avoid = []) {
  const li = Math.max(0, ORDER.indexOf(level));
  const near = OFFLINE_TRACKS.filter((t) => Math.abs(ORDER.indexOf(t.level) - li) <= 1);
  const fresh = near.filter((t) => !avoid.includes(t.title));
  const pool = fresh.length ? fresh : near.length ? near : OFFLINE_TRACKS;
  return { ...pool[Math.floor(Math.random() * pool.length)], offline: true };
}
