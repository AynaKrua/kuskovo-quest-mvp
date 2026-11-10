/**
 * MAP: Логика интерактивной карты (Leaflet)
 * Подключается на: map.html (через main.js)
 * Что будет: инициализация Leaflet, подложка CartoDB/OSM,
 * границы карты (maxBounds), отрисовка маркеров из data.js,
 * обработка клика по маркеру и предварительное кэширование тайлов.
 */

// Импортируем данные из data.js
import { questData } from '../data/data.js';

// ==========================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ==========================================

/**
 * Функция отрисовки маркеров на карте
 * @param {Array} locations - массив объектов с данными о точках
 * @param {Object} mapInstance - экземпляр карты Leaflet
 */
function renderMarkers(locations, mapInstance) {
    locations.forEach((loc, index) => {

        //const isDone = (index === 0); // TODO: убрать после теста маркера
        //const isDone = checkIfLocationIsDone(loc.id); // из storage.js
        // Создаем HTML для маркера (кружок с номером)
        // Выбираем разметку в зависимости от статуса точки
        const markerContent = loc.isDone 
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
        const customIcon = L.divIcon({
            className: '', // Убираем стандартные классы Leaflet, чтобы не мешали нашим стилям
            html: markerContent,
            iconSize: [40, 40], // Размер маркера
            iconAnchor: [20, 20] // Точка привязки (центр маркера к координатам)
        });

        // ВАЖНО: координаты в data.js лежат объектом {lat, lng}, а не массивом
        // Добавляем маркер на карту
        const marker = L.marker([loc.coordinates.lat, loc.coordinates.lng], { 
            icon: customIcon 
        }).addTo(mapInstance);

        // Вешаем обработчик клика
        marker.on('click', () => {
            console.log(`Клик по точке: ${loc.name} (ID: ${loc.id})`);

            // Ниже - вызов функции открытия оверлея с вопросом

            // 1. Находим элементы окна
            const modal = document.getElementById('questionModal');
            const title = document.getElementById('questionLocationName');
            const text = document.getElementById('questionText');
            const answersBox = document.getElementById('questionAnswers');
            const closeBtn = document.getElementById('closeQuestionBtn');
            const backdrop = document.getElementById('closeQuestionBackdrop');

            // 2. Заполняем данными из loc
            title.textContent = `Вопрос ${index + 1} — ${loc.name}`;
            text.textContent = loc.question
    
            // Очищаем старые ответы (если они были)
            answersBox.innerHTML = '';

            // 3. Генерируем новые кнопки ответов
            if (loc.answers) {
                loc.answers.forEach(answer => {
                    const btn = document.createElement('button');
                    // Классы можно взять из ваших общих кнопок или добавить свои
                    btn.className = 'btn btn--secondary'; 
                    btn.style.width = '100%';
                    btn.style.marginBottom = '10px';
                    btn.style.textAlign = 'left';
                    btn.textContent = answer;
                    answersBox.appendChild(btn);
                });
            }

            // 4. Показываем окно
            modal.classList.add('is-open');

            // 5. Логика закрытия
            const closeModal = () => {
                modal.classList.remove('is-open');
            };
    
            closeBtn.onclick = closeModal;
            backdrop.onclick = closeModal; // Закрытие по клику на темный фон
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
    // zoomControl: false — отключаем стандартные кнопки +/-, чтобы добавить их в удобное место (или использовать свои из HTML)
    const map = L.map('map', {
        zoomControl: false,
        attributionControl: false // Скрываем надпись об авторстве внизу карты
    }).setView([55.734088, 37.811395], 16); // Центр усадьбы Кусково и начальный уровень зума

    
    
    // Добавляем подложку (тайлы) от OpenStreetmap (светлая тема, не перегружает интерфейс)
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

    // 4. Оживляем кнопку "Показать" прогресса
    // Пока просто лог, так как оверлея еще нет в HTML
    const showProgressBtn = document.getElementById('showProgressBtn');
    if (showProgressBtn) {
        showProgressBtn.addEventListener('click', () => {
            console.log('📌 Кнопка "Показать прогресс" нажата. (Ждем разметку оверлея от дизайнеров)');
            // Позже здесь будет: document.getElementById('modal-progress').classList.remove('hidden');
        });
    }

    // 5. Запуск кэширования при загрузке карты
    // (В будущем можно вызывать только при первом посещении сайта)
    precacheMapTiles(kuskovoBounds);
    
    // Возвращаем экземпляр карты, если вдруг main.js захочет с ним что-то сделать
    return map; 
}
