# Penko Script · Show

## English

Open Insert → Penko Script. Select a sample or enter your own code. Preview evaluates 21 positions, starting at Start and adding Step each time. Position 5 is the opening value, counting from zero. A start of 0 and a step of 5 give a range of 0 to 100, opening at 25. Apply inserts one editable activity. Select it and choose Penko Script to revise it.

Each position gets a fresh Calc sheet. A1 contains the input. Leave it unchanged. Write a result in B1 and an optional explanation in C1, up to 240 characters each. Other cells are scratch space. To reproduce a position in Calc, put the desired number in A1 before previewing the same script. A CHECK failure at any position blocks Apply.

## Español

Abre Insertar → Penko Script. Elige un ejemplo o escribe tu código. Vista previa calcula 21 posiciones a partir de Inicio, sumando Paso cada vez. La posición inicial es la 5, contando desde cero. Con inicio 0 y paso 5, el intervalo va de 0 a 100 y se abre en 25. Aplicar inserta una actividad editable. Selecciónala y elige Penko Script para modificarla.

Cada posición usa una hoja nueva de Calc. A1 contiene la entrada. No la cambies. Escribe el resultado en B1 y una explicación opcional en C1, con un máximo de 240 caracteres en cada celda. Las demás celdas sirven para cálculos intermedios. Para reproducir una posición en Calc, escribe el número deseado en A1 antes de probar el mismo código. Si CHECK falla en alguna posición, Aplicar se desactiva.

## Example · Ejemplo

~~~
LET PRICE = 15
IF A1 >= 10
  SET B1 = A1 * PRICE * 0.9
  SET C1 = "−10%"
ELSE
  SET B1 = A1 * PRICE
  SET C1 = "0%"
END
~~~

| A1 | B1 | C1 |
|---|---|---|
| 9 | 135 | 0% |
| 10 | 135 | −10% |
| 11 | 148.5 | −10% |

[Calc reference](https://github.com/NA-Ag/penko-calc/blob/main/docs/Penko-Script.md) · [Referencia de Calc](https://github.com/NA-Ag/penko-calc/blob/main/docs/Penko-Script-es.md)

Show uses the same interpreter. Named tables and workbook data are unavailable on the temporary sheet. Only B1 and C1 appear on the card. HTML carries prepared results. Keep the editable .pshow for future changes.

Show usa el mismo intérprete. La hoja temporal no contiene tablas con nombre ni datos del libro. Solo B1 y C1 aparecen en la tarjeta. El HTML incluye los resultados preparados. Conserva el archivo editable .pshow para realizar cambios.

## Visual programming

Insert → Visual programming opens a two-way decision. Set RATE and the comparison with A1. On each path, enter the B1 expression, the C1 label and optionally a different layer to show. An existing click-action button can be a layer. Its own action runs when pressed. Drag a node heading or focus it and use the arrow keys to arrange the graph. Preview tests all 21 positions before Apply.

Edit code shows the generated Penko Script. D1 selects the true path with 1 or the false path with 0. The visual editor recognises the generated IF pattern. Custom scripts outside that pattern stay in text mode. Replacing the code with the IF template is optional. Save the .pshow to keep code and node positions.

## Programación visual

Insertar → Programación visual abre una decisión con dos ramas. Define RATE y la comparación con A1. En cada rama, escribe la expresión de B1 y la leyenda de C1. Puedes elegir una capa distinta para mostrar en cada caso, incluso un botón que ya tenga una acción. Esa acción se ejecuta al pulsarlo. Arrastra el título de un nodo o selecciónalo y usa las flechas para organizar el gráfico. Vista previa comprueba las 21 posiciones antes de aplicar los cambios.

Editar código muestra el programa generado. Un 1 en D1 activa la rama verdadera y un 0 activa la falsa. El editor visual reconoce la estructura IF generada. Los programas personalizados con otra estructura permanecen en modo de texto. Sustituir el código por la plantilla IF es opcional. Guarda el archivo .pshow para conservar el código y la posición de los nodos.

## Event logic and counters

1. Choose Insert → Event logic to add a button. Alternatively, select a text box, shape or picture and open Event logic. Set the button name and add a change such as KEYS + 1. Enable Only once to prevent repeated collection.
2. Insert a Live counter with the text Keys [[KEYS]]. Names use 1–24 letters A–Z and ignore case. Multiple counters can share a text box.
3. Give a second object a slide link or click action. Open Event logic, remove unwanted default changes, turn off Only once if needed and add a condition KEYS >= 2. The condition is checked before the action. Use All conditions or Any condition for multiple tests. Each button supports eight tests and eight ordered changes. Values can be numbers or variable names.
4. To run a timer, assign TIME a countdown in seconds. Set READY to 1 in the same action. Require both READY = 1 and TIME = 0 on the destination button so it stays locked before the timer starts.
5. Select an activity and choose Connect variable. A quiz writes 1 for a correct answer or 0 for an incorrect one. Reveal cards write 1 or 0. Calculators and script cards can send numeric inputs or results. These values update on interaction. This connection passes values from the card to the event rules in one direction.

Variables start at zero, carry across slides and reset on replay. Countdown time continues while visiting another slide. Static exports show zero. Open Templates → Full presentation templates → Launch lab for a working example.

## Lógica de eventos y contadores

1. Elige Insertar → Lógica de eventos para añadir un botón. También puedes seleccionar un texto, una forma o una imagen y abrir Lógica de eventos. Dale un nombre y añade un cambio como KEYS + 1. Activa Solo una vez para impedir que se recoja la misma llave varias veces.
2. Inserta un contador dinámico con el texto Llaves [[KEYS]]. Los nombres usan de 1 a 24 letras A–Z y no distinguen mayúsculas. Un cuadro de texto admite varios contadores.
3. Añade un enlace o una acción al pulsar a otro objeto. Abre Lógica de eventos, quita los cambios predeterminados que no necesites, desactiva Solo una vez si corresponde y añade la condición KEYS >= 2. La condición se comprueba antes de ejecutar la acción. Elige Todas las condiciones o Cualquier condición. Cada botón admite ocho condiciones y ocho cambios ordenados. Los valores pueden ser números o nombres de variables.
4. Para usar un temporizador, asigna a TIME una cuenta regresiva en segundos y asigna 1 a READY en la misma acción. Exige READY = 1 y TIME = 0 en el botón de destino para mantenerlo bloqueado antes de iniciar el temporizador.
5. Selecciona una actividad y elige Conectar variable. Un cuestionario asigna 1 al acertar y 0 al fallar. Las tarjetas de repaso asignan 1 o 0. Las calculadoras y tarjetas de código pueden enviar entradas o resultados numéricos. Los valores se actualizan al interactuar. La conexión funciona en un sentido, desde la tarjeta hacia las reglas de eventos.

Las variables empiezan en cero, se mantienen al cambiar de diapositiva y se reinician al volver a presentar. El tiempo sigue corriendo al visitar otra diapositiva. Las exportaciones estáticas muestran cero. Prueba Plantillas → Plantillas de presentaciones completas → Misión espacial.

## Interactive movement

Open Templates → Full presentation templates → Garden lab. Move the water and sun pictures into the matching circles. Both drops update GROW, which controls the size, rotation and height of the seedling and unlocks the next slide.

- Select a piece → Interactive movement → Drag and drop. Pick a destination or choose free movement. A drop succeeds when the piece's center lands in the target's rectangle or ellipse. A missed drop returns to the last accepted position. If you delete a destination, select a replacement before using the piece again.
- Use a mouse or touch, or focus the piece and use the arrow keys. Shift moves 50 units, an arrow alone moves 10 and Alt moves 1. Enter or Space drops the piece. Home cancels the move.
- Attach Event logic to a piece to change variables on a successful drop. Use Only once for a collectible. Slide links, existing click actions, activity cards and rotatable models retain their own controls. Use an ordinary shape or picture for dragging.
- Select another object → Interactive movement → Follow variables. Set horizontal or vertical offsets per unit, rotation in degrees or percentage points of scale. With GROW = 2, a vertical factor of −18 moves the object up 36 units. A scale factor of 42 enlarges it to 184%. Replay restores starting positions.
- Insert → Reuse objects imports a selection from any slide in the current deck or another editable Show file. Connected visible objects on the source slide are included automatically. Groups and layer references receive new identifiers. Same-named variables keep sharing values. Links to other slides are removed. Speaker notes and master items are excluded. Use Undo to remove the inserted set.

## Movimiento interactivo

Abre Plantillas → Plantillas de presentaciones completas → Jardín interactivo. Lleva las imágenes de agua y sol a los círculos correspondientes. Cada acierto actualiza GROW, que controla el tamaño, el giro y la altura del brote y permite pasar a la siguiente diapositiva.

- Selecciona una pieza → Movimiento interactivo → Arrastrar y soltar. Elige un destino o permite moverla libremente. El centro de la pieza debe quedar dentro del rectángulo o la elipse de destino. Si fallas, la pieza vuelve a la última posición aceptada. Si borras el destino, elige otro para volver a usar la pieza.
- Usa el ratón o la pantalla táctil, o enfoca la pieza y usa las flechas. Con Mayús mueves 50 unidades, con una flecha sola 10 y con Alt 1. Intro o Espacio suelta la pieza. Inicio cancela el movimiento.
- Añade Lógica de eventos para cambiar variables al acertar. Activa Solo una vez para objetos coleccionables. Los enlaces, acciones al pulsar, actividades y modelos giratorios conservan sus controles. Usa una forma o imagen para arrastrar.
- Selecciona otro objeto → Movimiento interactivo → Seguir variables. Ajusta el desplazamiento horizontal o vertical por unidad, el giro en grados o la escala en puntos porcentuales. Con GROW = 2, un factor vertical de −18 sube el objeto 36 unidades. Un factor de escala de 42 lo amplía al 184 %. Al reiniciar la presentación se recuperan las posiciones iniciales.
- Insertar → Reutilizar objetos permite importar una selección de otra diapositiva o de otro archivo editable de Show. Se incluyen los objetos visibles conectados en la diapositiva de origen. Los grupos y las capas reciben identificadores nuevos. Las variables con el mismo nombre comparten valores. Se quitan los enlaces entre diapositivas. Se excluyen las notas y los objetos del patrón. Deshacer elimina todo el conjunto insertado.

## Slide map, animation and physics

- View → Slide map opens the canvas. Select a slide, add it as a destination and give it a short name. Arrange all slides includes every slide, including ones with locked links. Only include destinations viewers may visit directly. Drag the cards or focus one and use the arrow keys. Drag the background to pan. Scroll, pinch or use + and − to zoom. Fit restores the overview. During playback, M opens or closes the map. Choose a destination by keyboard, pointer or the list. The map is optional.
- Select an object → Animate or link → Keyframes. Each stop specifies elapsed milliseconds, horizontal and vertical offsets from the original, additional rotation in degrees and scale in percent. Starting scale is 100%. Set up to 16 stops over 30 seconds. Select a stop and click the preview to place its center. Use matching times on different objects to coordinate them. Applying keyframes replaces a motion path and vice versa.
- Insert → Physics lab creates a paused experiment with up to 12 balls. Press Play, drag and release a ball, or focus a ball and press Enter. The experiment models circular collisions in two dimensions. Mass is proportional to area. Gravity acts downwards, initial speed sets the horizontal speed scale, and restitution determines how much normal speed remains after impact. There is no air resistance or spin. Pause stops the clock. Reset restores the starting configuration. Leaving the slide also resets it.
- Try Nature atlas or Bounce lab in the full presentation templates. Save an interactive HTML file for playback and a .pshow file for editing. PowerPoint, PDF and PNG exports retain static views.

## Mapa, animación y física

- Vista → Mapa de diapositivas abre el lienzo. Elige una diapositiva, añade el destino y dale un nombre corto. Ordenar todas las diapositivas incluye todas, incluso las que tienen enlaces bloqueados. Incluye solo destinos que el público pueda visitar directamente. Arrastra las tarjetas o enfoca una y usa las flechas. Arrastra el fondo para desplazarte. Usa la rueda, dos dedos o los botones + y − para cambiar la ampliación. Ajustar recupera la vista general. Al presentar, M abre o cierra el mapa. Elige un destino con el teclado, el puntero o la lista. El mapa es opcional.
- Selecciona un objeto → Animar o enlazar → Fotogramas clave. Cada punto indica el tiempo transcurrido en milisegundos, los desplazamientos horizontal y vertical desde el origen, el giro adicional en grados y la escala en porcentaje. La escala inicial es 100 %. Puedes usar hasta 16 puntos en 30 segundos. Elige un punto y pulsa la vista previa para colocar su centro. Usa tiempos iguales en distintos objetos para coordinarlos. Aplicar fotogramas clave sustituye la trayectoria y viceversa.
- Insertar → Laboratorio de física crea un experimento en pausa con hasta 12 bolas. Pulsa Iniciar, arrastra y suelta una bola o enfócala y pulsa Intro. El experimento simula colisiones circulares en dos dimensiones. La masa es proporcional al área. La gravedad actúa hacia abajo, la velocidad inicial ajusta la rapidez horizontal y la restitución determina cuánta velocidad normal se conserva tras el impacto. No se simulan el giro ni la resistencia del aire. Pausar detiene el reloj. Restablecer recupera la configuración inicial. Salir de la diapositiva también la restablece.
- Prueba Atlas natural o Laboratorio de rebotes en las plantillas de presentaciones completas. Guarda un HTML interactivo para presentar y un archivo .pshow para editar. Las exportaciones a PowerPoint, PDF y PNG conservan vistas estáticas.
