# API imgmin

Пакет использует ESM. Требования к Node.js, нативные зависимости и ограничения форматов описаны в [README на русском](../README.ru.md) и [английском](../README.md).

```typescript
import { optimizeImages } from "@pasmurno/imgmin";

const results = await optimizeImages("./images", "./optimized", {
  configPath: "./examples/config-example.json",
  quality: 85,
  convertWebp: true,
});
```

## Точки входа

- optimizeImages(input, outputDirectory, options?, onProgress?, onError?) принимает файл или каталог и возвращает Promise с результатом на каждый найденный вход. Для каталога сканируются все файлы: поддерживаемые изображения оптимизируются или конвертируются, остальные копируются без изменений. Callback ошибок получает ошибку и путь входа; callback прогресса — счётчики, процент и имя текущего файла, если оно доступно. Некорректная конфигурация, отсутствующий вход или недопустимое назначение отклоняют пакетный вызов.
- getDefaultConfig() возвращает независимую копию конфигурации.
- scanImages(directory, recursive = true) перечисляет кандидаты по расширению, не читая заголовки изображений.
- Processor и processImagesLow принимают полный объект ImgminConfig. Processor также доступен через @pasmurno/imgmin/processor.

## Параметры и результаты

ImageProcessingOptions принимает configPath, quality (JPEG), removeMetadata, convertWebp, convertAvif, workers, recursive и dryRun. Для обработки каталога recursive по умолчанию равен true; значение false ограничивает сканирование файлами в корневом каталоге. Старый псевдоним config для пути также принимается. JSON-конфигурация необязательна и может задавать только нужные поля; явные параметры API имеют приоритет.

[Пример JSON](../examples/config-example.json) демонстрирует формат. Для конверсий качество задаётся отдельно (WebP 80, AVIF 60). compressionLevel PNG принимает 1–9 для совместимости конфигурации; значения 8–9 ограничиваются уровнем OptiPNG 7. output.preserveStructure=false включает плоский вывод, output.suffix добавляет текст перед расширением. formats.svg.minify=false копирует байты SVG без изменения. Неподдерживаемые файлы копируются без изменений; output.preserveStructure действует и на эти копии.

Каждый ImageOptimizationResult содержит входной и основной выходной путь, размеры в байтах, формат входа, время в миллисекундах, процент уменьшения и статус:

- success: основной файл записан либо совпал с существующим побайтно идентичным файлом. conversions при наличии перечисляет созданные WebP/AVIF отдельно.
- skipped: только dry-run; outputPath — запланированный путь, outputSize равен исходному размеру и не является оценкой.
- error: поле error объясняет сбой. Пакет продолжается. Если после успешной записи основного файла или конверсии произошёл сбой, результат сохраняет записанный размер и завершённые конверсии.

Для скопированных неподдерживаемых файлов используются те же статусы success/error; скопированный файл считается основным выходом. Его outputSize равен размеру входа, а ratio равен 0.

Результат может содержать warnings, когда для сохранения свойств оставлен оригинал. API не завершает процесс. Проверяйте статусы и перехватывайте ошибки уровня всего вызова.

---

## License

MIT © 2026 pasmurno by [llcawc](https://github.com/llcawc). Made with ❤️ for beautiful architecture.
