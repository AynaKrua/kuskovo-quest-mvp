/**
 * MAIN: Точка входа в приложение
 * Подключается на: ВСЕХ страницах
 * Что будет: импорты модулей, определение текущей страницы,
 * запуск нужных функций (инициализация карты, меню и т.д.)
 */

import { initSidebar } from './components.js';

document.addEventListener('DOMContentLoaded', () => {
    initSidebar();
});
