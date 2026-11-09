// js/map.js
import { questData } from '../data/data.js';
import { getProgress, saveProgress, resetProgress } from './storage.js';

const completedIds = getProgress(); // Теперь прогресс берется из памяти браузера

function renderMarkers(locations, mapInstance) {
    // Элементы окна ВОПРОСА
    const questionModal = document.getElementById('questionModal');
    const closeQuestionBtn = document.getElementById('closeQuestionBtn');
    const questionLocationName = document.getElementById('questionLocationName');
    const questionImage = document.getElementById('questionImage');
    const questionText = document.getElementById('questionText');
    const questionAnswers = document.getElementById('questionAnswers');
    const submitAnswerBtn = document.getElementById('submitAnswerBtn');

    // Элементы окна РЕЗУЛЬТАТА
    const resultModal = document.getElementById('resultModal');
    const closeResultBtn = document.getElementById('closeResultBtn');
    const closeResultBtnBottom = document.getElementById('closeResultBtnBottom');
    const resultTitle = document.getElementById('resultTitle');
    const resultQuestionText = document.getElementById('resultQuestionText');
    const resultCorrectAnswer = document.getElementById('resultCorrectAnswer');
    const resultFact = document.getElementById('resultFact');
    const resultAnswerBlock = document.querySelector('.result-answer-block');

    // Элементы окна ЗАВЕРШЕНИЯ
    const finishModal = document.getElementById('finishModal');
    const claimPrizeBtn = document.getElementById('claimPrizeBtn');
    const resetQuestBtn = document.getElementById('sidebarResetBtn');

    // --- ЗАКРЫТИЕ ОКОН ---
    // Вопрос
    if (closeQuestionBtn) closeQuestionBtn.addEventListener('click', () => questionModal.classList.add('hidden'));
    if (questionModal) {
        questionModal.addEventListener('click', (e) => {
            if (e.target === questionModal) questionModal.classList.add('hidden');
        });
    }

    // Вспомогательная функция для проверки завершения квеста
    function checkQuestCompletion() {
        // Если количество пройденных точек равно общему количеству локаций
        if (completedIds.length === locations.length) {
            finishModal.classList.remove('hidden');
        }
    }

    // Результат
    if (closeResultBtn) {
        closeResultBtn.addEventListener('click', () => {
            resultModal.classList.add('hidden');
            checkQuestCompletion(); // Проверяем после закрытия
        });
    }
    if (closeResultBtnBottom) {
        closeResultBtnBottom.addEventListener('click', () => {
            resultModal.classList.add('hidden');
            checkQuestCompletion(); // Проверяем после закрытия
        });
    }
    if (resultModal) {
        resultModal.addEventListener('click', (e) => {
            if (e.target === resultModal) {
                resultModal.classList.add('hidden');
                checkQuestCompletion(); // Проверяем после закрытия
            }
        });
    }

    // Кнопка "Забрать награду" (перенаправляем на qr.html)
    if (claimPrizeBtn) {
        claimPrizeBtn.addEventListener('click', () => {
            window.location.href = 'qr.html';
        });
    }

        // Кнопка "Пройти квест заново" (СБРОС)
    if (resetQuestBtn) {
        resetQuestBtn.addEventListener('click', () => {
            // 1. Очищаем LocalStorage
            resetProgress();
            // 2. Перезагружаем страницу, чтобы карта отрисовалась с нуля (без галочек)
            window.location.reload();
        });
    }

    // --- ОТРИСОВКА МАРКЕРОВ ---
    locations.forEach((loc, index) => {
        // ... (Тут остается ваш код создания маркеров) ...
        const isCompleted = completedIds.includes(loc.id);
        const iconContent = isCompleted ? '✓' : (index + 1);
        const statusClass = isCompleted ? 'completed' : 'pending';

        const markerContent = `
            <div class="custom-marker-wrapper">
                <div class="marker-circle ${statusClass}">${iconContent}</div>
                <div class="marker-label">${loc.name}</div>
            </div>
        `;

        const customIcon = L.divIcon({
            className: '', 
            html: markerContent,
            iconSize: [80, 60], 
            iconAnchor: [40, 18] 
        });

        const marker = L.marker([loc.coordinates.lat, loc.coordinates.lng], { 
            icon: customIcon 
        }).addTo(mapInstance);

        // КЛИК ПО МАРКЕРУ
        marker.on('click', () => {
            if (isCompleted) return;

            const markerRef = marker; 

            questionLocationName.textContent = `Вопрос ${index + 1} — ${loc.name}`;
            questionImage.src = loc.image || 'assets/placeholder.jpg';
            questionText.textContent = loc.question;
            
            questionAnswers.innerHTML = ''; 
            loc.answers.forEach((answer) => {
                const label = document.createElement('label');
                label.className = 'answer-label';
                label.innerHTML = `
                    <input type="radio" name="answer" value="${answer}" class="answer-input">
                    <span class="answer-text">${answer}</span>
                    <span class="answer-custom-radio"></span>
                `;
                questionAnswers.appendChild(label);
            });

            questionModal.classList.remove('hidden');

            submitAnswerBtn.onclick = () => {
                const selectedRadio = document.querySelector('input[name="answer"]:checked');
                
                if (!selectedRadio) {
                    alert("Пожалуйста, выберите вариант ответа.");
                    return;
                }

                const selectedAnswer = selectedRadio.value;
                const isCorrect = (selectedAnswer === loc.correctAnswer);

                resultTitle.textContent = `Вопрос ${index + 1}`;
                resultQuestionText.textContent = loc.question;
                resultCorrectAnswer.textContent = loc.correctAnswer;
                resultFact.textContent = loc.fact;

                if (isCorrect) {
                    resultAnswerBlock.classList.add('correct');
                } else {
                    resultAnswerBlock.classList.remove('correct');
                }

                questionModal.classList.add('hidden');
                resultModal.classList.remove('hidden');

                // Сохраняем прогресс
                if (!completedIds.includes(loc.id)) {
                    completedIds.push(loc.id);

                    saveProgress(loc.id); // Сохраняем в LocalStorage!
                    
                    const newIcon = L.divIcon({
                        className: '', 
                        html: `
                            <div class="custom-marker-wrapper">
                                <div class="marker-circle completed">✓</div>
                                <div class="marker-label">${loc.name}</div>
                            </div>
                        `,
                        iconSize: [80, 60], 
                        iconAnchor: [40, 18] 
                    });
                    markerRef.setIcon(newIcon);
                }
            };
        });
    });
}

export function initMap() {
    const map = L.map('map', {
        zoomControl: false,
        attributionControl: false
    }).setView([55.734088, 37.811395], 16); 

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        minZoom: 14
    }).addTo(map);

    const zoomInBtn = document.getElementById('zoomIn');
    const zoomOutBtn = document.getElementById('zoomOut');
    if (zoomInBtn) zoomInBtn.addEventListener('click', () => map.zoomIn());
    if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => map.zoomOut());

    const kuskovoBounds = L.latLngBounds([55.746077, 37.769581], [55.724439, 37.827809]);
    map.setMaxBounds(kuskovoBounds);

    renderMarkers(questData.locations, map);

    // === ЛОГИКА МОДАЛЬНОГО ОКНА ===
    const showProgressBtn = document.getElementById('showProgressBtn');
    const routeModal = document.getElementById('routeModal');
    const closeRouteBtn = document.getElementById('closeRouteBtn');
    const routeList = document.getElementById('routeList');
    const progressDotsContainer = document.getElementById('progressDots');

    if (!routeList || !routeModal) {
        console.warn("Внимание: routeList или routeModal не найдены в HTML!");
    }

    if (progressDotsContainer) {
        progressDotsContainer.innerHTML = ''; 
        questData.locations.forEach(loc => {
            const dot = document.createElement('span');
            dot.className = `map-progress__dot ${completedIds.includes(loc.id) ? 'map-progress__dot--active' : ''}`;
            progressDotsContainer.appendChild(dot);
        });
    }

    // ВАЖНО: Проверяем, что кнопка и список существуют, прежде чем вешать клик
    if (showProgressBtn && routeModal && routeList) {
        showProgressBtn.addEventListener('click', () => {
            console.log("Кнопка Показать нажата!");
            routeList.innerHTML = '';

            const completed = questData.locations.filter(l => completedIds.includes(l.id));
            const pending = questData.locations.filter(l => !completedIds.includes(l.id));

            if (completed.length > 0) {
                routeList.innerHTML += `<div class="route-group-title">Пройдено</div>`;
                completed.forEach(loc => {
                    routeList.innerHTML += `
                        <div class="route-item">
                            <div class="route-dot completed"></div>
                            <div class="route-name">${loc.name}</div>
                        </div>
                    `;
                });
            }

            if (pending.length > 0) {
                routeList.innerHTML += `<div class="route-group-title" style="margin-top: 20px;">Осталось пройти</div>`;
                pending.forEach(loc => {
                    routeList.innerHTML += `
                        <div class="route-item">
                            <div class="route-dot"></div>
                            <div class="route-name">${loc.name}</div>
                        </div>
                    `;
                });
            }

            routeModal.classList.remove('hidden');
        });
    } else {
        console.error("ОШИБКА: Элементы модального окна не найдены в HTML при загрузке!");
    }

    if (closeRouteBtn && routeModal) {
        closeRouteBtn.addEventListener('click', () => {
            routeModal.classList.add('hidden');
        });
    }

    // ==========================================
    // ЛОГИКА ЗАВЕРШЕНИЯ КВЕСТА (ПРИЗ)
    // ==========================================
    
    // Проверяем, пройден ли квест
    const isQuestFinished = (completedIds.length === questData.locations.length);
    
    const prizePanel = document.getElementById('prizePanel');
    const progressPanel = document.getElementById('progressPanel');

    if (isQuestFinished) {
        // 1. Скрываем старую панель
        if (progressPanel) progressPanel.style.display = 'none';
        // 2. Показываем панель с QR-кодом
        if (prizePanel) prizePanel.style.display = 'block';

        // 3. Добавляем маркер "Сувенирная лавка" (координаты можно подогнать)
        const shopCoords = { lat: 55.7345, lng: 37.8115 }; // Примерные координаты (в центре)
        
        const shopIcon = L.divIcon({
            className: '', 
            html: `
                <div class="custom-marker-wrapper">
                    <div class="marker-circle" style="border-color: #423735; color: #423735;">1</div>
                    <div class="marker-label">Сувенирная лавка</div>
                </div>
            `,
            iconSize: [80, 60], 
            iconAnchor: [40, 18] 
        });

        // Ставим маркер, но НЕ ВЕШАЕМ на него клик (onclick)
        L.marker([shopCoords.lat, shopCoords.lng], { icon: shopIcon }).addTo(map);
    }

    return map;
}