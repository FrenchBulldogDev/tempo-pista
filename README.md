<p align="center">
  <a href="https://tempo-pista.jl2525034.workers.dev/"><img src="docs/tempo.png" width="100%" alt="Tempo · Cronometraje de atletismo con dos celulares"></a>
</p>

<p align="center">
  <strong>Español</strong> · <a href="README.en.md">English</a>
</p>

<h1 align="center">Cronometrá tu carrera con dos celulares</h1>

<p align="center">
  Uno da la salida. El otro detecta cada cruce, toma una foto y comparte el tiempo.<br>
  Funciona desde el navegador, sin instalar una app ni crear una cuenta.
</p>

<p align="center">
  <a href="https://tempo-pista.jl2525034.workers.dev/"><strong>Abrir Tempo ↗</strong></a> &nbsp; · &nbsp;
  <a href="#en-la-pista">Cómo usarlo</a> &nbsp; · &nbsp;
  <a href="#publicar-tu-propia-copia">Publicar tu copia</a> &nbsp; · &nbsp;
  <a href="LICENSE">MIT</a>
</p>

<p align="center">
  <a href="https://deploy.workers.cloudflare.com/?url=https://github.com/FrenchBulldogDev/tempo-pista"><img src="https://deploy.workers.cloudflare.com/button" alt="Publicar Tempo en Cloudflare" height="38"></a>
</p>

## En la pista

<a href="https://tempo-pista.jl2525034.workers.dev/"><img align="right" width="116" src="docs/open.png" alt="QR para abrir Tempo en los dos celulares"></a>

**Escaneá el QR con ambos celulares** o abrí [Tempo](https://tempo-pista.jl2525034.workers.dev/) en los dos. Necesitan internet, pero pueden estar en redes distintas. Dejá la app visible y las pantallas desbloqueadas.

La primera vez vas a ver la interfaz en inglés. Tocá el **globo** de arriba y elegí **Español**. Cada celular recuerda su idioma.

<br clear="right">

| 1 · Salida | 2 · Meta | 3 · Resultados |
| :---: | :---: | :---: |
| ![Salida con código y prueba de sonido](docs/start-es.png) | ![Ajuste de la línea verde sobre una pista simulada](docs/finish-es.png) | ![Cuatro marcas de ejemplo en el historial](docs/times-es.png) |

<sub>Capturas de Tempo con una pista simulada y marcas de ejemplo. El código de la imagen ya venció.</sub>

1. **En Salida**, tocá **Crear sesión** y **Probar sonido**. Subí el volumen y compartí los seis caracteres con quien esté en Meta.
2. **En Meta**, tocá **Ingresar código**, escribí el código y activá la cámara. Fijá el celular al costado de la pista, en la prolongación de la línea de llegada y a la altura del torso.
3. **Ajustá la línea verde.** Arrastrá el centro para moverla y los extremos para inclinarla o acortarla. Cubrí el recorrido de los torsos y evitá el público. Dejá la línea libre un segundo y probá un cruce. Cuando veas *Cruce de prueba detectado*, tocá **Confirmar línea**.
4. **En Salida**, tocá **Iniciar carrera**. Vas a escuchar «Ready», «Set» y, después de una pausa aleatoria de entre uno y cinco segundos, un bip. El tiempo empieza con el bip.
5. **Después del último cruce**, verificá que las marcas aparezcan en ambos equipos y tocá **Finalizar carrera** en Salida. En **Historial** podés ver los tiempos. En el celular de Meta también podés abrir y descargar las fotos.

Podés iniciar otra carrera con el mismo enlace. Si preferís tomar tiempos a mano, elegí **Usar solo registro manual** en Meta.

## Publicar tu propia copia

Si solo querés entrenar, usá [la app publicada](https://tempo-pista.jl2525034.workers.dev/). Estos pasos son para tener una dirección propia, por ejemplo la de tu club.

### Opción 1 · Desde el navegador

Necesitás una cuenta de [GitHub](https://github.com/signup) y otra de [Cloudflare](https://dash.cloudflare.com/sign-up).

[![Publicar en Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/FrenchBulldogDev/tempo-pista)

1. Tocá **Deploy to Cloudflare**. Iniciá sesión en Cloudflare y elegí la cuenta que va a alojar la app.
2. Conectá tu GitHub cuando te lo pida y elegí dónde guardar la copia del proyecto.
3. Elegí un nombre disponible, por ejemplo `tempo-mi-club`. Si te pide crear un subdominio `workers.dev`, seguí las indicaciones de Cloudflare.
4. Conservá la configuración del proyecto y confirmá el despliegue. Cloudflare prepara el servidor y la sala que conecta los teléfonos a partir de [wrangler.jsonc](wrangler.jsonc). No hay claves de la app que completar.
5. Cuando termine, abrí el enlace HTTPS del Worker. Se verá parecido a `https://tempo-mi-club.tu-cuenta.workers.dev`. **Compartí esa misma dirección con ambos celulares.**

[Guía oficial del botón de Cloudflare](https://developers.cloudflare.com/workers/platform/deploy-buttons/)

### Opción 2 · Desde tu computadora

Instalá [Node.js 24 con npm](https://nodejs.org/) y [Git](https://git-scm.com/downloads). Abrí una terminal en la carpeta donde querés descargar el proyecto y ejecutá una línea por vez.

```sh
git clone https://github.com/FrenchBulldogDev/tempo-pista.git
cd tempo-pista
npm ci
npx wrangler login
```

Aceptá el acceso en el navegador y volvé a la terminal. En [wrangler.jsonc](wrangler.jsonc), cambiá el primer campo `name` si querés otro nombre o ya tenés un Worker llamado `tempo-pista`. Dejá el resto igual. Para publicar, ejecutá

```sh
npm run deploy
```

Al finalizar, la terminal te muestra la dirección HTTPS. Para publicar cambios desde esta misma carpeta, repetí `npm run deploy`.

> **Comprobá el enlace.** Abrí tu URL en dos celulares, creá una sesión en uno e ingresá el código en el otro. Elegí registro manual para probar sin cámara. Cuando se habilite **Iniciar carrera**, hacé una salida y marcá una llegada. El tiempo debe coincidir en los dos equipos.

## Si algo falla

| Qué pasa | Qué probar |
| --- | --- |
| La cámara no abre | Usá el enlace HTTPS y permití el acceso a la cámara desde el navegador. Cerrá otras apps que estén usándola. |
| El botón de salida sigue gris | Confirmá la línea en Meta o elegí registro manual. Esperá a que los relojes se sincronicen. |
| Se pierden cruces o aparecen marcas de más | Empezá en **Media**. Subí a **Alta** si los corredores pasan lejos. Bajá a **Baja** si las sombras producen falsas llegadas. |
| La web abre, pero no conecta | Verificá que ambos equipos estén en la misma dirección y que hayas desplegado el proyecto completo. GitHub Pages o subir solo `public/` deja afuera el servidor de enlace. |
| Se interrumpió la conexión | Mantené ambas pantallas abiertas. Esperá que las marcas pendientes lleguen a Salida antes de finalizar. |

## Precisión y privacidad

- Usá Tempo para **entrenamientos**. El cronómetro muestra centésimas. El audio, la cámara y la red pueden introducir error. Evitá los parlantes Bluetooth si querés reducir el retardo.
- La cámara detecta movimiento sobre la línea. Dos corredores superpuestos o separados por menos de 240 ms pueden generar una sola marca.
- El video se procesa en Meta. **Las fotos quedan en ese navegador** y los tiempos se guardan en ambos equipos. Descargá las fotos antes de borrar los datos del sitio.
- Cada código admite dos equipos durante un máximo de cuatro horas y hasta 500 llegadas por carrera. El servidor guarda temporalmente las claves de reconexión y la última carrera. Salir desde el teléfono de Salida o dejar vencer la sesión elimina ese estado.

<details>
<summary><strong>Desarrollo y pruebas</strong></summary>

Después de `npm ci`, ejecutá `npm run dev`. Abrí [localhost:8787](http://localhost:8787/) en dos pestañas. Para probar con dos celulares usá el sitio HTTPS.

- `npm test` comprueba la sincronización, la detección, la geometría de la línea y los idiomas.
- `npm run test:e2e` prueba el flujo completo con Playwright y una cámara simulada. Usa Edge en Windows. En otros sistemas instalá Chromium con `npx playwright install chromium`. Para probar tu sitio publicado, definí la variable `TEMPO_URL` con tu URL.
- [public/](public/) contiene la interfaz. [server/worker.js](server/worker.js) gestiona las conexiones WebSocket en un Durable Object por código. Meta estima el desfase entre los dos relojes y resta el instante del bip a la hora corregida del cruce.

</details>

## Créditos

**Autor original · Joaquín ([@FrenchBulldogDev](https://github.com/FrenchBulldogDev))**

El código de Tempo se distribuye con la [licencia MIT](LICENSE). Conservá el aviso de autoría y la licencia al compartirlo.

La tipografía Geist tiene su [propia licencia](public/geist-license.txt). Las voces «Ready» y «Set» se generaron con síntesis de voz de Windows. La [ilustración](ILUSTRACIONES.md) se creó con ImageGen.

[Informar un problema](https://github.com/FrenchBulldogDev/tempo-pista/issues/new) · [Abrir Tempo](https://tempo-pista.jl2525034.workers.dev/)
