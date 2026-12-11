# Eco·lógica — sostenibilidad, circularidad y producción responsable

Experiencia educativa en español para bachillerato y universidad. El curso combina una narrativa scrollytelling con cinco módulos, visualización interactiva de la Tierra, diagramas SVG animados, exploradores de ODS y PESTEL, un simulador didáctico y bibliografía enlazada.

## Arquitectura

Sitio estático modular: HTML semántico, CSS organizado por responsabilidad y JavaScript nativo con módulos ES. **No necesita Node, npm ni una compilación.** Three.js, GSAP/ScrollTrigger y Lenis se cargan mediante un import map con versiones fijadas; por ello, el navegador necesita conexión a internet para los efectos 3D y de scroll. Si falla Three.js, el globo conserva su alternativa Canvas 2D.

| Librería | Versión fijada | Uso |
|---|---:|---|
| Three.js | 0.187.0 | Tierra con shader GLSL y modelos del inspector 3D |
| GSAP + ScrollTrigger | 3.15.1 | Barrido enlazado al scroll, profundidad y fijado de la escena |
| Lenis | 1.3.30 | Desplazamiento suave sincronizado con ScrollTrigger |

```text
.
├── assets/
│   ├── earth-blue-marble.jpg
│   ├── earth-blue-marble-cloudless-hd.jpg
│   └── leaf.svg
├── scripts/
│   ├── animations/
│   │   └── scroll.js
│   ├── components/
│   │   ├── circular-diagram.js
│   │   ├── depth-parallax.js
│   │   ├── habit-simulator.js
│   │   ├── learning-explorers.js
│   │   ├── motion-preference.js
│   │   ├── planet.js
│   │   ├── planet-webgl.js
│   │   ├── product-controls.js
│   │   ├── product-inspector-3d.js
│   │   ├── scroll-experience.js
│   │   └── story.js
│   └── main.js
├── styles/
│   ├── base.css
│   ├── components.css
│   ├── layout.css
│   ├── main.css
│   ├── motion.css
│   └── tokens.css
└── index.html
```

## Temario

1. **Fundamentos y transición económica:** definición del Informe Brundtland (1987), tríada ambiental-social-económica, comparación de economía lineal y circular, Agenda 2030, las 5 P y Acuerdo de París.
2. **Planeta en riesgo:** cambio climático, biodiversidad, cinco tipos de contaminación, desigualdad, desplazamientos vinculados al clima, One Health, IPBES, meta 30×30 y marcos de conservación españoles.
3. **Agenda 2030 y ODS:** transición de ODM a los 17 ODS y 169 metas, con explorador para ODS 4, 5, 9, 12, 13 y 14; España Circular 2030 y el marco 10YFP.
4. **Criterios ASG y sectores productivos:** dimensiones ambiental, social y gobernanza; ejemplos para sectores primario, secundario y terciario; gestión ambiental ISO 14001.
5. **Economía circular y producción responsable:** ciclos técnico y biológico, durabilidad, reparación, ecodiseño, análisis PESTEL, modelos circulares, B Corp y SBIC, Design Thinking Circular y marcos GRI, SASB, TCFD e IFRS.

El contenido distingue certificaciones privadas, figuras jurídicas y estándares de reporte; también advierte que la aplicación de la normativa europea depende del producto, su acto delegado y el calendario aplicable. La bibliografía al final de la página enlaza fuentes primarias y textos legales.

## Probar en local

No hay dependencias npm que instalar. Sirve la carpeta con cualquier servidor estático; por ejemplo:

```bash
python -m http.server 8000
```

Después abre `http://localhost:8000`. El servidor local permite cargar correctamente los módulos ES y el import map. Para ver Three.js, GSAP y Lenis debe haber conexión a internet.

## Publicar en GitHub Pages

1. Sube el contenido del proyecto a la raíz de un repositorio de GitHub.
2. Abre **Settings → Pages**.
3. En **Build and deployment**, selecciona **Deploy from a branch**, elige la rama principal y la carpeta **/(root)**.
4. Guarda y espera a que GitHub publique la URL.

Las referencias a recursos, hojas de estilo y scripts son relativas (`./styles`, `./scripts`, `./assets`), por lo que también funcionan en un subdirectorio de proyecto de GitHub Pages.

## Movimiento, rendimiento y accesibilidad

- Una esfera Three.js usa la textura local NASA Blue Marble: Next Generation (agosto de 2004) en el recorrido. Al abrir el Explorador carga bajo demanda una versión sin nubes de 4096 × 2048 del mapa base NASA Blue Marble: Next Generation (julio de 2004); oculta la capa animada de nubes durante el acercamiento y la restaura al cerrar. Así aumenta el detalle sin nubes integradas ni penalizar la carga inicial. La esfera usa más segmentos y hasta 2× de densidad de píxeles en pantalla completa. Un shader barre la superficie según el progreso del recorrido; arrastra para girar o enfócala y usa las flechas del teclado. La interacción manual también funciona con movimiento reducido y en el fallback Canvas 2D.
- El inspector del módulo 5 muestra modelos procedurales de botella reparable, lámpara modular y envase retornable. GSAP interpola la cámara entre productos; el arrastre permite inspeccionarlos.
- El **Explorador de la Tierra** abre y cierra con una transición de iris centrada en el planeta: el cambio de tamaño ocurre bajo una cortina para evitar deformar el globo; el mapa, la capa de nubes y la interfaz se funden durante la revelación. Incluye zoom con rueda, controles y gesto de pellizco, y siete balizas geográficas seleccionables por raycaster, teclado o barra inferior (Amazonía, Península Ibérica, Tuvalu, Sahel oriental en Chad, Ártico, delta Ganges-Brahmaputra y Gran Barrera de Coral). Cada ficha incluye amenazas, ODS y respuestas de adaptación o mitigación; los niveles de riesgo son cualitativos y no representan telemetría en tiempo real.
- Lenis sincroniza la rueda con GSAP ScrollTrigger. En escritorio, ScrollTrigger fija la visualización del planeta y anima la profundidad de las tarjetas; en móvil se desactiva el fijado y se mantiene el flujo natural.
- Cinco capítulos se sincronizan con el planeta y la navegación; una transición CSS ligera actualiza el HUD y evita depender de View Transitions nativas durante el scroll.
- El hero crea un puente visual hacia el recorrido: la ilustración gana profundidad al desplazarse, el mensaje se acompaña con una entrada escalonada y la frase intermedia aparece con una línea de luz. En presentación se suspende el efecto ligado al scroll.
- Los enlaces de módulos y los controles Anterior/Siguiente usan una cortina SVG orgánica, giro temático del planeta y entrada escalonada del contenido. El control **Modo presentación** muestra un capítulo cada vez; al volver a **Modo scroll continuo** se restaura el recorrido completo.
- Diagramas SVG presentan la comparación lineal/circular y los ciclos técnico/biológico. En el módulo 1, el recorrido entra con un trazo progresivo y las partículas siguen una fase estable por trayectoria; en el modelo lineal avanzan en la dirección de la flecha y se atenúan en los extremos antes de reiniciar. La animación se detiene fuera de vista y respeta movimiento reducido.
- Revelados, barra de lectura y contador de la meta 30×30 apoyan la lectura progresiva. Los exploradores ODS y PESTEL se manejan por ratón y teclado.
- El simulador produce un índice didáctico relativo, **no** una huella de carbono ni una estimación en kg de CO₂e. Sus puntuaciones sirven únicamente para comparar las opciones de la actividad.
- De forma predeterminada se respeta `prefers-reduced-motion: reduce`: Lenis, el fijado GSAP, la rotación, el tilt y las partículas quedan pausados, y el contenido permanece visible. El botón **Activar animaciones** de la escena permite una excepción voluntaria solo para esta página; **Usar ajuste del sistema** la revierte. La elección se guarda localmente en el navegador. Las animaciones 3D se detienen al ocultar la pestaña o salir de vista.
- Incluye navegación por teclado, enlace para saltar al contenido, foco visible, etiquetas de formulario y descripciones accesibles en Canvas, SVG y controles del inspector.

## Referencias destacadas

Naciones Unidas y CMNUCC; IPCC e IPBES; OMS y Convenio sobre Diversidad Biológica; MITECO y BOE; Reglamento (UE) 2024/1781 y Directiva (UE) 2024/1799; Fundación Ellen MacArthur; ISO, GRI e IFRS Foundation; NASA Earth Observatory y Blue Marble. La textura de alta resolución procede del [mapa base NASA Blue Marble: Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/), mosaico global sin nubes de julio de 2004. Las 21 referencias se organizan en cuatro grupos temáticos desplegables y conservan la numeración global del 01 al 21 en la sección **Fuentes**. Las texturas de NASA se usan con fines educativos e informativos y no implican respaldo de la agencia.
