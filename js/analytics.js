/**
 * ANALYTICS: Интеграция с Яндекс.Метрикой
 * Подключается на: ВСЕХ страницах (через main.js)
 * Что будет: обёртка над ym() для отправки событий: запуск квеста, ответ на вопрос, завершение квеста
 */

// ВАЖНО: Сюда нужно будет вписать реальный номер счетчика (ID), 
// который выдаст заказчик (музей) при регистрации в Яндекс.Метрике.
// Пока стоит заглушка 00000000.
const METRIKA_ID = '00000000';

/**
 * Базовая функция для отправки события.
 * Если скрипт Метрики заблокирован (например, AdBlock), сайт не сломается.
 * @param {string} goalName - Название цели (события)
 */
function sendGoal(goalName) {
  // Проверяем, загрузился ли скрипт Метрики на странице
  if (typeof window.ym === 'function') {
    window.ym(METRIKA_ID, 'reachGoal', goalName);
    console.log(`[Analytics] Отправлено событие: ${goalName}`);
  } else {
    console.warn(`[Analytics] Метрика не загружена. Событие "${goalName}" не отправлено.`);  // Если скрипт не загружен или заблокирован, выводим в консоль для отладки
  }
}

// 1. Пользователь запустил квест
export function trackQuestStart() {
  sendGoal('quest_start');
}

// 2. Пользователь ответил на вопрос локации
// @param {string} locationId - ID локации (например, 'loc_01')
// @param {boolean} isCorrect - Правильный ли ответ (true/false)

export function trackQuestionAnswer(locationId, isCorrect) {
  // В Метрику можно передавать параметры (дополнительные данные)
  if (typeof window.ym === 'function') {
    window.ym(METRIKA_ID, 'reachGoal', 'question_answered', {
      location: locationId,
      correct: isCorrect
    });
  }
  // Для простоты в консоли
  console.log(`[Analytics] Ответ на ${locationId}. Правильно? ${isCorrect ? 'Да' : 'Нет'}`);
}

// 3. Пользователь прошел квест до конца
export function trackQuestComplete() {
  sendGoal('quest_complete');
}