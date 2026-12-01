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
import { getProgress, saveProgress } from './storage.js';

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

    const currentProgress = getProgress(); // Берем свежие данные из хранилища!
    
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
        const isPassed = currentProgress.includes(loc.id);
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

/**
 * Проверяет, пройдены ли все точки, и переключает нижнюю панель
 */
function checkVictoryCondition() {
    const progress = getProgress();
    const totalLocations = questData.locations.length;
    
    const defaultPanel = document.getElementById('progressDefault');
    const prizePanel = document.getElementById('progressPrize');

    // Если количество пройденных точек равно общему количеству
    if (progress.length === totalLocations) {
        if (defaultPanel) defaultPanel.style.display = 'none';
        if (prizePanel) prizePanel.style.display = 'flex'; 
    } else {
        // Если прогресс сбросили или не все точки пройдены, возвращаем как было
        if (defaultPanel) defaultPanel.style.display = 'flex';
        if (prizePanel) prizePanel.style.display = 'none';
    }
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

// Делаем функцию фокуса доступной глобально, чтобы onclick из HTML мог её вызвать
window.focusMapOnLocation = function(lat, lng) {
    if (window.kuskovoMap) {
        window.kuskovoMap.flyTo([parseFloat(lat), parseFloat(lng)], 17, { duration: 1 });
        toggleRouteOverlay(false); // Закрываем оверлей после клика
    }
};

/**
 * Добавляет на карту маркер сувенирной лавки (появляется только после победы)
 */
function addShopMarker(mapInstance) {
    const shopLat = 55.7345;
    const shopLng = 37.8115;
    
    // Используем нашу обертку и оригинальные классы кружка (--pending)
    const shopIconHtml = `
        <div class="map-marker-wrapper">
            <div class="map-marker map-marker--pending">
                <div class="map-marker__outer">
                    <div class="map-marker__inner">
                        <img src="assets/gift.svg"
                        alt="Сувенирная лавка"
                        class="map-marker__shop-icon"
                        draggable="false">
                    </div>
                </div>
            </div>
            <div class="marker-label">Сувенирная лавка</div>
        </div>
    `;

    const shopIcon = L.divIcon({
        className: '', 
        html: shopIconHtml,
        // Задаем размер контейнера под размер нашей обертки
        iconSize: [120, 60], 
        // Центрируем иконку (Leaflet будет думать, что центр иконки = 60px вправо и 20px вниз)
        iconAnchor: [60, 20] 
    });

    // Добавляем маркер на карту.
    L.marker([shopLat, shopLng], { icon: shopIcon }).addTo(mapInstance);
}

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

        // ВАЖНО: координаты в data.js лежат объектом {lat, lng}, а не массивом
        // Добавляем маркер на карту
        const marker = L.marker([loc.coordinates.lat, loc.coordinates.lng], { 
            icon: customIcon 
        }).addTo(mapInstance);

        // Вешаем обработчик клика
        marker.on('click', () => {
            console.log(`Клик по точке: ${loc.name} (ID: ${loc.id})`);
            
            // Если точка уже пройдена, вопрос не открываем
            if (completedIds.includes(loc.id)) {
                console.log(`Точка ${loc.name} уже пройдена.`);
                //return; 
                //без return позволяет повторно открыть оверлей, проверку отавила на будущее, если будем подкручивать аналитику
            }

            const quizData = {
                title: `Вопрос ${index + 1}`,
                image: loc.image || 'assets/placeholder.jpg', // Берем картинку из data.js
                question: loc.question,
                options: loc.answers,
                correctIndex: loc.answers.indexOf(loc.correctAnswer),
                locationId: loc.id,
                fact: loc.fact,
                isAlreadyCompleted: completedIds.includes(loc.id), // ФЛАГ
                markerInstance: marker,
                markerIndex: index,

                onComplete: () => {
                    // 🛠 ИСПРАВЛЕНИЕ: ОБЪЯВЛЯЕМ ПЕРЕМЕННЫЕ ПЕРЕД ИСПОЛЬЗОВАНИЕМ!
                    const countBefore = getProgress().length; // Сколько было ДО этого клика

                    // 1. Сохраняем ID точки в localStorage через наш готовый storage.js
                    saveProgress(loc.id);
                    
                    const countAfter = getProgress().length; // Сколько стало ПОСЛЕ
                    const totalLocations = questData.locations.length; // Всего точек в квесте
                    
                    // 2. Обновляем локальную переменную, чтобы карта сразу "увидела" изменение
                    completedIds = getProgress();
                    
                    // 3. Меняем иконку маркера на галочку
                    marker.setIcon(createMarkerIcon(true, index)); 

                    // 4. Обновляем бусины на нижней панели!
                    updateProgressDots();

                    // 5. Обновляем список в оверлее маршрута
                    updateRouteOverlay(); 

                    // 6. Обновляем нижнюю панель (показываем кнопку QR, если все пройдено)
                    checkVictoryCondition();

                    // Если квест пройден — отправляем событие, чтобы оживить сайдбар
                    if (countAfter === totalLocations) {
                        window.dispatchEvent(new Event('questCompleted'));
                    }

                    // 7. 🏆 ГЛАВНАЯ МАГИЯ: Показываем оверлей ТОЛЬКО если именно этот клик сделал счет 5 из 5
                    if (countAfter === totalLocations && countBefore < totalLocations) {
                        addShopMarker(mapInstance); // <--- ДОБАВИТЬ ЛАВКУ НА КАРТУ

                        setTimeout(() => {
                            const victoryModal = document.getElementById('victory-modal');
                            if (victoryModal) {
                                victoryModal.classList.add('is-open');
                                document.body.style.overflow = 'hidden';
                            }
                        }, 2000);
                    }
                }
            };

            openQuiz(quizData);  // Вызываем функцию из скрипта
        });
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
    
    // Уровни зума, которые мы хотим закэшировать (15 - детали, 16 - крупные детали)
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
    // zoomControl: false — отключаем стандартные кнопки +/-, чтобы добавить их в удобное место
    const map = L.map('map', {
        zoomControl: false,
        attributionControl: false // Скрываем надпись об авторстве внизу карты
    }).setView([55.734088, 37.811395], 16); // Центр усадьбы Кусково и начальный уровень зума

    // Добавляем подложку (тайлы) от OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 17,   
        minZoom: 15 // Не даем пользователю отдалить карту слишком сильно
    }).addTo(map);

    // Оживляем кастомные кнопки зума из HTML, который прислали дизайнеры
    const zoomInBtn = document.getElementById('zoomIn');
    const zoomOutBtn = document.getElementById('zoomOut');
    if (zoomInBtn) zoomInBtn.addEventListener('click', () => map.zoomIn());
    if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => map.zoomOut());

    // 2. Ограничение границ парка
    // Задаем прямоугольник, в который вписан парк Кусково
    // [Юго-Западный угол] и [Северо-Восточный угол]
    const kuskovoBounds = L.latLngBounds(
        [55.724439, 37.827809], 
        [55.746077, 37.769581]
    );

    // Применяем жесткие границы к карте
    map.setMaxBounds(kuskovoBounds);

    // Делаем границы "вязкими": если пользователь тянет карту за край, 
    // она будет плавно отскакивать обратно
    map.on('drag', function() {
        map.panInsideBounds(kuskovoBounds, { animate: true });
    });

    // 3. Отрисовка маркеров (передаем данные и экземпляр карты)
    renderMarkers(questData.locations, map);
    
    // ==========================================
    // 🆕 4. ОЖИВЛЯЕМ КНОПКУ "ПОКАЗАТЬ" ПРОГРЕССА
    // ==========================================
    const showProgressBtn = document.getElementById('showProgressBtn');
    if (showProgressBtn) {
        showProgressBtn.addEventListener('click', () => {
            updateRouteOverlay();      // Сначала обновляем список
            toggleRouteOverlay(true);  // Потом открываем оверлей
        });
    }

    // Оживляем кнопку получения приза на нижней панели
    const showVictoryBtn = document.getElementById('showVictoryBtn');
    if (showVictoryBtn) {
        showVictoryBtn.addEventListener('click', () => {
            // Перенаправляем на страницу с QR-кодом
            window.location.href = 'qr.html';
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
     
    // Сохраняем карту в глобальную переменную, чтобы функция window.focusMapOnLocation могла к ней обратиться
    window.kuskovoMap = map;

    // Обновляем бусины при первой загрузке страницы
    updateProgressDots();

    // Проверяем победу при загрузке (чтобы показать кнопку QR, если квест уже пройден ранее)
    checkVictoryCondition();
    
    // Если все точки уже пройдены (прогресс сохранен), сразу добавляем лавку
    if (getProgress().length === questData.locations.length) {
        addShopMarker(map);
    }
    
    return map;
}
