# Rescate · Ministerio de Dramas

Sitio estático en español para el evento **Rescate**. Está diseñado para GitHub Pages, Pages CMS y uso en móvil o escritorio.

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub.
2. Sube el contenido de esta carpeta como la raíz del repositorio, incluyendo `.pages.yml`.
3. En GitHub, abre **Settings → Pages**.
4. Selecciona **Deploy from a branch** y publica la rama `main` desde `/ (root)`.
5. Espera la publicación y abre la URL indicada por GitHub Pages.

Todas las páginas tienen `noindex`, y `robots.txt` bloquea la indexación.

## Instalar Pages CMS

1. Entra a [app.pagescms.org](https://app.pagescms.org) e inicia sesión con GitHub.
2. En **Open a project**, selecciona el propietario del repositorio.
3. Instala o autoriza la GitHub App de Pages CMS cuando la aplicación lo solicite.
4. Concede acceso únicamente al repositorio de Rescate.
5. Abre el proyecto. Pages CMS leerá el archivo `.pages.yml` de la rama publicada.

## Invitar al líder por correo

Una persona con acceso de escritura al repositorio puede:

1. Abrir el proyecto en Pages CMS.
2. Entrar a **Collaborators**.
3. Elegir **Invite collaborator**.
4. Escribir el correo del líder y enviar la invitación.
5. Pedirle que abra el enlace recibido e inicie sesión con el mismo correo.

El líder puede editar el contenido sin tener una cuenta de GitHub.

## Qué puede editar

- Portada: foto o video, título y subtítulo.
- Ensayos del lunes y miércoles.
- Lista ordenada de dramas.
- Participantes.
- Papeles, reparto y diálogos.
- Vestuario general y por drama.
- Videos de YouTube.

No cambies los IDs de dramas, papeles, participantes o bloques una vez que estén relacionados.

## Reiniciar un ciclo de cuatro meses

1. En Pages CMS, abre **Reparto del ciclo**.
2. Actualiza el campo `cycle`.
3. Vacía solamente `participantIds` en cada asignación.
4. No borres los papeles, IDs, dramas ni diálogos.

El archivo `data/reparto.json` es el único que debe limpiarse al comenzar otro evento.

## Agregar diálogos

Cada bloque tiene:

- `roleId`: ID fijo del papel, o vacío para una acotación.
- `text`: diálogo o acotación.

Dentro de una acotación, escribe un marcador como `{papel:heridas-guardia}`. El sitio sustituye el marcador con las personas asignadas a ese papel.

Los nombres se calculan desde Participantes. Si cambia el reparto, todas las intervenciones y acotaciones del papel cambian automáticamente.

Una persona puede tener varios papeles y un papel puede tener varias personas. El sitio numera los espacios genéricos en el orden de los papeles del drama, por ejemplo «Participante 1». Esos nombres genéricos no se guardan en JSON.

Cada papel tiene `personCount` para indicar cuántas personas necesita. En `data/reparto.json`, `participantIds` es una lista ordenada: la primera posición corresponde al primer espacio del papel, la segunda al segundo espacio, etc. Usa una cadena vacía cuando quieras conservar un espacio sin asignar.

Si falta una persona o ID, el espacio conserva su etiqueta genérica.

## Vestuario por drama

Cada entrada de vestuario tiene `appliesTo` y `description`. `appliesTo` puede ser el nombre exacto de un papel o un grupo como `Todos`, `Mujeres` o `Varones`. El CMS permite editar estas tarjetas.

## Ensayos

Las fechas y horas se comparan en `America/Chicago`. No dependas de la zona horaria del dispositivo.

Cuando un ensayo no tiene dramas, aparece «Aún no se ha publicado». Si su fecha y hora ya pasaron, aparece como realizado.

## Videos

- La portada acepta MP4, pero el archivo debe pesar **menos de 10 MB**.
- El video de portada debe estar sin sonido; el sitio lo reproduce sin volumen, en repetición y sin controles.
- Los videos de cada drama deben publicarse en YouTube y pegarse como URL en `data/dramas.json` o desde Pages CMS.
- YouTube es la opción recomendada para dramas porque evita aumentar el repositorio, reduce el tiempo de publicación y mantiene la reproducción adaptativa en móvil.
- Sube una foto de respaldo para dispositivos que no reproduzcan el video o tengan movimiento reducido.

## Probar localmente

```bash
npm test
npm run dev
```

Luego abre `http://127.0.0.1:4173`.

La prueba automática verifica que cambiar el reparto actualice todas las intervenciones, los marcadores, las asignaciones múltiples, los IDs repetidos y la zona horaria de los ensayos.
