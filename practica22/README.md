# Práctica 22 — Guardar, iniciar sesión y editar clases

En esta práctica conecté el formulario del panel con la API para crear, editar y eliminar clases. El acceso al panel requiere una cuenta de administrador. La sesión comparte el usuario y el token mediante signals, y los interceptores agregan la autorización y manejan las respuestas 401.

## Ejecución

La carpeta incluye [gimnasio-admin](gimnasio-admin/) y [gimnasio-backend](gimnasio-backend/). Requiere MySQL 8 y Node.js compatible con Angular 22.

La base de datos local se prepara en Workbench con la siguiente consulta.

```sql
CREATE DATABASE IF NOT EXISTS gimnasio_practica22
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

En el backend, `.env.ejemplo` contiene la configuración de referencia. `.env` debe usar las credenciales locales de MySQL y un valor propio para `JWT_SECRET`.

```powershell
cd gimnasio-backend
npm ci
Copy-Item .env.ejemplo .env
# Completar las variables locales antes de continuar.
npm run prisma:generate
npx prisma migrate deploy
npm run prisma:seed
npm run start:dev
```

La API se sirve en `http://localhost:3000`. La carga de ejemplos conserva los registros existentes al repetirse.

En otra terminal, desde la carpeta de la práctica:

```powershell
cd gimnasio-admin
npm ci
npm start
```

El panel se abre en `http://localhost:4200`. Las cuentas de laboratorio usan la contraseña `gimnasio2026`. `admin@itson.mx` tiene acceso al panel y `karla@itson.mx` permite comprobar el rechazo de una cuenta de miembro.

## Crear, editar y eliminar

`ClasesApi` concentra las peticiones HTTP. El formulario obtiene los datos con `getRawValue()` y ejecuta la operación mediante una suscripción. Durante la petición, los botones quedan deshabilitados. Al finalizar, se recarga el catálogo y se navega a `/clases`.

Las rutas `/clases/nueva` y `/clases/:id/editar` cargan el mismo formulario con `loadComponent`. Al editar, `withComponentInputBinding()` entrega el parámetro `id` al input del componente y `patchValue()` completa los controles. La eliminación solicita confirmación.

### Si el formulario ya valida, ¿por qué también valida el servidor?

Las validaciones del navegador ayudan a corregir los campos antes de enviar. Una petición también puede venir de otra aplicación, de curl o de un navegador modificado. Por eso el DTO del backend revisa nuevamente los datos y responde 400 con sus mensajes cuando no cumplen las reglas. El formulario presenta esos mensajes en `erroresServidor`.

### ¿Por qué httpResource para leer y HttpClient para cambiar datos?

`httpResource` representa una consulta como un estado reactivo con valor, carga y error. Se vuelve a consultar al cambiar sus dependencias o llamar a `reload()`. Las operaciones POST, PATCH y DELETE corresponden a acciones explícitas del usuario, por lo que el servicio las expone con `HttpClient` y el componente decide cuándo ejecutarlas.

### ¿Qué pasa si se olvida subscribe()?

Los métodos de `HttpClient` devuelven Observables fríos. Crear el Observable prepara la petición y suscribirse la ejecuta. Si no se suscribe ningún consumidor, la petición no sale. En el login, `firstValueFrom()` realiza esa suscripción y convierte la primera respuesta en una promesa.

## Sesión, interceptores y rutas protegidas

`Sesion` guarda el token y el usuario en signals y restaura la sesión desde `localStorage`. `soloAdmin` permite entrar al panel cuando el usuario es administrador. El backend comprueba el token y el rol en cada operación de escritura.

`conToken` clona las peticiones a esta API para agregar `Authorization: Bearer …`. `alFallar` limpia la sesión y navega al login cuando una petición protegida responde 401. Un error de credenciales del propio login se presenta en ese formulario.

### Equivalencias con React

Las rutas `children` corresponden a rutas anidadas de React Router, renderizadas dentro de `Outlet`. El interceptor corresponde a los interceptores de Axios usados en las prácticas anteriores. El guardia corresponde a una ruta protegida que permite el acceso o redirige al login.

### ¿Cuándo se ejecuta el guardia y por qué salir() navega al login?

`canActivate` se comprueba cuando el router intenta activar la ruta. Cambiar un signal de la sesión no provoca otra activación. Por eso el botón Salir navega al login. Si hay cambios pendientes, la guarda de salida puede cancelar esa navegación y la sesión se conserva. Cuando el router acepta la salida, se limpia la sesión.

## El mismo formulario para dos operaciones

### ¿Cómo decide entre POST y PATCH?

El input `id` viene de la URL. Sin ID se llama a `crear()` y se envía POST. Con ID se carga esa clase y se llama a `actualizar()` para enviar PATCH. Ambas operaciones comparten validaciones, presentación de errores y el regreso al catálogo.

### ¿Por qué no se observa el formulario directamente con computed()?

`computed()` registra los signals que lee. Las propiedades públicas del formulario, como `valid` o `dirty`, se consultan como propiedades y no se usan como signals de la aplicación. Un cálculo basado únicamente en ellas puede quedarse con un resultado guardado. Se puede usar un getter para consultarlas al renderizar, o convertir `statusChanges` o `valueChanges` con `toSignal()`.

### Diferencia entre canActivate y canDeactivate

`canActivate` decide si una ruta puede activarse. `canDeactivate` consulta al componente antes de abandonar la página. En el formulario, `puedeSalir()` permite continuar si se guardó la operación o no hay cambios. En los demás casos se solicita confirmación. Mientras hay una escritura en curso se espera su respuesta.

La guarda del router cubre la navegación interna. Recargar, cerrar la pestaña o cerrar el navegador requiere manejar `beforeunload`. También tiene sentido confirmar una eliminación por separado, ya que es una acción distinta de abandonar el formulario.

## Verificación

### Evidencias

1. POST sin token: la API rechaza la escritura con 401 Unauthorized.

   ![POST sin token con respuesta 401](evidencias/01-post-sin-token-401.png)

2. Cuenta de miembro: el panel rechaza el acceso administrativo.

   ![Cuenta de miembro rechazada en el login](evidencias/02-login-miembro-rechazado.png)

3. Validación del servidor: al retirar temporalmente las validaciones de nombre y duración del cliente, la API responde 400 y el formulario muestra sus mensajes. Después de la prueba se restauraron las validaciones del cliente.

   ![Mensajes de validación del servidor y respuesta 400](evidencias/03-validacion-servidor-400.png)

4. Creación autenticada: POST responde 201 Created y la petición incluye el encabezado Authorization con el esquema Bearer.

   ![Clase creada mediante POST autenticado con respuesta 201](evidencias/04-creacion-autorizada-201.png)

5. Edición: PATCH actualiza la clase existente y responde 200 OK. El catálogo muestra el nombre editado y la duración de 55 minutos.

   ![Clase actualizada mediante PATCH con respuesta 200](evidencias/05-edicion-patch-200.png)

6. Eliminación: DELETE responde 200 OK y el catálogo vuelve a mostrar las ocho clases iniciales.

   ![Eliminación mediante DELETE con respuesta 200 y catálogo de ocho clases](evidencias/06-eliminacion-delete-200.png)

7. Cambios pendientes: `canDeactivate` solicita confirmación antes de abandonar el formulario modificado. Al cancelar el diálogo, se mantiene el nombre escrito.

   ![Confirmación al salir con cambios sin guardar](evidencias/07-cambios-sin-guardar.png)

### Comprobaciones

La compilación de producción del frontend y del backend terminó correctamente. La auditoría de dependencias no reportó vulnerabilidades al preparar la práctica.

Se comprobó el POST público temporal del ejercicio y después se restauró `@Roles(Rol.admin)`. Sin token, la escritura responde 401; con una cuenta de miembro, responde 403. Con administrador se verificaron los mensajes de validación 400, la creación 201, la actualización 200 y la eliminación 200.

En Angular se verificaron el rechazo de la cuenta de miembro, el alta, la precarga para editar, la actualización del catálogo y la confirmación por cambios pendientes. Cancelar la salida conserva el formulario y la sesión. Las clases temporales de las pruebas se retiraron y quedaron las ocho clases iniciales.
