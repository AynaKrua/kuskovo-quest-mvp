/**
 * SERVICE WORKER: Базовое кэширование для офлайн-режима
 * Стратегия: Cache First (сначала ищем в кэше, если нет — в сети)
 */

// 1. Задаем имя кэша. 
// ВАЖНО: при обновлении файлов, менять версию (v1 -> v2), 
// чтобы браузер скачал свежие файлы, а не взял старые из кэша.
const CACHE_NAME = 'kuskovo-quest-v1';

// 2. Список файлов, которые нужно закэшировать сразу при установке
// (Пути должны быть точными, как в твоей структуре!)
const urlsToCache = [
    '/',
    '/index.html',
    '/map.html',
    '/about.html',
    '/contact.html',
    '/qr.html',
    '/css/base.css',
    '/css/components.css',
    '/css/sidebar.css',
    '/css/map.css',
    '/css/overlay.css',
    '/js/main.js',
    '/js/map.js',
    '/js/quiz.js',
    '/js/storage.js',
    '/js/components.js',
    '/js/analytics.js',
    '/js/utils/helpers.js',
    '/data/data.js'

    //картинки добавить позже, когда будут точные пути, иначе все упадет
];

// 3. Этап установки (Install): браузер скачивает и сохраняет файлы
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('SW: Кэш открыт, начинаем загрузку файлов...');
                return cache.addAll(urlsToCache);
            })
            .catch((err) => console.error('SW: Ошибка кэширования:', err))
    );
});

// 4. Этап перехвата запросов (Fetch): отдаем файлы из кэша
self.addEventListener('fetch', (event) => {
    event.respondWith(
        caches.match(event.request)
            .then((response) => {
                // Если файл есть в кэше — отдаем его (мгновенно, даже без интернета)
                if (response) {
                    return response;
                }
                // Если файла нет в кэше — идем за ним в интернет
                return fetch(event.request);
            })
    );
});

// 5. Этап активации: удаляем старые кэши, если имя изменилось (v1 -> v2)
self.addEventListener('activate', (event) => {
    const cacheWhitelist = [CACHE_NAME];
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheWhitelist.indexOf(cacheName) === -1) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
});
