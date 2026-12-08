# Práctica 24 — El gimnasio instalable: PWA

En esta práctica convertí la aplicación de React del gimnasio en una PWA. Utilicé el proyecto base y la versión desarrollada en clase de la sesión 24 como referencia. Se conservan las rutas con carga diferida, la sesión con JWT y el estado de inscripciones con Zustand. Se agregan el manifiesto, el service worker, las estrategias de caché, la instalación desde el navegador, el aviso sin conexión y las funciones de compartir y vibrar.

## Ejecución

La carpeta contiene [gimnasio-web](gimnasio-web/) y [gimnasio-backend](gimnasio-backend/). Requiere Node.js compatible con Vite 8 y MySQL 8.

En MySQL se crea la base independiente de esta práctica:

```sql
CREATE DATABASE IF NOT EXISTS gimnasio_practica24
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Desde `gimnasio-backend`:

```powershell
npm ci
Copy-Item .env.ejemplo .env
# Completar DATABASE_URL y JWT_SECRET con los valores locales.
npm run prisma:generate
npx prisma migrate deploy
npm run prisma:seed
npm run start:dev
```

La API se sirve en `http://localhost:3000`. Acepta las direcciones locales del frontend en los puertos 5173 y 4173. `RETARDO_MS=0` desactiva el retardo de la práctica anterior. La cuenta de miembro del laboratorio es `karla@itson.mx` con contraseña `gimnasio2026`.

Desde `gimnasio-web`, en otra terminal:

```powershell
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

La PWA se prueba en `http://127.0.0.1:4173`. Conviene conservar exactamente esa dirección durante la instalación y las pruebas, porque cada origen tiene su propia caché y su propia instalación. Después de modificar el código hay que compilar de nuevo y recargar la página.

El archivo `.env.ejemplo` del frontend permite configurar `VITE_API_URL` antes de compilar. Esa dirección se usa tanto en Axios como en las reglas del service worker. Es una URL pública, no un lugar para contraseñas. Las dependencias, `.env` y `dist` están excluidos de Git.

## Requisitos de la PWA

### ¿Cuáles son los tres requisitos y qué hace cada uno?

En esta práctica se combinan un contexto seguro, un manifiesto y un service worker:

- **HTTPS o un origen local confiable:** permite utilizar las APIs protegidas del navegador. `localhost` y la dirección local `127.0.0.1` permiten desarrollar en la computadora sin desplegar todavía.
- **Manifiesto web:** describe el nombre, idioma, colores, íconos, ruta inicial y modo de presentación. `display: standalone` permite abrir la aplicación en una ventana propia. Se incluyen íconos de 192 y 512 píxeles y una variante maskable para los recortes del sistema.
- **Service worker:** se ejecuta aparte de la página e intercepta peticiones dentro de su ámbito. Prepara los archivos propios para abrir la aplicación y administra las respuestas guardadas de la API y las imágenes.

Los criterios y la interfaz de instalación dependen del navegador. El hook `useInstalar` conserva el evento real `beforeinstallprompt`, lo solicita al pulsar Instalar app y descarta el evento después de usarlo. No muestra un botón de instalación cuando el navegador no ofrece ese evento. `appinstalled` también elimina la oferta.

### ¿Qué archivos generó vite-plugin-pwa en dist y para qué sirven?

- **`manifest.webmanifest`:** contiene el JSON generado desde `vite.config.ts`.
- **`registerSW.js`:** registra `/sw.js` cuando se carga la aplicación. Se configura explícitamente con `injectRegister: 'script'`.
- **`sw.js`:** contiene el service worker generado por Workbox, el precache y las reglas de caché durante el uso.
- **`workbox-*.js`:** aporta las funciones de Workbox que utiliza el service worker. El nombre cambia cuando cambia su contenido.
- **`index.html`:** enlaza el manifiesto y el script de registro. Los archivos de React, estilos, logo e íconos se generan o copian junto con él.

`registerType: 'autoUpdate'` permite activar las nuevas versiones del service worker automáticamente. `navigateFallback: '/index.html'` permite que React Router resuelva las rutas al abrirlas sin conexión.

## Caché y modo sin conexión

### ¿Por qué NetworkFirst para las clases y CacheFirst para las imágenes?

Las clases y los lugares disponibles pueden cambiar. **NetworkFirst** intenta obtener una respuesta actual de la API y conserva una copia. Si la red falla, puede utilizar la respuesta guardada. Con una copia disponible, el límite de cuatro segundos evita esperar demasiado a una red lenta.

Las imágenes cambian con menor frecuencia. **CacheFirst** reutiliza la copia local y solo consulta la red cuando falta. Así se ahorran transferencias y se muestran las imágenes guardadas sin conexión. Las cachés aparecen como `api-clases` y `api-imagenes` y tienen límites de antigüedad y cantidad de entradas.

El precache conserva HTML, JavaScript, CSS, SVG e íconos. Las respuestas de la API y sus imágenes se guardan conforme se consultan. Por eso una primera visita totalmente offline no puede mostrar datos que nunca se descargaron. Antes de probar Offline se carga el catálogo y se visita al menos una clase con conexión, con el service worker activo.

Solo se guardan respuestas 200 a peticiones GET de clases e imágenes. El login, Mis inscripciones y las operaciones de escritura no se cachean. Una inscripción necesita conexión y confirmación del servidor; no existe una cola de inscripciones offline. Los lugares de una clase guardada pueden estar desactualizados.

`useEnLinea` inicializa el estado con `navigator.onLine`, escucha `online` y `offline`, y elimina ambos listeners al desmontar el componente. El layout utiliza ese estado para mostrar el aviso. Es un indicio de conectividad del dispositivo; no comprueba por sí solo que el backend esté disponible.

### ¿Por qué en npm run dev no hay service worker?

En este proyecto `devOptions.enabled` está desactivado. Durante el desarrollo se necesitan cambios inmediatos y la caché podría hacer que se siguiera viendo código anterior. El service worker se genera al compilar y se prueba con `npm run preview`. El plugin sí permite habilitarlo en desarrollo de forma explícita, pero no se utiliza esa opción aquí.

## PWA, aplicación híbrida y funciones del dispositivo

### ¿Qué diferencia hay entre una PWA y una aplicación híbrida?

La PWA utiliza el navegador y sus APIs web para instalarse y funcionar con caché. Una aplicación híbrida empaqueta la web en una aplicación nativa con un WebView y puede acceder a funciones del sistema mediante un puente de plugins, como Capacitor. Su distribución puede ser mediante APK o tiendas. Las capacidades de una PWA dependen del navegador y del sistema operativo.

El botón **Compartir** se ejecuta dentro del clic del usuario. Si existe `navigator.share`, solicita la hoja nativa con el nombre, descripción y enlace de la clase. Cancelar esa hoja no se trata como un fallo. Si compartir no está disponible o se rechaza, se intenta copiar el enlace. Si el portapapeles también falla, se presenta el enlace para copiarlo manualmente.

Después de una inscripción confirmada se solicita una vibración de 80 ms con `navigator.vibrate?.(80)`. La confirmación sigue siendo válida si el dispositivo no soporta vibración o la bloquea. Su ausencia en una PC o en iPhone no significa que haya fallado la inscripción.

Para probar desde un celular se necesita un origen HTTPS y una API accesible desde ese dispositivo. `localhost` en el teléfono se refiere al propio teléfono. La prueba local en la computadora no publica automáticamente la aplicación en internet.

## Evidencias

La entrega documenta el manifiesto, el service worker activo, el botón Instalar app, la aplicación instalada, el modo Offline con el aviso y Compartir funcionando. Las capturas de presentación del manifiesto muestran la aplicación real en formato de escritorio y móvil para la interfaz de instalación enriquecida de Chrome.

### Manifiesto sin advertencias

DevTools muestra la identidad de la aplicación y el modo `standalone`, con la sección Errors and warnings vacía.

![Manifiesto de la PWA sin advertencias](evidencias/01-manifest.png)

### Service worker activado

DevTools muestra `sw.js` con estado activated para el origen de la aplicación. Las opciones Offline y Bypass for network están desmarcadas.

![Service worker de la PWA activado](evidencias/02-service-worker-activo.png)

### Botón Instalar app

Las imágenes de presentación tomadas desde Chrome se incluyen en `public/screenshots/` y en el manifiesto como `wide` (2732 × 1536) y `narrow` (780 × 1688), con sus dimensiones reales. Se utilizan en la interfaz de instalación enriquecida.

Chrome ofrece la instalación y el encabezado muestra el botón propio de la aplicación.

![Catálogo con el botón Instalar app disponible](evidencias/00-catalogo-escritorio.png)

### Aplicación instalada

El gimnasio abre en una ventana independiente sin pestañas ni barra de direcciones, con su nombre e ícono propios.

![Gimnasio Titanes instalado en una ventana propia](evidencias/04-app-instalada.png)

### Consulta sin conexión

Con Offline activado en DevTools, la aplicación instalada muestra el aviso sin conexión y conserva el detalle, la imagen y los horarios de una clase previamente consultada.

![Aplicación instalada consultando una clase en modo Offline](evidencias/05-modo-offline.png)

### Compartir una clase

El botón Compartir abre la hoja nativa del sistema con el título y el enlace de Fuerza total. Desde esa hoja también se puede copiar el vínculo.

![Hoja nativa para compartir el enlace de una clase](evidencias/06-compartir.png)

## Verificación

Se verificaron la compilación de React y del backend, el análisis de código del frontend, las dimensiones de los íconos y la generación de los archivos de PWA. Las pruebas de código comprobaron el cambio de conectividad, la limpieza de listeners, el consumo del evento de instalación y las alternativas de Compartir. En el navegador se revisaron el catálogo y el detalle con horarios.

Las evidencias tomadas desde Chrome comprueban el manifiesto sin advertencias, el service worker activado, el botón de instalación, la aplicación instalada en una ventana independiente, la consulta de una clase en modo Offline y la hoja nativa de Compartir.

## Referencias

- Código base, proyecto desarrollado en clase y material de la sesión 24.
- [Vite PWA: registro del service worker](https://vite-pwa-org.netlify.app/guide/register-service-worker).
- [Vite PWA: modo de desarrollo](https://vite-pwa-org.netlify.app/guide/development.html).
- [Workbox: estrategias de caché](https://developer.chrome.com/docs/workbox/modules/workbox-strategies).
- [MDN: Navigator.share](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share).
- [Chrome: instalación enriquecida de PWA](https://developer.chrome.com/blog/richer-pwa-installation).
