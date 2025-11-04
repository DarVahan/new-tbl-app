// Language translations
const translations = {
  ru: {
    salons: 'Салоны',
    search: 'Поиск по названию или адресу',
    services: 'Услуги',
    masters: 'Мастера',
    minutes: 'мин',
    select: 'Выбрать',
    selected: 'Выбрано',
    serviceNotSelected: 'Услуга не выбрана',
    masterNotSelected: 'Мастер не выбран',
    book: 'Записаться',
    selectDateTime: 'Выберите дату и время',
    anyMaster: 'Любой',
    comment: 'Комментарий (необязательно)',
    confirm: 'Подтвердить запись',
    sending: 'Отправляем...',
    thankYou: 'Спасибо, вы записаны!',
    backToList: 'Вернуться в список',
    timeOccupied: 'Выбранное время уже занято. Пожалуйста, выберите другой слот.',
    serverError: 'Ошибка сервера:',
    sendError: 'Ошибка отправки:',
    price: '₽'
  },
  en: {
    salons: 'Salons',
    search: 'Search by name or address',
    services: 'Services',
    masters: 'Masters',
    minutes: 'min',
    select: 'Select',
    selected: 'Selected',
    serviceNotSelected: 'Service not selected',
    masterNotSelected: 'Master not selected',
    book: 'Book',
    selectDateTime: 'Select date and time',
    anyMaster: 'Any master',
    comment: 'Comment (optional)',
    confirm: 'Confirm booking',
    sending: 'Sending...',
    thankYou: 'Thank you for your booking!',
    backToList: 'Back to list',
    timeOccupied: 'Selected time is already taken. Please choose another slot.',
    serverError: 'Server error:',
    sendError: 'Send error:',
    price: '$'
  }
};

// Current language
let currentLang = 'ru';

// Translation function
function t(key) {
  return translations[currentLang][key] || key;
}

// Language switcher
function switchLanguage(lang) {
  if (translations[lang]) {
    currentLang = lang;
    return true;
  }
  return false;
}

// Export for use in other files
export { t, switchLanguage, currentLang };