/**
 * MAP: Логика интерактивной карты (Leaflet)
 * Подключается на: map.html (через main.js)
 * Что будет: инициализация Leaflet, подложка CartoDB/OSM,
 * границы карты (maxBounds), отрисовка маркеров из data.js,
 * обработка клика по маркеру и предварительное кэширование тайлов.
 */

// Импортируем данные из data.js
import { questData } from '../data/data.js';
import { openQuiz } from './quiz.js';
import { getProgress, saveProgress, isLocationCompleted } from './storage.js';

// ==========================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ==========================================

// Массив для хранения ID пройденных точек
// Читаем реальный прогресс из localStorage при каждой загрузке страницы
let completedIds = getProgress(); 

// Функция для создания иконки (вынесем её, чтобы можно было переиспользовать)
function createMarkerIcon(isDone, index) {
    const markerContent = isDone
        ? `
            <div class="map-marker map-marker--completed">
                <div class="map-marker__outer">
                    <div class="map-marker__inner">
                        <div class="map-marker__check"></div>
                    </div>
                </div>
            </div>
        `
        : `
            <div class="map-marker map-marker--pending">
                <div class="map-marker__outer">
                    <div class="map-marker__inner">
                        ${index + 1}
                    </div>
                </div>
            </div>
        `;

    // Создаем кастомную иконку Leaflet из нашего HTML
    return L.divIcon({
        className: '',  // Убираем стандартные классы Leaflet, чтобы не мешали нашим стилям
        html: markerContent,
        iconSize: [40, 40],   // Размер маркера
        iconAnchor: [20, 20]  // Точка привязки (центр маркера к координатам)
    });
}

/**
 * Управляет открытием и закрытием оверлея маршрута
 */
function toggleRouteOverlay(show) {
    const overlay = document.getElementById('route-overlay');
    if (!overlay) return;
    
    if (show) {
        overlay.classList.add('is-open');
        document.body.style.overflow = 'hidden'; // Блокируем прокрутку страницы
    } else {
        overlay.classList.remove('is-open');
        document.body.style.overflow = ''; // Возвращаем прокрутку
    }
}


/**
 * Генерирует список точек для оверлея на основе актуального прогресса
 */
function updateRouteOverlay() {
    const container = document.getElementById('timeline-container');
    if (!container) return;

    const completedIds = getProgress(); // Берем свежие данные из хранилища!
    
    let passedHtml = `
        <div class="timeline-node node-header is-passed">
            <div class="node-dot-wrapper"><div class="node-dot"></div></div>
            <div class="node-content"><h3>Пройдено</h3></div>
        </div>`;
        
    let remainingHtml = `
        <div class="timeline-node node-header is-remaining">
            <div class="node-dot-wrapper"><div class="node-dot"></div></div>
            <div class="node-content"><h3>Осталось пройти</h3></div>
        </div>`;

    questData.locations.forEach((loc, index) => {
        const isPassed = completedIds.includes(loc.id);
        const statusClass = isPassed ? 'is-passed' : 'is-remaining';
        
        // Бонус: при клике на точку в списке карта плавно приблизится к ней!
        const itemHtml = `
            <div class="timeline-node node-item ${statusClass}" data-id="${loc.id}">
                <div class="node-dot-wrapper"><div class="node-dot"></div></div>
                <div class="node-content">
                    <a href="#" onclick="window.focusMapOnLocation('${loc.coordinates.lat}', '${loc.coordinates.lng}'); return false;">
                        ${index + 1}. ${loc.name}
                    </a>
                </div>
            </div>`;
        
        if (isPassed) {
            passedHtml += itemHtml;
        } else {
            remainingHtml += itemHtml;
        }
    });

    // Собираем всё вместе: сначала пройденные, потом оставшиеся
    container.innerHTML = passedHtml + remainingHtml;
}

// Делаем функцию фокуса доступной глобально, чтобы onclick из HTML мог её вызвать
window.focusMapOnLocation = function(lat, lng) {
    if (window.kuskovoMap) {
        window.kuskovoMap.flyTo([parseFloat(lat), parseFloat(lng)], 17, { duration: 1 });
        toggleRouteOverlay(false); // Закрываем оверлей после клика
    }
};

/**
 * Функция отрисовки маркеров на карте
 * @param {Array} locations - массив объектов с данными о точках
 * @param {Object} mapInstance - экземпляр карты Leaflet
 */
function renderMarkers(locations, mapInstance) {
    locations.forEach((loc, index) => {
        // Проверяем, пройдена ли точка
        const isDone = completedIds.includes(loc.id);
        const customIcon = createMarkerIcon(isDone, index);

        //const isDone = (index === 0); // TODO: убрать после теста маркера
        //const isDone = checkIfLocationIsDone(loc.id); // из storage.js
        // Создаем HTML для маркера (кружок с номером)
        // Выбираем разметку в зависимости от статуса точки

        // ВАЖНО: координаты в data.js лежат объектом {lat, lng}, а не массивом
        // Добавляем маркер на карту
        const marker = L.marker([loc.coordinates.lat, loc.coordinates.lng], { 
            icon: customIcon 
        }).addTo(mapInstance);

        // Вешаем обработчик клика
        marker.on('click', () => {
            // Пусть будет тут
            console.log(`Клик по точке: ${loc.name} (ID: ${loc.id})`);
            
            // Если точка уже пройдена, вопрос не открываем
            if (completedIds.includes(loc.id)) {
                console.log(`Точка ${loc.name} уже пройдена.`);
                return;
            }

            const quizData = {
                title: `Вопрос ${index + 1}`,
                image: loc.image || 'assets/placeholder.jpg', // Берем картинку из data.js
                question: loc.question,
                options: loc.answers,
                correctIndex: loc.answers.indexOf(loc.correctAnswer),
                locationId: loc.id,
                markerInstance: marker,
                markerIndex: index,

                onComplete: () => {
                    // 1. Сохраняем ID точки в localStorage через наш готовый storage.js
                    saveProgress(loc.id);
                    
                    // 2. Обновляем локальную переменную, чтобы карта сразу "увидела" изменение
                    completedIds = getProgress();
                    
                    // 3. Меняем иконку маркера на галочку
                    marker.setIcon(createMarkerIcon(true, index)); 

                    // 4. Обновляем бусины на нижней панели!
                    updateProgressDots();
                    
                    // Если у тебя там есть вызов updateRouteOverlay(), оставь его!
                    // updateRouteOverlay(); 
                }
            };

            openQuiz(quizData);  // Вызываем функцию из скрипта
        });
    });
}


/**
 * Обновляет состояние бусин (точек) на нижней панели прогресса
 */
function updateProgressDots() {
    const completedCount = getProgress().length; // Сколько точек пройдено
    const dots = document.querySelectorAll('.map-progress__dot'); // Находим все 5 бусин
    
    dots.forEach((dot, index) => {
        // Если индекс бусины меньше количества пройденных точек, зажигаем её
        if (index < completedCount) {
            dot.classList.add('map-progress__dot--active');
        } else {
            dot.classList.remove('map-progress__dot--active');
        }
    });
}


/**
 * Функция предварительного кэширования тайлов карты.
 * Скачивает все кусочки карты для заданной области и уровней зума,
 * чтобы они работали без интернета.
 */
async function precacheMapTiles(bounds) {
    const cacheName = 'kuskovo-tiles-v1';
    const cache = await caches.open(cacheName);
    
    // Уровни зума, которые мы хотим закэшировать (16 - детали, 17 - крупные детали)
    const zoomLevels = [15, 16]; 
    // Обновленный URL для OpenStreetMap
    const tileUrlTemplate = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    const subdomains = ['a', 'b', 'c']; // У OSM тоже есть 3 поддомена для балансировки

    let tilesCached = 0;

    // Вспомогательные функции для перевода координат в номера тайлов (алгоритм XYZ)
    function lngToTileX(lng, z) { 
        return Math.floor((lng + 180) / 360 * Math.pow(2, z)); 
    }
    
    function latToTileY(lat, z) { 
        const latRad = lat * Math.PI / 180;
        return Math.floor((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * Math.pow(2, z)); 
    }

    for (const z of zoomLevels) {
        // Вычисляем границы тайлов для текущего зума
        const minX = lngToTileX(bounds.getWest(), z);
        const maxX = lngToTileX(bounds.getEast(), z);
        const minY = latToTileY(bounds.getNorth(), z); // North дает минимальный Y
        const maxY = latToTileY(bounds.getSouth(), z);  // South дает максимальный Y

        // Перебираем все тайлы в этом прямоугольнике
        for (let x = minX; x <= maxX; x++) {
            for (let y = minY; y <= maxY; y++) {
                for (const s of subdomains) {
                    // Формируем точный URL тайла
                    const url = tileUrlTemplate
                        .replace('{s}', s)
                        .replace('{z}', z)
                        .replace('{x}', x)
                        .replace('{y}', y);
                    
                    // Проверяем, есть ли тайл уже в кэше, чтобы не скачивать дважды
                    if (!await caches.match(url)) {
                        try {
                            const response = await fetch(url);
                            await cache.put(url, response);
                            tilesCached++;
                        } catch (err) {
                            // Игнорируем ошибки кэширования отдельных тайлов, чтобы не ломать весь процесс
                            console.warn(`Не удалось закэшировать тайл ${url}:`, err);
                        }
                    }
                }
            }
        }
    }
    console.log(`✅ Офлайн-режим готов! Закэшировано тайлов OSM: ${tilesCached}`);
}

// ==========================================
// 🚀 ГЛАВНАЯ ТОЧКА ВХОДА (ЭКСПОРТ)
// ==========================================

/**
 * Инициализирует карту. Должна вызываться из main.js 
 * после загрузки DOM и только на странице map.html
 */
export function initMap() {
    // 1. Инициализация карты и подложки
    const map = L.map('map', {
        zoomControl: false,
        attributionControl: false 
    }).setView([55.734088, 37.811395], 16); 

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 17,   
        minZoom: 15 
    }).addTo(map);

    // Оживляем кастомные кнопки зума
    const zoomInBtn = document.getElementById('zoomIn');
    const zoomOutBtn = document.getElementById('zoomOut');
    if (zoomInBtn) zoomInBtn.addEventListener('click', () => map.zoomIn());
    if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => map.zoomOut());

    // 2. Ограничение границ парка
    const kuskovoBounds = L.latLngBounds(
        [55.724439, 37.827809], 
        [55.746077, 37.769581]
    );

    map.setMaxBounds(kuskovoBounds);
    map.on('drag', function() {
        map.panInsideBounds(kuskovoBounds, { animate: true });
    });

    // 3. Отрисовка маркеров
    renderMarkers(questData.locations, map);
    

    // ==========================================
    // 🆕 4. ОЖИВЛЯЕМ КНОПКУ "ПОКАЗАТЬ" ПРОГРЕССА
    // ==========================================
    const showProgressBtn = document.getElementById('showProgressBtn');
    if (showProgressBtn) {
        showProgressBtn.addEventListener('click', () => {
            updateRouteOverlay();      // Сначала обновляем список (вдруг прогресс изменился)
            toggleRouteOverlay(true);  // Потом открываем оверлей
        });
    }

    // Позволяем закрывать оверлей кликом по затемненному фону (backdrop)
    const backdrop = document.querySelector('#route-overlay .bottom-sheet__backdrop');
    if (backdrop) {
        backdrop.addEventListener('click', () => toggleRouteOverlay(false));
    }
    
    // И по кнопке-крестику
    const closeBtn = document.querySelector('#route-overlay .overlay-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            toggleRouteOverlay(false);
        });
    }

    // 5. Запуск кэширования при загрузке карты
    precacheMapTiles(kuskovoBounds);
     
    // чтобы функция window.focusMapOnLocation могла к ней обратиться
    window.kuskovoMap = map;

    // Обновляем бусины при первой загрузке страницы
    updateProgressDots();
    
    // Сохраняем карту в глобальную переменную
    // чтобы функция window.focusMapOnLocation могла к ней обратиться
    window.kuskovoMap = map;
    
    
    return map; 
}
