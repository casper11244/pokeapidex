# Guía para el cuaderno

Escribe a mano con tus propias palabras y contrasta las respuestas con tu instalación. En el segundo bloque, prueba primero Pikachu en el teléfono. Para las preguntas de autoría elige la parte que tú hayas trabajado y puedas explicar.

## Bloque A–M

Dibujo para A. Usuario → limpiar texto → identificar número → buscar en SQLite. Si existe, leer ficha → registrar visita → mostrar. Si falta, comprobar red → pedir datos e imagen → guardar → registrar visita → mostrar. Sin red y sin ficha → aviso local.

1. SQLite primero. La ficha de Pikachu ya incluye la imagen y puedo abrirla en modo avión.
2. Sí. Nuestra app conserva la ficha hasta que se borren sus datos y permite consultarla aun después de tres meses.
3. La imagen ocupa más espacio que los demás campos. La guardamos para ver la ficha completa sin red.
4. El primer mensaje describe un fallo de comunicación. El segundo indica que falta una fila local. Si falla la red, todavía puedo abrir a Pikachu si ya existe en SQLite.
5. No para consultas nuevas. Sin respuesta de PokeAPI solo puedo abrir las fichas guardadas.
6. No. Al quitar la estrella conservo la ficha para compararla y consultarla sin red.
7. Eliminar la fila dejaría la consulta local sin datos. Cambiar favorito a cero solo la retira de Favoritos y limpia los datos de la marca.
8. Quitar espacios de los extremos y convertir a minúsculas.
9. Validarlo antes. Pikachu123 queda fuera del índice y evitamos una petición inútil.
10. El peso solo indica que una especie pesa más. Nuestra pantalla mide por separado la altura y la experiencia.
11. No. Faltan un objetivo y un criterio para valorar cada atributo.
12. Quitar la vibración dejaría intactas la búsqueda y la escritura del favorito.
13. Si se bloquea la vibración, la app debe conservar la estrella y continuar con la confirmación visual.
14. No. Android puede autorizar la vibración en un equipo sin vibrador.
15. El acelerómetro entrega varias muestras durante una sacudida y varias pueden superar el umbral.
16. Controlo las consecuencias. El sensor sigue enviando muestras, pero durante dos segundos descarto nuevas activaciones.
17. Omito la visita si la última entrada corresponde al mismo Pokémon y tiene menos de diez segundos.
18. El historial permite reconstruir el orden y las horas. Un contador por especie solo indicaría cuántas veces se consultó.
19. Conservaría las fichas y limpiaría únicamente los campos usados para mostrar visitas.
20. Sí. Al vaciar historial, la marca de favorito sigue en pokemon.
21. Probablemente se comprueba la conexión antes de buscar a Charmander en la base local y se interrumpe la consulta.
22. Lógica de decisión.

### Función para analizar en K

```js
function search(input) {
  const key = input
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .replace(/[.’']/g, "")
    .replace(/[: ]+/g, "-");
  const id = /^\d+$/.test(key)
    ? Number(key)
    : names.findIndex((name, i) => name === key || species[i] === key);
  if (id < 1 || id > 809)
    return (msg.textContent =
      "Escribe una especie de las generaciones I a VII o un número del 1 al 809.");
  lookup(id);
}
```

23. Encierra `lookup(id);` porque inicia la consulta de la ficha validada.
24. Quitar `.replace(/♀/g, "-f")` afectaría la búsqueda con ese símbolo. Nidoran-f seguiría disponible por número.
25. En `.trim()`, un input nulo produciría un TypeError y se detendría la búsqueda.
26. Pertenece a la acción del usuario. Dos personas pueden guardar a Pikachu en momentos y niveles de batería distintos.
27. Muestro la última alta porque al quitar la estrella se limpia la marca anterior.
28. El fallo por sí solo no demuestra si hay datos persistentes. En nuestra app lo compruebo al reabrir una ficha sin red después de cerrar.
29. Serviría como archivo de fichas, pero la búsqueda estaría desaprovechando esas 500 filas.
30. Podría ser prescindible en el flujo probado. Revisaría si solo se activa cuando falta la red.
31. Es peor responder con información incorrecta. Un peso falso alteraría también el resultado del comparador.
32. Abrir guardados, cambiar favoritos, consultar y limpiar historial, comparar fichas locales y compartir sus datos.

## Segundo bloque

1. Sí, porque lookup lee primero la fila de Pikachu y su imagen.
2. No. API.
3. Caso C porque la ficha local debería mostrarse antes de comprobar la red.
4. No. Quitar la estrella cambia pokemon y conserva las visitas en historial.
5. No. Debo cerrar, activar modo avión, reabrir y ver la ficha de Pikachu con su imagen.
6. Redundancia. Descargar otra vez la misma ficha repite una lectura que SQLite ya resuelve.
7. Cambiaría la parte de lookup que procesa la respuesta de PokeAPI para que deje de entregar la ficha descargada.
8. Atribuye al teléfono una falla que solo se comprobó al contactar con PokeAPI.
9. D C B E A  
   Se puede omitir B si C encuentra la ficha. En ese caso también se evita E para esa ficha.
10. Sin Limpiar historial pierdo la opción de borrar todas las visitas desde la app.
11. No. El permiso ya se concedió y falta una ubicación válida.
12. SQLite, porque puedo presentar la ficha idéntica sin esperar la respuesta remota.
13. No. En visit, now fija el mismo instante para la ficha y el historial. Repetir la lectura del reloj puede cambiarlo.
14. C. La ficha desapareció al reabrir la aplicación.
15. Pikachu, porque comprobé que figura en Guardados con el número 025.
16. Funcionan: consultar guardados / marcar favoritos / comparar guardados  
    No funciona: descargar una ficha nueva
17. Consulto a Pikachu, cierro la app, activo modo avión y vuelvo a abrir su ficha con la imagen.
18. `Device.visit(id);`  
    Sin esta línea ocurre: la ficha aparece y su visita queda fuera del historial.
19. `if (!p) {`  
    Al invertirla, las fichas guardadas intentarían descargarse y las ausentes quedarían sin obtener.
20. Consulta SQLite. Revisaría si el conteo y la lista aplican el mismo filtro de favorito.
21. search solicita la ficha.  
    lookup elige SQLite o PokeAPI.  
    detail muestra los datos.
22. Tabla: pokemon  
    Columna: bateria  
    Función afectada: registrar el nivel de carga al agregar un favorito.
23. Acción del usuario: activar modo avión mientras se descarga la imagen.  
    Posible consecuencia: la ficha queda sin guardar y hay que repetir la búsqueda.
24. Antes search exigía el nombre completo de la forma, como mimikyu-disguised.  
    Ahora acepta también Mimikyu.  
    El cambio permite buscar por el nombre común de la especie.
25. Conservaría SQLite. Podría abrir fichas con imagen, modificar favoritos, comparar especies, consultar visitas y limpiar el historial.
