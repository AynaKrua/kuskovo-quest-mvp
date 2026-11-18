/**
 * MAIN: Точка входа в приложение
 * Подключается на: ВСЕХ страницах
 * Что будет: импорты модулей, определение текущей страницы,
 * запуск нужных функций (инициализация карты, меню и т.д.)
 */

import { initSidebar } from './components.js';
import { initMap } from './map.js';
import { getProgress } from './storage.js'; // 🆕 Добавили импорт!

/**
 * Проверяет прогресс квеста и активирует/деактивирует кнопку "Промокоды" в сайдбаре
 */
function updateSidebarPromoButton() {
    const promoLink = document.getElementById('sidebarPromoLink');
    if (!promoLink) return; // Если на странице нет сайдбара, выходим

    const progress = getProgress();
    const totalLocations = 5; // Общее количество точек квеста

    if (progress.length >= totalLocations) {
        // Квест пройден — делаем кнопку активной
        promoLink.href = 'qr.html'; // Ведёт на страницу с промокодом/QR
        promoLink.classList.remove('sidebar__link--disabled');
        promoLink.title = ''; // Убираем подсказку
    } else {
        // Квест не пройден — делаем кнопку неактивной
        promoLink.href = '#'; // Никуда не ведёт
        promoLink.classList.add('sidebar__link--disabled');
        promoLink.title = 'Пройдите квест, чтобы получить промокод'; // Подсказка при наведении
    }
}


document.addEventListener('DOMContentLoaded', () => {
    // 1. Запускаем сайдбар на всех страницах
    initSidebar();

    // 2. Обновляем состояние кнопки "Промокоды" при загрузке страницы
    updateSidebarPromoButton();

    // 3. 🆕 Слушаем кастомное событие "квест пройден"
    // Это нужно, чтобы кнопка оживала БЕЗ перезагрузки страницы,
    // как только пользователь проходит последнюю точку на карте
    window.addEventListener('questCompleted', updateSidebarPromoButton);

    // 4. Проверяем, на какой мы странице
    const currentPath = window.location.pathname;

    if (currentPath.includes('map.html')) {
        console.log('Запускаем логику карты...');
        initMap(); // <-- Вызываем инициализацию только здесь!
    }
    
    // В будущем здесь будут проверки для других страниц:
    // if (currentPath.includes('qr.html')) { ... }
});
