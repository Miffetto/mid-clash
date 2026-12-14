# MIDBLITZ 2×2

[Сайт турнира](https://miffetto.github.io/mid-clash/) · [Условия победы](https://miffetto.github.io/mid-clash/#victory) · [Бан-лист](https://miffetto.github.io/mid-clash/#bans)

Статический сайт турнира сообщества Dota 2. Для запуска не требуется сборка. Музыкальный плеер работает при доступе к Bandcamp. Для локального просмотра откройте `index.html`. GitHub Pages публикует корень ветки `main`.

## Обновление регламента

- Тексты и бан-лист находятся в `index.html`. У каждого героя или предмета в `data-alias` указаны дополнительные названия для поиска. После добавления позиций обновите число в `sup`.
- Стили для телефонов и печати находятся в `style.css`. При печати выводится полный регламент даже при активном поиске.
- В `app.js` находятся поиск, смена обложек, навигация, копирование ссылки и управление плеером. Эквалайзер открывает [официальный альбом Dota 2](https://valvestudioorchestra.bandcamp.com/album/the-dota-2-official-soundtrack) от Valve Studio Orchestra. Нажмите Play для запуска, «−» для сворачивания или «×» для остановки. Сайт использует [встроенный плеер Bandcamp](https://get.bandcamp.help/en/articles/15263071-how-do-i-create-a-bandcamp-embedded-player). Аудиофайлы в репозиторий не входят.

## Материалы

Неофициальный проект сообщества. Dota 2, персонажи, символика и [игровые иконки](https://www.dota2.com/heroes/) принадлежат Valve. Иконки получены с [CDN Valve](https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/pugna.png). Обложки и иллюстрации условий победы созданы для сайта с помощью генерации изображений. Лицензии шрифтов Anton, Manrope и Oswald находятся в `assets`.
