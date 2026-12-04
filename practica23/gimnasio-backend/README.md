# API del gimnasio — Práctica 23

Backend de NestJS y Prisma reutilizado de la práctica 22. La consulta pública `GET /clases?q=yoga` filtra por nombre; crear, editar y eliminar requieren un token de administrador.

La base de datos de esta práctica es `gimnasio_practica23`. `RETARDO_MS=1500` permite observar las peticiones canceladas del buscador. Es un retardo artificial y puede desactivarse con `RETARDO_MS=0`; su cambio requiere reiniciar el proceso.

Las instrucciones de instalación, ejecución y explicación de RxJS están en el [README de la práctica](../README.md).
