# Pokédex de campo • generaciones I a IX

Instala **Dex.apk** en Android 8 o superior. El APK lleva firma de desarrollo. Para editarlo, abre esta carpeta en Android Studio. El módulo usa Java, WebView y SQLite de Android. La interfaz necesita un Android System WebView actualizado. El catálogo de PokeAPI abarca del 001 al 1025 y utiliza una forma por número nacional.

Para reproducir la compilación local ejecuta `bash compilar.sh` con JDK 21, Android SDK Platform 37.0 y Build Tools 36.0.0. El script genera una clave de pruebas en build. El proyecto Gradle alternativo usa compileSdk 36 y AGP 8.10.1.

## Diagrama general

```mermaid
flowchart TD
 A[Texto, tarjeta o sacudida] --> B[Obtener número nacional válido]
 B --> C{¿Existe la ficha en SQLite?}
 C -->|Sí| D[Leer datos e imagen]
 C -->|No| E{¿Hay red?}
 E -->|No| F[Avisar que falta la ficha local]
 E -->|Sí| G[Consultar PokeAPI y descargar imagen]
 G -->|Error| H[Informar y permitir reintento]
 G -->|Éxito| I[Insertar en pokemon]
 I --> D
 D --> J[Actualizar consulta y controlar duplicados]
 J --> K[Mostrar detalle]
 K --> L[Compartir con Android]
 K --> M[Marcar favorito con hora y batería]
 M --> N[Vibrar si hay vibrador]
 C -->|Colección local| O[Comparar dos fichas]
```

## Diseño de campo.db

| Tabla | Campos y tipos | Uso |
|---|---|---|
| pokemon | id INTEGER PRIMARY KEY, nombre TEXT | Número nacional único y nombre de API |
| pokemon | imagen TEXT, tipo1 TEXT, tipo2 TEXT | Imagen en URL de datos Base64 y tipos en español |
| pokemon | peso REAL, altura REAL, exp INTEGER | kg, m y experiencia base. −1 indica dato ausente |
| pokemon | consulta INTEGER, favorito INTEGER DEFAULT 0 | Última visita en milisegundos Unix y marca 0/1 |
| pokemon | marca INTEGER, bateria INTEGER | Instante de la última alta activa y porcentaje de batería si está disponible |
| historial | id INTEGER REFERENCES pokemon(id), fecha INTEGER | Una especie admite muchas visitas. El orden de inserción usa rowid |

La pantalla Historial presenta las 100 entradas más recientes. Repetir la última especie antes de diez segundos desde el último registro conserva una entrada. Limpiar historial borra las visitas. Quitar un favorito limpia marca y batería y conserva la ficha.

## Pruebas y revisión

Las capturas en pruebas proceden de Chrome con la interfaz del proyecto y un adaptador de prueba para las consultas SQL extraídas de Main.java. Se consultaron Pikachu y Charmander en PokeAPI, se compararon y se reabrió el archivo SQLite bloqueando las solicitudes HTTPS. Se comprobó la lectura de Pikachu, el control de duplicados, la conservación del favorito al limpiar y el aviso local de Melmetal. La batería aparece como desconocida en la prueba de escritorio.

### Evidencias que requieren el dispositivo

1. Graba la búsqueda de « PIKACHU » con red y consulta Charmander. Entra en Comparar.
2. Activa la vibración del teléfono y marca Pikachu. Muestra la fecha, hora y batería. Documenta la vibración con una toma externa sobre una mesa.
3. Pulsa Compartir y muestra el selector. Regresa y sacude una vez. Comprueba que hay una sola consulta nueva y que el intervalo de protección es de dos segundos.
4. Cierra completamente, activa modo avión y vuelve a buscar Pikachu. Muestra la imagen local y busca una especie ausente. Limpia el historial y comprueba Favoritos.

### Explicación oral

| Pantalla y evento | Origen | Si falta información | Sin red y tras cerrar |
|---|---|---|---|
| Explorar al abrir | Índice incluido y SQLite | Ofrece buscar o descargar | Índice y fichas guardadas disponibles |
| Detalle al buscar | SQLite primero, luego PokeAPI | Indica la causa del fallo | Conserva datos e imagen descargados |
| Favoritos al tocar la estrella del menú | pokemon.favorito | Muestra colección vacía | Conserva marcas, hora y batería |
| Historial al tocar el reloj | historial | Indica historial vacío | Conserva visitas hasta limpiarlas |
| Comparar al elegir dos especies | Dos filas de pokemon | Solicita dos distintas o indica dato ausente | Conserva fichas y recalcula al entrar |

Datos de [PokeAPI](https://pokeapi.co/) e imágenes de [PokeAPI sprites](https://github.com/PokeAPI/sprites). Proyecto educativo de aficionados.

## Ejecutar en PC sin emulador

Desde esta carpeta ejecuta `python3 pc.py`. Abre http://127.0.0.1:8765 en el navegador y conserva la terminal abierta. Ctrl+C detiene el servidor. Los datos de escritorio se guardan en build/campo-pc.db, separados del teléfono. Usa el botón Aleatorio y copia el texto para compartir. La vibración, la sacudida y la batería corresponden al APK.

## Catálogo nacional

La aplicación combina la ficha descargada por número nacional con el índice local names.js. Los datos de nombres, categorías, evolución, habilidades, tipos y estadísticas proceden de las [tablas de PokeAPI](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv). Al actualizar la app las filas previas de SQLite se enriquecen por id. Los filtros de región y tipo se pueden combinar con Guardados.

Las fichas indican la edición de debut y la plataforma. Las reseñas son originales. Cuando falta una reseña individual, la ficha usa la línea evolutiva, los tipos, la primera habilidad y el atributo más alto.

## Habilidades y gritos

En Habilidades se pueden buscar las 284 habilidades de las formas incluidas por nombre o efecto. Las fichas muestran sus opciones y distinguen la habilidad oculta. El catálogo se incluye en la aplicación y las explicaciones se pueden consultar sin conexión.

Oír grito reproduce en línea el archivo OGG actual del [repositorio de PokeAPI](https://github.com/PokeAPI/cries) según el número nacional. Se puede detener desde el mismo botón. Cambiar de pantalla interrumpe la reproducción. Los archivos de audio están alojados en la fuente externa.
