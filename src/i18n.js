export const LANGS = ['en', 'ru', 'uz'];
export const LANG_NAMES = { en: 'English', ru: 'Русский', uz: 'O‘zbekcha' };

const uz = {
  tagline: 'Inglizcha, ruscha va o‘zbekcha so‘zlar bir joyda. Qidiring, saqlang, yodlang.',
  login: 'Kirish', register: 'Ro‘yxatdan o‘tish', logout: 'Chiqish',
  username: 'Foydalanuvchi nomi', usernameHint: '3–24 ta belgi: lotin harflari, raqam, nuqta yoki _',
  password: 'Parol', passwordHint: 'Kamida 6 ta belgi. Parolni eslab qoling: uni tiklash hozircha yo‘q.',
  showPassword: 'Parolni ko‘rsatish', hidePassword: 'Parolni yashirish',
  noAccount: 'Hisobingiz yo‘qmi?', haveAccount: 'Hisobingiz bormi?',
  learnQuestion: 'Qaysi tilni o‘rganasiz?', learnLogin: 'Til (almashtirmoqchi bo‘lsangiz)', learnLater: 'Tilni keyin istalgan payt almashtirasiz.',
  chooseLearn: 'O‘rganadigan tilni tanlang.', uiLanguage: 'Ilova tili',
  learning: { en: 'Ingliz tili', ru: 'Rus tili', uz: 'O‘zbek tili' },
  tabSearch: 'Lug‘at', tabLearn: 'Yodlash', tabWords: 'So‘zlarim', tabProfile: 'Profil',
  searchLabel: 'So‘z qidirish', searchPlaceholder: 'Istalgan tilda so‘z yozing', clear: 'Tozalash',
  popular: 'Ko‘p ishlatiladigan so‘zlar', refresh: 'Boshqalari',
  nothing: '«{q}» lug‘atda topilmadi', similar: 'Balki shularni qidirgandirsiz:',
  online: 'Internetdan tarjima qilish', onlineFrom: 'Qaysi tilda yozdingiz?', onlineNote: 'Matn MyMemory xizmatiga yuboriladi. Tarjimani dastur qiladi, xato bo‘lishi mumkin.',
  onlineEmpty: 'Internetda ham tarjima topilmadi. Tarjimasini bilsangiz, o‘zingiz qo‘shing.',
  save: 'Saqlash', saved: 'Saqlangan', remove: 'O‘chirish', listen: 'Tinglash', showMore: 'Yana ko‘rsatish',
  addWord: 'So‘z qo‘shish', word: 'So‘z', translation: 'Tarjimasi', wordLang: 'So‘z tili', trLang: 'Tarjima tili', add: 'Qo‘shish', cancel: 'Bekor qilish',
  myEmpty: 'Hali so‘z saqlamagansiz', myEmptyText: 'Lug‘atda so‘z yonidagi belgini bosing yoki o‘zingiz qo‘shing.', filter: 'Saqlanganlardan qidirish', noMatch: 'Mos so‘z yo‘q.',
  allLangs: 'Hammasi', own: 'o‘zim qo‘shgan',
  reviewTitle: 'Takrorlash', reviewCount: '{n} ta so‘z kutmoqda', reviewNone: 'Bugun takrorlaydigan so‘z yo‘q. Yangi so‘zlarni oling.', newTitle: 'Yangi so‘zlar', newText: 'Eng ko‘p ishlatiladigan so‘zlardan 10 ta',
  start: 'Boshlash', flip: 'Tarjimani ko‘rsatish', know: 'Bilaman', dontKnow: 'Bilmayman', learnIt: 'Yodlayman', quit: 'Tugatish',
  done: 'Barakalla!', doneReview: '{n} ta so‘zdan {k} tasini bildingiz.', doneNew: '{n} ta yangi so‘z yodlash ro‘yxatiga qo‘shildi.', back: 'Orqaga', again: 'Yana 10 ta', newAll: 'Bu ro‘yxatdagi hamma so‘zni ko‘rib chiqdingiz.',
  statWords: 'saqlangan', statKnown: 'yodlangan', statDue: 'takrorlash',
  sources: 'Lug‘at manbalari', sourcesText: 'Bazada {en} ta inglizcha, {ru} ta ruscha va {uz} ta o‘zbekcha so‘z bor. Juftliklar avtomatik birlashtirilgan, shuning uchun ayrim tarjimalar noaniq bo‘lishi mumkin.',
  pos: { n: 'ot', v: 'fe’l', a: 'sifat', o: '' },
  loading: 'Yuklanmoqda…', retry: 'Qayta urinish', pageError: 'Serverga ulanib bo‘lmadi.',
  errors: {
    BAD_INPUT: 'Maydonlarni to‘g‘ri to‘ldiring.', USERNAME_TAKEN: 'Bu nom band. Boshqasini tanlang.', WRONG_LOGIN: 'Nom yoki parol noto‘g‘ri.', TOO_MANY: 'Urinishlar ko‘payib ketdi. Birozdan keyin qayta urinib ko‘ring.',
    WORD_EXISTS: 'Bu so‘z ro‘yxatingizda bor.', TOO_MANY_WORDS: 'Ro‘yxat to‘ldi (5000 ta so‘z).', TRANSLATE_FAILED: 'Onlayn tarjima hozir ishlamayapti. Keyinroq urinib ko‘ring.', TRANSLATE_LIMIT: 'Bugungi bepul onlayn tarjima limiti tugadi. Ertaga urinib ko‘ring yoki so‘zni o‘zingiz qo‘shing.', LOGIN_REQUIRED: 'Qaytadan kiring.', NETWORK: 'Internet aloqasini tekshiring.', OTHER: 'Xatolik yuz berdi. Qayta urinib ko‘ring.',
  },
};

const ru = {
  tagline: 'Английские, русские и узбекские слова в одном месте. Ищите, сохраняйте, запоминайте.',
  login: 'Войти', register: 'Регистрация', logout: 'Выйти',
  username: 'Имя пользователя', usernameHint: '3–24 символа: латинские буквы, цифры, точка или _',
  password: 'Пароль', passwordHint: 'Не меньше 6 символов. Запомните пароль: восстановить его пока нельзя.',
  showPassword: 'Показать пароль', hidePassword: 'Скрыть пароль',
  noAccount: 'Нет аккаунта?', haveAccount: 'Уже есть аккаунт?',
  learnQuestion: 'Какой язык вы учите?', learnLogin: 'Язык (если хотите сменить)', learnLater: 'Язык можно сменить в любой момент.',
  chooseLearn: 'Выберите язык, который учите.', uiLanguage: 'Язык приложения',
  learning: { en: 'Английский', ru: 'Русский', uz: 'Узбекский' },
  tabSearch: 'Словарь', tabLearn: 'Учить', tabWords: 'Мои слова', tabProfile: 'Профиль',
  searchLabel: 'Поиск слова', searchPlaceholder: 'Введите слово на любом языке', clear: 'Очистить',
  popular: 'Частые слова', refresh: 'Другие',
  nothing: '«{q}» нет в словаре', similar: 'Возможно, вы искали:',
  online: 'Перевести через интернет', onlineFrom: 'На каком языке вы написали?', onlineNote: 'Текст отправляется в сервис MyMemory. Перевод машинный, возможны ошибки.',
  onlineEmpty: 'В интернете перевод тоже не нашёлся. Если знаете его, добавьте сами.',
  save: 'Сохранить', saved: 'Сохранено', remove: 'Удалить', listen: 'Прослушать', showMore: 'Показать ещё',
  addWord: 'Добавить слово', word: 'Слово', translation: 'Перевод', wordLang: 'Язык слова', trLang: 'Язык перевода', add: 'Добавить', cancel: 'Отмена',
  myEmpty: 'Вы ещё не сохранили ни одного слова', myEmptyText: 'Нажмите значок рядом со словом в словаре или добавьте своё.', filter: 'Искать в сохранённых', noMatch: 'Ничего не найдено.',
  allLangs: 'Все', own: 'своё слово',
  reviewTitle: 'Повторение', reviewCount: 'Ждут повторения: {n}', reviewNone: 'На сегодня повторять нечего. Возьмите новые слова.', newTitle: 'Новые слова', newText: '10 слов из самых частых',
  start: 'Начать', flip: 'Показать перевод', know: 'Знаю', dontKnow: 'Не знаю', learnIt: 'Буду учить', quit: 'Закончить',
  done: 'Отлично!', doneReview: 'Вы вспомнили {k} из {n}.', doneNew: 'Добавлено слов для изучения: {n}.', back: 'Назад', again: 'Ещё 10', newAll: 'Вы просмотрели все слова из этого списка.',
  statWords: 'сохранено', statKnown: 'выучено', statDue: 'повторить',
  sources: 'Источники словаря', sourcesText: 'В базе {en} английских, {ru} русских и {uz} узбекских слов. Пары объединены автоматически, поэтому часть переводов может быть неточной.',
  pos: { n: 'сущ.', v: 'глаг.', a: 'прил.', o: '' },
  loading: 'Загрузка…', retry: 'Повторить', pageError: 'Не удалось связаться с сервером.',
  errors: {
    BAD_INPUT: 'Проверьте поля.', USERNAME_TAKEN: 'Это имя занято. Выберите другое.', WRONG_LOGIN: 'Неверное имя или пароль.', TOO_MANY: 'Слишком много попыток. Попробуйте чуть позже.',
    WORD_EXISTS: 'Это слово уже в вашем списке.', TOO_MANY_WORDS: 'Список заполнен (5000 слов).', TRANSLATE_FAILED: 'Онлайн-перевод сейчас не работает. Попробуйте позже.', TRANSLATE_LIMIT: 'Бесплатный лимит онлайн-перевода на сегодня исчерпан. Попробуйте завтра или добавьте слово сами.', LOGIN_REQUIRED: 'Войдите снова.', NETWORK: 'Проверьте интернет.', OTHER: 'Произошла ошибка. Попробуйте ещё раз.',
  },
};

const en = {
  tagline: 'English, Russian and Uzbek words in one place. Search, save, remember.',
  login: 'Log in', register: 'Sign up', logout: 'Log out',
  username: 'Username', usernameHint: '3–24 characters: Latin letters, digits, a dot or _',
  password: 'Password', passwordHint: 'At least 6 characters. Remember it: it cannot be recovered yet.',
  showPassword: 'Show password', hidePassword: 'Hide password',
  noAccount: 'No account yet?', haveAccount: 'Already have an account?',
  learnQuestion: 'Which language are you learning?', learnLogin: 'Language (if you want to switch)', learnLater: 'You can switch the language at any time.',
  chooseLearn: 'Choose the language you are learning.', uiLanguage: 'App language',
  learning: { en: 'English', ru: 'Russian', uz: 'Uzbek' },
  tabSearch: 'Dictionary', tabLearn: 'Learn', tabWords: 'My words', tabProfile: 'Profile',
  searchLabel: 'Search for a word', searchPlaceholder: 'Type a word in any language', clear: 'Clear',
  popular: 'Common words', refresh: 'Show others',
  nothing: '“{q}” is not in the dictionary', similar: 'Did you mean:',
  online: 'Translate online', onlineFrom: 'Which language did you type?', onlineNote: 'The text is sent to MyMemory. It is a machine translation and may be wrong.',
  onlineEmpty: 'No online translation either. If you know it, add it yourself.',
  save: 'Save', saved: 'Saved', remove: 'Delete', listen: 'Listen', showMore: 'Show more',
  addWord: 'Add a word', word: 'Word', translation: 'Translation', wordLang: 'Word language', trLang: 'Translation language', add: 'Add', cancel: 'Cancel',
  myEmpty: 'You have not saved any words yet', myEmptyText: 'Press the mark next to a word in the dictionary, or add your own.', filter: 'Search saved words', noMatch: 'No matching words.',
  allLangs: 'All', own: 'added by me',
  reviewTitle: 'Review', reviewCount: 'Words waiting: {n}', reviewNone: 'Nothing to review today. Pick some new words.', newTitle: 'New words', newText: '10 of the most common words',
  start: 'Start', flip: 'Show translation', know: 'I know it', dontKnow: 'I don’t know', learnIt: 'I’ll learn it', quit: 'Finish',
  done: 'Well done!', doneReview: 'You remembered {k} of {n}.', doneNew: 'New words to learn: {n}.', back: 'Back', again: '10 more', newAll: 'You have gone through every word in this list.',
  statWords: 'saved', statKnown: 'learned', statDue: 'to review',
  sources: 'Dictionary sources', sourcesText: 'The dictionary has {en} English, {ru} Russian and {uz} Uzbek words. Pairs were joined automatically, so some translations may be inexact.',
  pos: { n: 'noun', v: 'verb', a: 'adj.', o: '' },
  loading: 'Loading…', retry: 'Try again', pageError: 'Could not reach the server.',
  errors: {
    BAD_INPUT: 'Please check the fields.', USERNAME_TAKEN: 'This username is taken. Choose another.', WRONG_LOGIN: 'Wrong username or password.', TOO_MANY: 'Too many attempts. Try again a little later.',
    WORD_EXISTS: 'This word is already in your list.', TOO_MANY_WORDS: 'Your list is full (5000 words).', TRANSLATE_FAILED: 'Online translation is not working right now. Try later.', TRANSLATE_LIMIT: 'Today’s free online translation limit is used up. Try tomorrow or add the word yourself.', LOGIN_REQUIRED: 'Please log in again.', NETWORK: 'Check your internet connection.', OTHER: 'Something went wrong. Please try again.',
  },
};

export const TEXTS = { uz, ru, en };

export function makeT(ui) {
  return (key, vars) => {
    const value = key.split('.').reduce((o, k) => o?.[k], TEXTS[ui]) ?? key;
    return vars ? value.replace(/\{(\w+)\}/g, (_, k) => vars[k]) : value;
  };
}
