# MIDBLITZ 2×2

[Сайт турнира](https://miffetto.github.io/mid-clash/) · [Условия победы](https://miffetto.github.io/mid-clash/#victory) · [Бан-лист](https://miffetto.github.io/mid-clash/#bans)

Статический сайт турнира сообщества Dota 2. Для запуска не требуется сборка. Музыкальный плеер работает при доступе к SoundCloud. Для локального просмотра откройте `index.html`. GitHub Pages публикует корень ветки `main`.

## Обновление регламента

- Тексты и бан-лист находятся в `index.html`. У каждого героя или предмета в `data-alias` указаны дополнительные названия для поиска. После добавления позиций обновите число в `sup`.
- Стили для телефонов и печати находятся в `style.css`. При печати выводится полный регламент даже при активном поиске.
- В `app.js` находятся поиск, смена обложек, навигация и копирование ссылки. Файл `motion.js` управляет появлением элементов при прокрутке и учитывает системные настройки уменьшения движения.
- Файл `audio.js` управляет [виджетом SoundCloud](https://developers.soundcloud.com/docs/api/html5-widget). Плеер запрашивает автозапуск [альбома Dota 2](https://soundcloud.com/valvestudioorchestra/sets/the-dota-2-official-soundtrack) от Valve Studio Orchestra. Если браузер блокирует звук, нажмите на эквалайзер или Play внизу страницы. Ползунок слева от эквалайзера сохраняет громкость в браузере. В зависимости от региона и аккаунта SoundCloud может воспроизводить только фрагменты. [Полный альбом на Bandcamp](https://valvestudioorchestra.bandcamp.com/album/the-dota-2-official-soundtrack). Аудиофайлы в репозиторий не входят.

## Материалы

Неофициальный проект сообщества. Dota 2, персонажи, символика и [игровые иконки](https://www.dota2.com/heroes/) принадлежат Valve. Иконки получены с [CDN Valve](https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/pugna.png). Обложки и иллюстрации условий победы созданы для сайта с помощью генерации изображений. Лицензии шрифтов Anton, Manrope и Oswald находятся в `assets`.
