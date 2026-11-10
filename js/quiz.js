/**
 * QUIZ: Логика модального окна с вопросами
 * Подключается на: map.html (через main.js)
 * Что будет: открытие/закрытие оверлея, подстановка вопроса
 * и вариантов ответов из data.js, проверка ответа,
 * показ подсказки/факта, переход к следующей точке
 */

  // Функции для работы выезжающего окна вопроса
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

    let currentQuizCorrectAnswer = null;

    export function openQuiz(data) {
      document.getElementById('quiz-header-title').textContent = data.title;
      document.getElementById('quiz-image').src = data.image;
      document.getElementById('quiz-question-text').textContent = data.question;
     
      currentQuizCorrectAnswer = data.correctIndex;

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

    window.submitQuizAnswer = function() {
      const selectedInput = document.querySelector('input[name="quiz-answer"]:checked');
     
      if (!selectedInput) {
        alert('Пожалуйста, выберите один из вариантов ответа!');
        return;
      }

      const selectedIndex = parseInt(selectedInput.value, 10);

      if (selectedIndex === currentQuizCorrectAnswer) {
        alert('Верно! Точка пройдена.');
        closeOverlay('quiz-overlay');
      } else {
        alert('Неверно, попробуйте еще раз.');
      }
    }

// Функция закрытия тоже вызывается из HTML (по клику на фон и крестик)
window.closeOverlay = closeOverlay;