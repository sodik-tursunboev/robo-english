// Joke of the day: short English puns a teen gets at A2–B1, with the trick
// explained in Russian. Rotates by date.
export const JOKES = [
  { en: 'Why did the gamer bring a ladder to school? To get to the next level.', ru: 'next level — «следующий уровень» в игре и «следующий этаж».' },
  { en: 'Why was the football stadium so cool? It was full of fans.', ru: 'fans — это и болельщики, и вентиляторы.' },
  { en: 'Why is the math book sad? It has too many problems.', ru: 'problems — и «задачи», и «проблемы».' },
  { en: "Why can't a bicycle stand up by itself? It's two tired.", ru: 'two tired звучит как too tired — «слишком устал». А у велика две шины (tyres).' },
  { en: "What's a computer's favourite snack? Microchips.", ru: 'chips — чипсы, microchips — микросхемы.' },
  { en: 'Why did the phone wear glasses? It lost its contacts.', ru: 'contacts — контакты в телефоне и контактные линзы.' },
  { en: "Why don't skeletons fight each other? They don't have the guts.", ru: 'guts — кишки и смелость. У скелета нет ни того, ни другого.' },
  { en: 'What do you call a bear with no teeth? A gummy bear.', ru: 'gummy — «беззубый» и мармеладный мишка.' },
  { en: 'Why did the student eat his homework? The teacher said it was a piece of cake.', ru: 'a piece of cake — «проще простого». Буквально — кусок торта.' },
  { en: 'What do you call a fake noodle? An impasta.', ru: 'impasta звучит как impostor — «самозванец». Pasta — макароны.' },
  { en: 'Why did the goalkeeper bring string to the match? To tie the score.', ru: 'tie — завязать и сыграть вничью.' },
  { en: 'Why did the scarecrow win a prize? He was outstanding in his field.', ru: 'outstanding in his field — «лучший в своей сфере» и «стоит в поле».' },
  { en: 'What has keys but can’t open doors? A keyboard.', ru: 'keys — ключи и клавиши.' },
  { en: 'Why was the robot so tired after school? It had a hard drive.', ru: 'hard drive — жёсткий диск и «тяжёлая дорога».' },
];

export function getDailyJoke(date = new Date()) {
  const day = Math.floor(date.getTime() / 86400000);
  return JOKES[day % JOKES.length];
}
