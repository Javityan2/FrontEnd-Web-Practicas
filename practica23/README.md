# Práctica 23 — El buscador del gimnasio con RxJS

En esta práctica agregué la búsqueda por nombre al panel del gimnasio. El campo espera a que se deje de escribir antes de consultar la API, cancela las consultas anteriores y presenta estados de carga, error y ausencia de resultados. Se conservan la sesión de administrador y las operaciones de creación, edición y eliminación de la práctica 22.

## Ejecución

La carpeta contiene [gimnasio-admin](gimnasio-admin/) y [gimnasio-backend](gimnasio-backend/). Requiere MySQL 8 y Node.js compatible con Angular 22.

En MySQL se prepara una base independiente:

```sql
CREATE DATABASE IF NOT EXISTS gimnasio_practica23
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

La API utiliza `http://localhost:3000`. El archivo `.env.ejemplo` incluye `RETARDO_MS=1500` para observar la cancelación de consultas. Es un retardo artificial para la demostración; se puede dejar en `0` al terminar. Cambiarlo requiere reiniciar el backend. La carga de ejemplos se puede repetir y conserva los registros existentes.

Desde `gimnasio-admin`, en otra terminal:

```powershell
npm ci
npm start -- --host 127.0.0.1 --port 4200
```

El panel se abre en `http://127.0.0.1:4200`. La cuenta de laboratorio es `admin@itson.mx`, con contraseña `gimnasio2026`. Los archivos `.env`, las dependencias y los resultados de compilación están excluidos de Git.

## El flujo de búsqueda

El `FormControl` emite el texto mediante `valueChanges`. `debounceTime(300)` espera 300 milisegundos sin cambios, `map()` elimina los espacios de los extremos y `distinctUntilChanged()` evita repetir el último texto enviado. `takeUntilDestroyed()` cierra la suscripción cuando se destruye el componente.

El servicio `Catalogo` recibe ese texto con un `BehaviorSubject`, que conserva la última búsqueda y empieza con una cadena vacía para cargar el catálogo inicial. `switchMap()` se suscribe a `ClasesApi.listar(q)` y abandona la consulta anterior. `HttpClient` envía `GET /clases?q=...` y codifica el parámetro. Con el texto vacío se consulta `/clases` sin parámetro de búsqueda.

Cada consulta emite primero un estado de carga con `startWith()`. Después produce las clases o un estado de error. `toSignal()` hace que ese resultado pueda leerse en el template con signals. El filtro de categoría y la suma de minutos siguen siendo cálculos locales mediante `computed()` sobre los resultados recibidos.

`recargar()` vuelve a emitir el último texto, incluso si no cambia. Así se actualiza la búsqueda después de guardar, borrar o pulsar Reintentar. `distinctUntilChanged()` está en el campo, por lo que no bloquea estas recargas explícitas. Al volver desde otra página, el campo recupera el texto del servicio.

## Respuestas

### ¿Qué diferencia hay entre un signal y un Observable?

Un signal representa un valor actual que se puede leer de forma síncrona y utilizar como dependencia de otros cálculos. Un Observable representa una secuencia de cero o más valores a lo largo del tiempo; puede completar o fallar. Sus operadores permiten esperar, transformar, cancelar y coordinar eventos.

En el buscador, RxJS organiza los cambios del campo y las peticiones HTTP. Los signals exponen al template el estado actual, las clases visibles y los totales. `toSignal()` conecta ambos mecanismos, se suscribe al flujo y dispone de un valor inicial mientras llega el resultado.

### ¿Qué problema evita switchMap y qué pasaría con mergeMap?

`switchMap()` evita que una respuesta antigua sustituya los resultados de una búsqueda más reciente. Cuando llega otro término al servicio, se desuscribe de la petición anterior. Con `HttpClient`, esa desuscripción aborta la solicitud pendiente del navegador, que puede aparecer como cancelada en Network.

`mergeMap()` mantendría las consultas simultáneas y aceptaría sus resultados según fueran llegando. Si la consulta de `yo` tarda más que la de `yoga`, podría mostrarse el resultado de `yo` aunque el campo diga `yoga`. También se gastarían recursos en consultas que ya no interesan. La cancelación del cliente no garantiza deshacer trabajo que el servidor ya haya iniciado.

La cancelación ocurre cuando llega un nuevo texto al `BehaviorSubject`, después de la espera del campo. Para observarla se necesita que la consulta anterior siga pendiente cuando termine ese intervalo.

### ¿Qué pasa si se quita catchError y la API se apaga?

El error HTTP se propaga y termina la suscripción del flujo. La instancia deja de procesar las siguientes búsquedas; con `toSignal()`, leer el resultado también puede lanzar ese error. Volver a encender la API no reconstruye automáticamente una suscripción que ya terminó.

`catchError()` se encuentra dentro del Observable de cada consulta, dentro de `switchMap()`. Convierte ese fallo en un estado con mensaje y un arreglo vacío. La consulta fallida termina, pero el flujo exterior sigue escuchando el `BehaviorSubject`. Una búsqueda nueva o Reintentar puede recuperarse cuando la API esté disponible. Colocarlo solamente al final del flujo exterior y devolver `of(...)` completaría ese flujo después del reemplazo.

## Contexto de inyección y NG0203

`takeUntilDestroyed()` sin argumentos necesita obtener `DestroyRef` del contexto de inyección de Angular. En esta práctica se llama en el constructor de `ListaClases`, donde ese contexto existe. `toSignal()` también se inicializa como propiedad del servicio dentro de ese contexto.

Mover la llamada sin argumentos a `ngOnInit()` provoca NG0203 porque ese método del ciclo de vida se ejecuta fuera del contexto de inyección. Otra solución válida es inyectar `DestroyRef` al crear el componente y pasar esa referencia explícitamente a `takeUntilDestroyed(this.destroyRef)`.

## Evidencias

La entrega documenta una búsqueda con una sola petición, la cancelación de peticiones anteriores, el mensaje sin resultados y una reproducción temporal de NG0203. El código final mantiene el contexto de inyección correcto.

1. Búsqueda con una sola petición: al escribir `yog`, la consulta GET responde 200 OK y devuelve Yoga y movilidad.

   ![Búsqueda de yog con una sola petición](evidencias/01-busqueda-una-peticion.png)

2. Cancelación de consultas: las peticiones de `b` y `bo` aparecen canceladas; la búsqueda final de `box` responde 200 OK y muestra Boxeo recreativo.

   ![Peticiones anteriores canceladas y búsqueda final completada](evidencias/02-peticiones-canceladas.png)

3. Sin resultados: la búsqueda de `zzzz` responde 200 OK con un arreglo vacío; el panel muestra cero clases y el mensaje correspondiente.

   ![Consulta correcta sin clases coincidentes](evidencias/03-sin-resultados.png)

4. Contexto de inyección: mover temporalmente `takeUntilDestroyed()` sin argumentos a `ngOnInit()` reproduce NG0203. Después de obtener la evidencia se restauró la suscripción en el constructor.

   ![Error NG0203 al llamar takeUntilDestroyed fuera del contexto de inyección](evidencias/04-error-ng0203.png)

## Verificación

La compilación del frontend y del backend terminó correctamente. La instalación de dependencias no reportó vulnerabilidades al preparar la práctica.

Se comprobaron el intervalo de 300 ms, la eliminación de espacios, la supresión de términos consecutivos repetidos y el cierre de la suscripción al destruir el componente. En el servicio se verificaron la cancelación de la consulta anterior, los filtros, la recuperación después de un error y la recarga del término actual.

La API devolvió ocho clases sin búsqueda, una para `yoga`, una para `box` y ninguna para `zzzz`, con el retardo de demostración activo. Las escrituras siguen rechazando peticiones sin token con estado 401. En el navegador se comprobaron la búsqueda, el mensaje sin resultados y el regreso al catálogo completo al vaciar el campo.

## Referencias

- Material de la sesión 23 y código completo proporcionados en clase.
- [RxJS: debounceTime](https://rxjs.dev/api/index/function/debounceTime).
- [RxJS: switchMap](https://rxjs.dev/api/index/function/switchMap).
- [Angular: takeUntilDestroyed](https://angular.dev/api/core/rxjs-interop/takeUntilDestroyed).
- [Angular: contexto de inyección](https://angular.dev/guide/di/dependency-injection-context).
