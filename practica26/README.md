# Práctica 26 — Mi credencial: Ionic, Capacitor y APK

En esta práctica desarrollé la credencial digital del socio del Gimnasio Titanes con Angular 22, Ionic 9 y Capacitor 8. El formulario solicita nombre y membresía, permite tomar una foto y conserva la credencial al volver a abrir la aplicación. La misma pantalla se ejecuta en el navegador y dentro de un APK de Android.

## Ejecución web

El proyecto está en [credencial](credencial/). Desde esa carpeta:

```powershell
npm ci
npm start -- --host 127.0.0.1 --port 4260
```

Se abre `http://127.0.0.1:4260`. Esta práctica no requiere el backend del gimnasio. El navegador necesita permiso para utilizar la webcam; `main.ts` registra los componentes de `pwa-elements`. En Android, el mismo botón abre la aplicación de cámara mediante Capacitor. Cancelar la cámara conserva el formulario y la foto anterior.

El nombre requiere al menos tres caracteres después de quitar espacios de los extremos. Guardar un formulario inválido marca sus controles para mostrar el mensaje del nombre. Las membresías disponibles son básica, plus y premium. La fotografía se conserva como una URL de datos base64 junto al nombre y la membresía; es una solución pequeña de laboratorio, no un sistema para almacenar álbumes.

## Almacenamiento y estado

El servicio [Almacen](credencial/src/app/servicios/almacen.ts) utiliza la clave `credencial`. `cargar()` lee el texto y lo convierte con `JSON.parse`; `guardar()` serializa con `JSON.stringify` y espera `Preferences.set`; `borrar()` espera `Preferences.remove`. El signal cambia después de que la operación de escritura o borrado termina correctamente.

La pantalla utiliza `inject`, `signal`, formularios reactivos y bloques `@if`. Muestra el estado de carga inicial, evita operaciones duplicadas mientras trabaja la cámara o el almacenamiento y comunica los errores sin perder los datos del formulario.

En el navegador, DevTools → Application → Local Storage permite revisar `CapacitorStorage.credencial`. Se comprueba la persistencia recargando la página después de guardar; Borrar credencial elimina la clave. En Android se comprueba cerrando y volviendo a abrir la aplicación instalada. Los datos web y los de Android son independientes.

## Android y APK

La configuración de [Capacitor](credencial/capacitor.config.ts) define `mx.itson.credencial`, el nombre Mi Credencial y `dist/credencial/browser` como directorio web.

```powershell
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

`cap add android` se ejecuta una vez. Después de cada cambio web se repiten `npm run build`, `npx cap sync android` y la compilación del APK. En Android Studio se espera la sincronización de Gradle y se selecciona Build → Generate App Bundles or APKs → Generate APKs; el nombre del menú puede variar con la versión.

También se incluye [compilar-android.ps1](credencial/compilar-android.ps1), que ejecuta el build web, agrega Android si falta, sincroniza y llama a `gradlew.bat assembleDebug` con el Java de Android Studio. Se ejecuta desde `credencial`:

```powershell
.\compilar-android.ps1
```

El APK debug incluye la web y no necesita `ng serve` para ejecutarse. El archivo generado se encuentra en `credencial/android/app/build/outputs/apk/debug/app-debug.apk`; el script lo copia a `entregables/Mi-Credencial-P26.apk`. Es una compilación de laboratorio con firma de prueba, destinada a la instalación y comprobación de la práctica.

## Respuestas

### ¿Qué hace Ionic y qué hace Capacitor? ¿Por qué se necesitan los dos?

Ionic aporta componentes web con apariencia y comportamiento móvil, como `ion-input`, `ion-select` y `ion-button`. Angular administra el formulario y el estado. Capacitor crea el contenedor Android con un WebView y comunica el JavaScript con funciones nativas mediante plugins. En esta práctica se combinan para obtener la interfaz móvil y las funciones de cámara, almacenamiento y empaquetado. Son herramientas independientes: se puede usar Ionic en una web sin Capacitor, y Capacitor puede envolver una web sin Ionic.

### ¿Qué hace Preferences.set en el navegador y en Android?

Recibe una clave y un valor de texto. En el navegador utiliza `localStorage`, con la clave visible `CapacitorStorage.credencial`. En Android utiliza `SharedPreferences`, a través del plugin nativo. El objeto se convierte a texto JSON antes de escribirlo. Los datos sobreviven a cerrar y abrir la app, pero desinstalarla o borrar sus datos puede eliminarlos. Preferences no es un almacén cifrado de contraseñas ni una base de datos de archivos grandes.

### ¿En qué se diferencia de React Native en la práctica 25?

La práctica 25 utilizó React y componentes que producen vistas nativas, como `View`, `Text` e `Image`, con módulos de Expo para acceder al dispositivo. Esta práctica conserva HTML, CSS, componentes de Ionic y formularios de Angular dentro de un WebView. Capacitor conecta esa web con Android. Aquí se reutiliza también la vista web, además de los tipos y la lógica.

### ¿Qué hay en android/app/src/main/assets/public y de dónde salió?

Contiene la web compilada: `index.html`, JavaScript, CSS, imágenes y otros recursos. Angular los genera en `dist/credencial/browser`; Capacitor los copia al proyecto Android al agregar la plataforma o sincronizar. El WebView carga esa copia incluida en el APK.

### ¿Por qué hay que ejecutar npx cap sync después de cambiar el código?

El proyecto Android contiene una copia de la web, no los archivos TypeScript que se están editando. Primero `ng build` transforma el código en archivos web; luego `cap sync` copia ese resultado y actualiza la integración de plugins nativos. Finalmente se vuelve a compilar el APK. Si se omite el build o la sincronización, puede instalarse una versión anterior.

## Verificación

El build de Angular y `assembleDebug` terminaron correctamente. Se verificó la firma del APK y que incluye el mismo `index.html` del build web, sus archivos JavaScript y `capacitor.config.json`. El manifiesto fuente declara únicamente `INTERNET`; Camera utiliza la actividad de cámara de Android.

La instalación del APK en el emulador respondió `Success` y se confirmó el paquete `mx.itson.credencial`.

En el navegador se comprobó que el nombre vacío muestra el error y que una credencial de prueba sigue guardada después de recargar. Las pruebas del servicio comprobaron la serialización JSON, la carga, el borrado y que las operaciones fallidas no cambian el signal. La prueba manual en Android confirmó que se puede tomar la foto y que la credencial conserva la imagen, el nombre y la membresía después de cerrar y volver a abrir la aplicación.

Se aplicaron las correcciones compatibles disponibles mediante `npm audit fix`. La revisión posterior conserva cinco avisos en herramientas de desarrollo (`@angular/build`, Vite, tar, glob y minimatch); no se forzaron cambios de versión mayor para eliminarlos.

## Evidencias y entrega

### Credencial en el navegador

La credencial muestra la foto, el nombre del socio y la membresía básica en la interfaz de Ionic. Después de guardar, el formulario se sustituye por la credencial y la opción para borrarla.

![Credencial con foto, nombre y membresía en el navegador](evidencias/01-credencial-web.png)

### Validación del nombre

Al intentar guardar con el nombre vacío, el formulario permanece visible y muestra «Escribe al menos 3 letras». El control se marca como inválido y no se guarda la credencial.

![Formulario con el error de validación del nombre](evidencias/02-error-nombre.png)

### Web copiada al proyecto Android

La carpeta `android/app/src/main/assets/public` contiene `index.html`, los archivos JavaScript y CSS y las imágenes de la web compilada. Capacitor copia estos recursos para que el WebView pueda cargarlos desde el APK. En la captura, Windows oculta la extensión del archivo `index.html` y lo muestra como `index`.

![Carpeta assets/public con la web incluida en Android](evidencias/03-assets-public.png)

### Compilación del APK

El registro de Gradle muestra `BUILD SUCCESSFUL` para `assembleDebug` y la ruta del APK de entrega. Las tareas `UP-TO-DATE` reutilizan resultados que no cambiaron desde la compilación anterior.

![Compilación exitosa y ruta de Mi-Credencial-P26.apk](evidencias/04-build-successful.png)

### Aplicación instalada en Android

El lanzador del emulador muestra Mi Credencial entre las aplicaciones instaladas. El APK se abre desde su propio icono, sin depender de Expo Go ni del servidor de desarrollo de Angular.

![Mi Credencial instalada en el emulador Android](evidencias/05-app-instalada.png)

### Cámara de Android

El botón Tomar foto abre la cámara de Android mediante el plugin Camera de Capacitor. La captura muestra la interfaz de cámara y la imagen simulada del emulador, antes de tomar la fotografía.

![Cámara Android abierta desde Mi Credencial en el emulador](evidencias/06-camara-android.png)

### Credencial persistente en Android

La credencial de prueba «Perfil Movil», con membresía plus y foto de la cámara simulada, se conserva después de cerrar y volver a abrir la aplicación. La prueba manual confirma el guardado local mediante Preferences en Android.

![Credencial con foto y datos conservados al reabrir la aplicación Android](evidencias/07-credencial-android.png)

Las siete evidencias documentan la credencial con foto en el navegador, el error del nombre, la carpeta Android `assets/public` con `index.html`, la compilación con BUILD SUCCESSFUL, el icono instalado, la cámara Android y la credencial guardada en Android. Las pruebas móviles se realizaron en el emulador de Android Studio y se identifican como tales.

La consigna solicita `practica26` dentro de FrontEnd-Web-Practicas; se sigue esa estructura aunque el README base mencione otro repositorio. Se excluyen `node_modules`, `dist`, `android`, las herramientas temporales y los APK. El APK se comparte mediante Drive. La entrega en iVirtual lleva la portada oficial de ITSON y los enlaces del repositorio y del APK en `P26_00000164512.pdf`.

## Referencias

- Consigna, diapositivas y código base de la sesión 26 proporcionados en clase.
- [Ionic Angular](https://ionicframework.com/docs/angular/overview).
- [Capacitor Camera](https://capacitorjs.com/docs/v8/apis/camera).
- [Capacitor Preferences](https://capacitorjs.com/docs/v8/apis/preferences).
- [Flujo de desarrollo de Capacitor](https://capacitorjs.com/docs/basics/workflow).
