# Prompt: landing principal de highbuilds.com

Vas a construir desde cero la página principal de highbuilds.com. Es una landing de venta. No tienes acceso al sitio actual ni a ningún otro contexto: todo lo que necesitas está en este mensaje y en los cuatro archivos de la carpeta `referencias/`. En esta sesión se construye solo la página de inicio; las demás páginas de la navegación se desarrollan después, una por una.

Respóndeme en español. El código, los nombres de archivos y los comentarios van en inglés. Los textos visibles de la página van en español.

## Quién es HighBuilds

HighBuilds (siempre escrito así, junto) es un estudio de software, IA y automatización de Bogotá, Colombia. Tiene dos productos propios y dos líneas de servicio:

- **HighBOS**: sistema de gestión en la nube para pymes colombianas de 3 a 50 personas que hoy operan con Excel, WhatsApp y un programa contable aislado. Reúne clientes (CRM), cotizaciones, órdenes de trabajo, inventario, facturación electrónica DIAN y finanzas (cartera, gastos, caja). Llega configurado por sector con plantillas: servicio técnico y talleres, empresas de servicios, comercio y ferreterías, restaurantes. Suscripción mensual, módulos activables. No reemplaza al contador: organiza la operación y le entrega los datos listos. Es el protagonista de la página.
- **HighPOS**: punto de venta para restaurantes y cafeterías. Es parte de HighBOS (misma cuenta, misma empresa, mismos datos), con una superficie propia para tablet: cajero con PIN, venta de mostrador con modificadores, cobro, pedidos, pantalla de cocina, impresora térmica, cierre de turno y venta sin internet. Va en segundo lugar.
- **Asesoría**: tres formas de entrar. Diagnóstico de tecnología del negocio (pago único, entrega un plan), consultoría por horas, y acompañamiento mensual como área de tecnología externa.
- **Servicios del estudio**: web a medida y e-commerce, chatbots y agentes de voz con IA, anuncios en video con avatares de IA, automatización de procesos y software a medida. Se trabaja por fases y con precio fijo: diagnóstico, propuesta, implementación y acompañamiento.

El visitante es el dueño o gerente de una pyme. Quiere saber rápido qué le resuelves y cuánto cuesta. La página debe llevarlo a una de dos acciones: solicitar una demo o agendar una llamada.

## Marca y voz

- Colores: tinta `#1F1F1E`, papel `#E4E4E4`, violeta `#8A6BFF`, lavanda del hero `#B19CF8`, crema `#ECE7DC`.
- Tipografías desde Fontshare: Chillax para títulos, Satoshi para texto. Carga cada familia con su propio `<link>`; la URL combinada solo devuelve la primera. Sin cursivas.
- Logo: `referencias/logo-icon.svg` es el ícono. El logotipo es ese ícono seguido de la palabra HighBuilds en Chillax. Úsalo también como favicon.
- Voz cercana, directa y segura. Tuteo. Frases cortas. Habla del problema del cliente y del resultado. Sin superlativos («el mejor», «revolucionario») ni jerga sin explicar.
- No inventes clientes, testimonios ni cifras de resultados. Los únicos clientes que puedes nombrar son los que aparecen en este mensaje. Los productos se presentan como disponibles hoy.

## Stack

Astro, sitio estático, pnpm. CSS propio, sin Tailwind ni librerías de componentes. Para la animación ligada al scroll puedes usar GSAP con ScrollTrigger; antes de instalar cualquier otra dependencia, dime cuál es y para qué. No despliegues ni publiques nada: el resultado se revisa en local.

## Navegación

Enlaces, en este orden: Inicio, HighBOS, HighPOS, Asesoría, Servicios, Nosotros. A la derecha, un botón «Hablar con el equipo».

Comportamiento: arriba del todo la nav es una pestaña que cuelga del marco superior del hero, pegada a él, con esquinas cóncavas donde se une al marco. Cuando el visitante empieza a bajar, la pestaña se despega del marco y se convierte en una píldora flotante, centrada y fija arriba, que acompaña el resto de la página. La transición entre las dos formas es continua, no un corte.

En móvil (≤720 px) el logo queda a la izquierda, un botón de menú a la derecha, y los enlaces abren en un panel bajo la barra.

Las cinco páginas de destino todavía no existen. Crea sus rutas (`/highbos`, `/highpos`, `/asesoria`, `/servicios`, `/nosotros`) con el layout compartido y un marcador mínimo, para que la nav funcione y luego solo haya que llenarlas.

## Sección 1: hero

Un marco tinta de 12 px rodea toda la ventana; dentro, un panel lavanda `#B19CF8` con esquinas redondeadas que ocupa el alto completo. Sobre el panel:

- El titular: **Impulsa tu empresa con IA**. Grande, en Chillax.
- `referencias/hero-hand-phone.webp`: una mano que sostiene un celular de frente, con la pantalla en blanco. Va centrada y apoyada en el borde inferior del panel. La imagen tiene canal alfa; comprueba que el fondo es transparente de verdad y que el lavanda se ve alrededor de la mano. Si no, recórtalo.

La pantalla del celular no se usa como parte de la imagen: coloca encima de ella un elemento HTML propio, blanco y con las mismas esquinas redondeadas, alineado con exactitud al rectángulo de la pantalla. En la imagen de 2000×1125 la pantalla va aproximadamente de x 822 a 1127 y de y 258 a 888; mide tú los valores finos. Ese elemento es el que se transforma al hacer scroll, por eso tiene que ser real y no un dibujo.

En el hero no hay video, ni animación de entrada, ni interacción de «mantén presionado». Lo único que se mueve es la transición de scroll que sigue.

## Transición del hero a la sección 2

Esta es la pieza central de la página. Abre `referencias/scroll-sketch.png` antes de escribirla: es el boceto del estado final, y el trazo azul es la forma a la que llega la pantalla del celular.

Al hacer scroll, el hero queda fijo y el avance del scroll conduce la transición:

1. El titular se desvanece y la mano con el celular baja y sale del panel. El fondo lavanda se queda.
2. La pantalla blanca del celular crece y cambia de forma hasta convertirse en la tarjeta grande del boceto. Tiene que leerse como un solo objeto que se estira desde la pantalla hasta la tarjeta, no como una pantalla que desaparece y una tarjeta que aparece.
3. La nav, que ya se despegó, queda como píldora encima de la tarjeta (el rectángulo de arriba en el boceto).
4. Con la tarjeta ya formada entra su contenido.

La forma final, según el trazo azul: una tarjeta ancha de esquinas redondeadas cuyo borde inferior tiene un escalón. La parte izquierda, donde va el texto, termina más arriba; la parte derecha, donde va el personaje, baja más. El hueco que queda bajo la parte izquierda lo ocupan tres píldoras.

El personaje es `referencias/character.webp` (tiene fondo transparente). Va en la parte derecha de la tarjeta, recortado por el borde inferior, y sus orejas y la parte alta de la cabeza sobresalen por encima del borde superior: en el boceto el trazo azul se interrumpe justo ahí. La mano con la que sostiene su celular cae sobre el escalón del borde inferior y también lo tapa. Entra subiendo desde abajo cuando la tarjeta termina de formarse.

Al soltar el scroll fijo, la página sigue con normalidad. La transición debe ser reversible al subir. Con `prefers-reduced-motion` no hay scroll fijo: el hero y la sección 2 se muestran como dos secciones seguidas, ya en su estado final. En móvil la tarjeta ocupa el ancho, el texto va arriba y el personaje abajo, y el escalón puede desaparecer.

## Sección 2: Software a tu medida

Es el contenido de la tarjeta, en su parte izquierda:

- Título: **Software a tu medida**
- Una línea de apoyo que tú redactas, sobre tener la operación del negocio en un solo sistema hecho para cómo trabaja.
- Dos botones: «Solicitar demo →» (principal) y «Agenda una llamada» (secundario).
- Las tres píldoras de debajo muestran logos de clientes que entran y salen: hay tres huecos a la vista y en cada uno el logo se va y entra el siguiente, de forma escalonada (no los tres a la vez), en un ciclo continuo y tranquilo. Con `prefers-reduced-motion` quedan tres fijos. Los clientes son reales: Javela Hermanos, Le Morita, RAC Ingeniería, Glassitas, SoPhIC y CaDS. Todavía no tengo sus archivos de logo, así que por ahora cada hueco muestra el nombre escrito en Chillax, en un solo color. Los logos son transparentes: van directamente sobre el lavanda del panel, sin caja, sin fondo y sin borde. Los óvalos del boceto solo marcan la posición y el tamaño de cada hueco, no son un contenedor visible. Píntalos todos en tinta `#1F1F1E` para que se lean como una fila uniforme. Deja la lista en un archivo de datos (`src/data/clients.ts`) con un campo opcional para la ruta del logo, de modo que al añadir el SVG de un cliente se muestre en lugar del nombre sin tocar el componente. No dibujes logos inventados para ellos.

## Secciones siguientes

En este orden. Los textos que no te doy los escribes tú con la voz descrita arriba.

3. **¿Te suena?** Tres dolores cortos: las cotizaciones están en Word, los pedidos en WhatsApp y el inventario en un Excel que solo entiende una persona; un cliente pregunta cómo va su trabajo y hay que llamar a alguien para saberlo; se factura en un programa, se cobra en otro y a fin de mes no se sabe quién debe. Cierra con una línea que dé paso a HighBOS.
4. **Dos productos.** HighBOS y HighPOS lado a lado, HighBOS con más peso. Cada uno con una maqueta de interfaz hecha en HTML y CSS (no capturas), una frase, su precio «desde» y un enlace a su página.
5. **Todo conectado.** El recorrido cotización → orden de trabajo → factura electrónica → cartera, mostrando que lo que se registra una vez aparece donde se necesita. Aquí van los módulos de HighBOS, resumidos.
6. **Tu sector ya configurado.** Las cuatro plantillas. La de restaurantes lleva a HighPOS.
7. **Planes de HighBOS.** Cinco planes: Básico, Esencial, Startup (recomendado), Empresa y Personalizado. Se diferencian por módulos, usuarios (3, 5, 10, 20) y facturas electrónicas al mes (100, 300, 1.000, 2.000). Al llegar al tope no se bloquea al cliente.
8. **Servicios del estudio.** Compacta, con enlace a la página Servicios.
9. **Asesoría.** Una franja con las tres modalidades y su botón.
10. **Cómo trabajamos.** Diagnóstico, propuesta, implementación y acompañamiento; por fases y con precio fijo.
11. **Preguntas frecuentes.** Cinco o seis. Incluye: si HighBOS reemplaza al contador (no), si se puede facturar electrónicamente ante la DIAN (sí, incluido en todos los planes; no nombres al proveedor tecnológico), de quién son los datos (del cliente, puede descargarlos), si se puede cambiar de plan o cancelar (sí, sin permanencia en pago mensual).
12. **Cierre.** Un titular, un formulario corto (nombre, empresa, WhatsApp o correo, qué necesita) y los dos botones de siempre. El formulario no tiene backend todavía: déjalo armado y que al enviar muestre una confirmación en la propia página.
13. **Footer.** Los enlaces de la nav, más Términos y Datos personales, y «Hecho en Bogotá».

No hay sección de equipo, ni video, ni blog, ni portafolio en la página de inicio: todo eso vive en Nosotros. Tampoco hay chat flotante.

## Precios

Son provisionales, puestos para poder diseñar la página con cifras. Guárdalos todos en un solo archivo de datos (`src/data/pricing.ts`) para cambiarlos en un sitio, y no los repitas escritos a mano en las secciones. En pesos colombianos, por mes salvo donde se indica:

| Producto | Plan | Precio |
|---|---|---|
| HighBOS | Básico | $89.900 |
| HighBOS | Esencial | $189.900 |
| HighBOS | Startup | $349.900 |
| HighBOS | Empresa | $649.900 |
| HighBOS | Personalizado | A convenir |
| HighPOS | Por caja | $119.900 |
| Asesoría | Diagnóstico | $490.000, pago único |
| Asesoría | Consultoría | $180.000 por hora |
| Asesoría | Acompañamiento mensual | desde $1.500.000 |

## Cómo sé que está terminado

- `pnpm dev` levanta el sitio sin errores y `pnpm build` termina bien.
- La página se ve bien a 1440, 1280 y 375 px de ancho, sin scroll horizontal.
- La transición del hero funciona hacia abajo y hacia arriba, sin saltos, y el estado final coincide con el boceto: la forma con escalón, las orejas del personaje sobre el borde superior, su mano sobre el escalón y las tres píldoras de clientes rotando en el hueco.
- La nav pasa de pestaña a píldora y sus seis enlaces llevan a rutas que existen.

Revísala tú en el navegador a esos tres anchos antes de decirme que está lista, y cuéntame qué comprobaste y qué no pudiste comprobar. Si algo del boceto admite dos lecturas, elige una, sigue y dime cuál elegiste.
