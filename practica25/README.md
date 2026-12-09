# Práctica 25 — El gimnasio de bolsillo: React Native y APK

En esta práctica adapté el catálogo del gimnasio a React Native con Expo. La interfaz utiliza vistas nativas, una lista con recarga al deslizar y tarjetas que muestran su descripción al tocarlas. El GPS permite calcular la distancia en línea recta al gimnasio; si se niega el permiso, el catálogo continúa funcionando.

## Ejecución en el emulador

El proyecto está en [gimnasio-movil](gimnasio-movil/). Se utiliza el emulador de Android Studio. La API del gimnasio debe estar disponible en el puerto 3000; puede iniciarse con `npm run start:dev` desde `practica24/gimnasio-backend`, siguiendo la configuración de esa práctica.

Desde `gimnasio-movil`:

```powershell
npm ci
Copy-Item .env.ejemplo .env
```

Para el emulador de Android Studio, el contenido local de `.env` es:

```dotenv
EXPO_PUBLIC_API_URL=http://10.0.2.2:3000
```

Después de iniciar el dispositivo virtual:

```powershell
npx expo start --android --localhost --port 8081
```

Expo abre el proyecto en Expo Go y proporciona el servidor Metro para el código JavaScript. Después de cambiar `.env`, se reinicia Expo; se puede agregar `--clear` para limpiar su caché. Para un teléfono físico se utiliza la IPv4 de la computadora, con ambos dispositivos en la misma red. El archivo de ejemplo incluye ambas opciones y deja activa la del emulador; `.env` no se sube a Git.

Las variables `EXPO_PUBLIC_` quedan incluidas en la aplicación. La URL de la API no es una contraseña. La API debe seguir disponible para obtener el catálogo incluso al utilizar el APK release.

## Interfaz y estado

`TarjetaClase` recibe la clase, si está abierta y la función del toque mediante props. `Pressable` responde a `onPress`; dentro se utilizan `Image`, `View` y `Text`. La imagen remota tiene dimensiones explícitas de 96 × 96. Al tocar se solicita una respuesta háptica y se abre o cierra la descripción. La vibración no se puede comprobar físicamente en un emulador.

`FlatList` recibe el catálogo, identifica cada elemento por su ID y renderiza las tarjetas. La lista permanece montada mientras se recarga para conservar el gesto de pull-to-refresh. Se presentan estados de carga inicial, error con Reintentar y catálogo vacío. `SafeAreaView` reserva el espacio de las barras del sistema.

El hook `useDistancia` tiene cuatro estados: buscando, sin permiso, error y listo. Solicita permiso de ubicación en primer plano antes de consultar la posición con precisión High. No solicita reactivar la ubicación por red si está desactivada y registra el código y mensaje de los fallos en la consola, sin registrar coordenadas. No envía las coordenadas a la API ni las guarda. La distancia se calcula localmente con haversine respecto a la ubicación aproximada de ITSON Náinari, 27.4918, -109.9705. Es una distancia en línea recta, no una ruta de automóvil.

Si el emulador muestra «GPS no disponible» pese a tener permiso, Expo recomienda desactivar **Settings → Location → Location services → Google Location Accuracy → Improve Location Accuracy** dentro de Android. Se mantiene **Use location** activado; así se utiliza la señal GPS simulada en lugar de la ubicación por Wi-Fi. Después se recarga la aplicación y se envía el punto desde Extended controls → Location. La referencia es la [guía de ubicación del emulador de Expo](https://docs.expo.dev/versions/latest/sdk/location/#enable-emulator-location).

## Proyecto Android y APK

```powershell
npx expo prebuild --platform android --no-install
```

Expo genera la carpeta `android/`. Entre sus archivos están `app/src/main/AndroidManifest.xml`, `app/src/main/java/mx/itson/titanes/MainActivity.kt` y `gradlew.bat`. La configuración declarativa de `app.json` y los plugins vuelve a producir esos archivos, por lo que las configuraciones propias se conservan en el proyecto fuente.

Para compilar con Android Studio instalado en las rutas habituales de esta computadora:

```powershell
.\compilar-android.ps1
```

El script comprueba TypeScript, ejecuta prebuild, configura Java y el SDK solo para ese proceso y llama a `gradlew.bat assembleRelease`. Acepta `-JavaHome` y `-AndroidHome` si las rutas son distintas. La primera compilación descarga Gradle y los componentes de Android que falten.

En Windows se necesitan rutas compatibles con las herramientas nativas. En esta computadora las rutas largas están habilitadas y se actualizó el Ninja del CMake 3.22.1 del SDK a la versión oficial 1.13.2, conservando una copia del ejecutable anterior. Ninja 1.10.2 había provocado `build.ninja still dirty after 100 tries`.

El APK se genera en `android/app/build/outputs/apk/release/app-release.apk`. El script también lo copia a `practica25/entregables/Gimnasio-Titanes-P25.apk`. Es una compilación release de laboratorio: incluye el JavaScript y no necesita Metro ni Expo Go para abrir, pero utiliza la firma de prueba de la plantilla y no constituye una publicación en Play Store.

El APK actual utiliza la dirección del emulador. Para instalarlo en un teléfono físico y cargar datos se debe configurar la IP accesible de la computadora y compilar de nuevo. El APK se comparte por Drive para la entrega, no mediante Git.

## Respuestas

### ¿En qué se diferencia React Native de una página web dentro de una app?

React Native utiliza React para crear vistas nativas de Android o iOS. El JavaScript corre dentro de la aplicación, pero la interfaz no está dibujada como HTML dentro de un WebView. Una aplicación híbrida sí presenta una web dentro de ese contenedor y utiliza un puente para acceder a funciones nativas. En React Native se conservan componentes, props, estado y efectos; se reemplazan las etiquetas y los estilos de la web por componentes y estilos nativos.

### ¿Qué archivos de React se reutilizaron sin cambios y por qué se pudo?

Se conservaron sin cambios los archivos `src/tipos.ts`, `src/servicios/gimnasio.ts` y `src/hooks/useClases.ts` del código base proporcionado, que reutiliza la lógica de React web. Los tipos describen datos, el servicio consulta la API y el hook administra estado y peticiones. Ninguno necesita HTML, CSS ni el DOM. El módulo móvil `api.ts` lee `EXPO_PUBLIC_API_URL`; no usa `import.meta.env`, `localStorage` ni los interceptores de sesión del navegador.

### ¿Por qué en el celular no sirve http://localhost:3000?

`localhost` siempre representa el dispositivo donde corre la petición. En el teléfono apunta al teléfono, donde no está ejecutándose el backend. Un teléfono físico utiliza la IP de la computadora accesible en su red. El emulador estándar de Android Studio dispone de `10.0.2.2` para llegar a la máquina anfitriona.

### ¿Qué agregó expo prebuild al AndroidManifest.xml y de dónde lo sacó?

El manifiesto generado incluye `ACCESS_COARSE_LOCATION` y `ACCESS_FINE_LOCATION` a partir de la configuración del módulo y plugin `expo-location`. El módulo de háptica aporta `VIBRATE`; la plantilla también incluye `INTERNET` y las declaraciones base de Android. El plugin `expo-build-properties` transforma `usesCleartextTraffic: true` de `app.json` en el atributo que permite llamar a la API HTTP local. El nombre de paquete `mx.itson.titanes`, las actividades y los recursos se producen a partir de la plantilla y la configuración de Expo.

Declarar un permiso no lo concede: el sistema todavía debe autorizar la ubicación en tiempo de ejecución. El texto `locationWhenInUsePermission` configura la explicación de iOS; Android presenta su propio diálogo de permisos.

### ¿Qué hace la app si se niega el permiso de ubicación y por qué importa?

Muestra «Sin permiso de ubicación» y no solicita la posición. La petición del catálogo sigue su propio flujo, por lo que se pueden consultar y expandir las clases. Esto respeta la decisión del usuario y evita convertir una función adicional en una condición para usar todo el catálogo. Si el GPS falla después de conceder el permiso, se muestra «GPS no disponible».

## Verificación

TypeScript y la comprobación de compatibilidad de módulos con Expo SDK 58 terminaron correctamente. La revisión de dependencias no reportó vulnerabilidades al preparar la práctica. Las pruebas del hook comprobaron la denegación sin consultar el GPS, el cálculo de distancia, el manejo de fallos y la limpieza al desmontar.

Se generaron y revisaron el manifiesto Android, los permisos, MainActivity y el wrapper de Gradle. La compilación `assembleRelease` terminó con BUILD SUCCESSFUL. Se verificó la firma del APK y su instalación en el emulador respondió Success. El archivo incluye el paquete JavaScript y las bibliotecas nativas; su tamaño es aproximadamente 64.7 MiB.

## Evidencias y entrega

### Catálogo nativo

El catálogo muestra las imágenes, nombres, categorías y duraciones de las clases mediante componentes nativos. Al tocar «Fuerza total» se despliega su descripción; el encabezado conserva la distancia calculada al gimnasio.

![Catálogo nativo con la descripción de Fuerza total abierta](evidencias/01-catalogo.png)

### Distancia al gimnasio

Con la ubicación simulada de Ciudad Obregón (27.4828, -109.9304), la aplicación muestra una distancia de 4.1 km en línea recta a la ubicación de referencia del gimnasio. El catálogo permanece disponible mientras se consulta la ubicación.

![Distancia de 4.1 km calculada con GPS simulado](evidencias/02-distancia-gimnasio.png)

### Ubicación sin permiso

Al negar el permiso, la aplicación muestra «Sin permiso de ubicación» y conserva el catálogo, las imágenes y la apertura de la descripción de una clase.

![Catálogo funcionando sin permiso de ubicación](evidencias/03-sin-permiso-ubicacion.png)

### Permisos en AndroidManifest.xml

El manifiesto generado por Expo declara `ACCESS_COARSE_LOCATION` y `ACCESS_FINE_LOCATION`. También incluye `INTERNET` para consultar la API y `VIBRATE` para la respuesta háptica. Los permisos de ubicación deben autorizarse además durante la ejecución.

![Manifiesto Android con los permisos de ubicación](evidencias/04-manifest-permisos.png)

### Compilación del APK

El registro de `assembleRelease` muestra `BUILD SUCCESSFUL` y la ruta del APK de entrega. La compilación incluye el código JavaScript para ejecutar la aplicación sin Metro ni Expo Go.

![Registro de compilación exitosa y ruta del APK](evidencias/05-build-successful.png)

### Aplicación instalada

El lanzador de Android muestra el icono de Gimnasio Titanes junto a las demás aplicaciones, separado de Expo Go. El APK release se instaló en el emulador elegido para la práctica.

![Gimnasio Titanes en la lista de aplicaciones instaladas de Android](evidencias/06-app-instalada.png)

Las seis evidencias documentan el catálogo, la distancia calculada, el mensaje sin permiso, el manifiesto con los permisos de ubicación, BUILD SUCCESSFUL y la aplicación instalada. En el emulador la posición es simulada; se configura desde Extended controls → Location y se identifica como una prueba simulada.

La consigna PDF establece la carpeta `practica25` en FrontEnd-Web-Practicas, por lo que se mantiene esa estructura aunque el README base mencione un repositorio separado. Se excluyen `.env`, `node_modules`, `.expo`, `android`, `ios`, las herramientas descargadas y los APK. La entrega en iVirtual lleva un PDF con portada oficial, el enlace del repositorio y el enlace del APK en Drive.

## Referencias

- Código base, README y material de la sesión 25 proporcionados en clase.
- [Expo: Location](https://docs.expo.dev/versions/v58.0.0/sdk/location/).
- [Expo: generación nativa continua](https://docs.expo.dev/workflow/continuous-native-generation/).
- [Expo: APK para dispositivos y emuladores](https://docs.expo.dev/build-reference/apk/).
- [React Native: componentes nativos](https://reactnative.dev/docs/intro-react-native-components).
- [Ninja: versiones oficiales](https://github.com/ninja-build/ninja/releases).
