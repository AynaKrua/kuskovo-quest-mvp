/**
 * STORAGE: Работа с локальным хранилищем браузера
 * Подключается на: map.html, qr.html (через main.js)
 */

// Получение списка пройденных точек/Получение прогресса - getProgress()
// Добавление пройденной сейчас точки в массив всех пройденных точек/Сохранение прогресса - saveProgress(locationId)
// Сброс прогресса (обнуление массива пройденных точек) для тестирования - resetProgress()

// Ключ, под которым мы будем хранить данные в LocalStorage.
// Лучше использовать уникальное имя, чтобы не конфликтовать с другими проектами.
const STORAGE_KEY = 'kuskovo_quest_progress';

// 1. Получение списка пройденных точек
// @returns {Array<string>} - Массив ID пройденных точек (например, ['loc_01', 'loc_02'])

export function getProgress() {
  const data = sessionStorage.getItem(STORAGE_KEY);
  
  // Если данных нет (первый запуск), возвращаем пустой массив
  if (!data) {
    return [];
  }
  
  // Если данные есть, парсим строку обратно в массив
  try {
    return JSON.parse(data);
  } catch (error) {
    console.error('Ошибка чтения прогресса из sessionStorage:', error);
    return []; // Если данные битые, возвращаем пустой массив
  }
}

// 2. Добавление пройденной точки
// @param {string} locationId - ID локации, которую прошел пользователь (например, 'loc_01')

export function saveProgress(locationId) {
  let progress = getProgress();  // Получаем текущий список пройденных точек
  
  // Проверяем, нет ли уже этой точки в списке (защита от дублей)
  if (!progress.includes(locationId)) {
    progress.push(locationId);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(progress));  // Превращаем массив обратно в строку и сохраняем
  }
}

// 3. Сброс прогресса (кнопка для теста "Начать заново")

export function resetProgress() {
  // Просто удаляем ключ из хранилища
  sessionStorage.removeItem(STORAGE_KEY);
  console.log('Прогресс успешно сброшен.');
}

/**
 * Вспомогательная функция для тестирования (опционально).
 * Проверяет, пройдена ли конкретная точка.
 */
export function isLocationCompleted(locationId) {
  const progress = getProgress();
  return progress.includes(locationId);
}
