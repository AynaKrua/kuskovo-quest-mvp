/**
 * MAIN: Точка входа в приложение
 * Подключается на: ВСЕХ страницах
 * Что будет: импорты модулей, определение текущей страницы,
 * запуск нужных функций (инициализация карты, меню и т.д.)
 */

import { initSidebar } from './components.js';
import { initMap } from './map.js';

document.addEventListener('DOMContentLoaded', () => {
    // 1. Запускаем сайдбар на всех страницах
    initSidebar();

    // 2. Проверяем, на какой мы странице
    const currentPath = window.location.pathname;

    if (currentPath.includes('map.html')) {
        console.log('Запускаем логику карты...');
        initMap(); // <-- Вызываем инициализацию только здесь!
    }
    
    // В будущем здесь будут проверки для других страниц:
    // if (currentPath.includes('qr.html')) { ... }
});
