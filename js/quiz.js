/**
 * QUIZ: Логика модального окна с вопросами
 * Подключается на: map.html (через main.js)
 * Что будет: открытие/закрытие оверлея, подстановка вопроса
 * и вариантов ответов из data.js, проверка ответа,
 * показ подсказки/факта, переход к следующей точке
 */

// Функции для работы выезжающего окна вопроса (как было)
export function openOverlay(id) {
  const el = document.getElementById(id);
  if(el) {
    el.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }
}

export function closeOverlay(id) {
  const el = document.getElementById(id);
  if(el) {
    el.classList.remove('is-open');
    document.body.style.overflow = '';
  }
}

// Оставляем старую переменную для совместимости
let currentQuizCorrectAnswer = null;
// Новая переменная для полных данных (нужна для оверлея результата)
let currentQuizData = null;

export function openQuiz(data) {
  currentQuizData = data;
  currentQuizCorrectAnswer = data.correctIndex; // как было

  // Сброс анимаций перед открытием
  const qStep = document.getElementById('quiz-step-question');
  const rStep = document.getElementById('quiz-step-result');
  const panel = document.getElementById('quiz-panel');

  if (qStep) {
    qStep.style.display = 'flex';
    qStep.style.opacity = '';
    qStep.style.transition = '';
  }
  if (rStep) {
    rStep.style.display = 'none';
    rStep.style.position = '';
    rStep.style.opacity = '';
    rStep.style.transition = '';
    rStep.style.top = '';
    rStep.style.left = '';
    rStep.style.width = '';
  }
  if (panel) {
    panel.style.height = '';
    panel.style.overflow = '';
    panel.style.transition = '';
    panel.classList.remove('result-sheet--success', 'result-sheet--error');
  }

  // Заполняем данные (как было)
  document.getElementById('quiz-header-title').textContent = data.title;
  document.getElementById('quiz-image').src = data.image;
  document.getElementById('quiz-question-text').textContent = data.question;

  const optionsContainer = document.getElementById('quiz-options-container');
  optionsContainer.innerHTML = '';

  data.options.forEach((optionText, index) => {
    const label = document.createElement('label');
    label.className = 'quiz-option';

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'quiz-answer';
    input.value = index;

    const spanText = document.createElement('span');
    spanText.className = 'quiz-option__text';
    spanText.textContent = optionText;

    const spanRadio = document.createElement('span');
    spanRadio.className = 'quiz-option__radio';

    label.appendChild(input);
    label.appendChild(spanText);
    label.appendChild(spanRadio);
    optionsContainer.appendChild(label);
  });

  openOverlay('quiz-overlay');
}

// Сохраняем имя и глобальную привязку (как было)
window.submitQuizAnswer = function() {
  const selectedInput = document.querySelector('input[name="quiz-answer"]:checked');
 
  if (!selectedInput) {
    alert('Пожалуйста, выберите один из вариантов ответа!');
    return;
  }

  const selectedIndex = parseInt(selectedInput.value, 10);
  const isCorrect = (selectedIndex === currentQuizCorrectAnswer);

  // Заполняем данные для результата
  document.getElementById('result-header-title').textContent = currentQuizData.title;
  document.getElementById('result-question-text').textContent = currentQuizData.question;
  document.getElementById('result-answer-text').textContent = currentQuizData.options[currentQuizCorrectAnswer];
  document.getElementById('result-fact-text').textContent = currentQuizData.fact || "Факт не добавлен.";

  // Красим панель
  const panel = document.getElementById('quiz-panel');
  if (panel) {
    panel.classList.remove('result-sheet--success', 'result-sheet--error');
    panel.classList.add(isCorrect ? 'result-sheet--success' : 'result-sheet--error');
  }

  // Если верно — дергаем функцию карты
  if (isCorrect && typeof window.markLocationAsPassed === 'function') {
    window.markLocationAsPassed(currentQuizData.id);
  }

  // Запускаем плавный переход к результату (вместо alert и закрытия)
  swapQuizStep();
};

// Сохраняем экспорт closeOverlay (как было)
window.closeOverlay = closeOverlay;

// Новая функция для кнопки «Закрыть» в шапке/футере
window.closeQuizOverlay = function() {
  closeOverlay('quiz-overlay');
};

// Новая функция анимации
function swapQuizStep() {
  const qStep = document.getElementById('quiz-step-question');
  const rStep = document.getElementById('quiz-step-result');
  const panel = document.getElementById('quiz-panel');

  if (!qStep || !rStep || !panel) return;

  // Фиксируем высоту
  panel.style.height = panel.offsetHeight + 'px';
  panel.style.overflow = 'hidden';
  panel.style.transition = 'height 0.35s ease';
  
  qStep.style.transition = 'opacity 0.35s ease';
  rStep.style.transition = 'opacity 0.35s ease';

  // Готовим результат
  rStep.style.display = 'flex';
  rStep.style.position = 'absolute';
  rStep.style.top = '0';
  rStep.style.left = '0';
  rStep.style.width = '100%';
  rStep.style.opacity = '0';
  
  void panel.offsetWidth;

  // Запускаем одновременно
  qStep.style.opacity = '0';
  rStep.style.opacity = '1';
  
  const endHeight = rStep.scrollHeight;
  panel.style.height = endHeight + 'px';

  // Чистим за собой
  setTimeout(() => {
    qStep.style.display = 'none';
    qStep.style.opacity = '';
    qStep.style.transition = '';
    
    rStep.style.position = '';
    rStep.style.top = '';
    rStep.style.left = '';
    rStep.style.width = '';
    rStep.style.opacity = '';
    rStep.style.transition = '';
    
    panel.style.height = '';
    panel.style.overflow = '';
    panel.style.transition = '';
  }, 350);
}
