/**
 * COMPONENTS: Общие UI-компоненты интерфейса
 * Подключается на: ВСЕХ страницах (через main.js)
 * Что будет: отрисовка и логика бургер-меню (sidebar),
 * всплывающие уведомления (тосты)
 */

/**
 * COMPONENTS: Общие UI-компоненты
 */

export function initSidebar() {
    // Ищем элементы по ИХ классам и ID
    const menuBtn = document.querySelector('.menu-btn');
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebarBackdrop');

    // Если элементов нет — выходим тихо
    if (!menuBtn || !sidebar || !backdrop) return;

    // Открыть меню
    menuBtn.addEventListener('click', () => {
        sidebar.classList.add('sidebar--open');
        backdrop.classList.add('sidebar-backdrop--visible');
        document.body.style.overflow = 'hidden'; // Блокируем прокрутку фона
    });

    // Закрыть меню (по крестику, если он есть, или по бэкдропу)
    const closeBtn = sidebar.querySelector('.sidebar__close');
    if (closeBtn) {
        closeBtn.addEventListener('click', closeSidebar);
    }

    // Закрытие по клику на затемнение
    backdrop.addEventListener('click', closeSidebar);

    function closeSidebar() {
        sidebar.classList.remove('sidebar--open');
        backdrop.classList.remove('sidebar-backdrop--visible');
        document.body.style.overflow = '';
    }
}
