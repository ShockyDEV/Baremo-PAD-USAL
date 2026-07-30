<div align="center">

<img src="docs/assets/usal-horizontal.png" alt="Universidad de Salamanca" width="380">

# Baremo PAD · Universidad de Salamanca

**Calculadora de autoevaluación del Baremo de Profesor Ayudante Doctor (PAD)**
con sincronización automática del catálogo oficial de áreas desde el BOCYL.

![Python](https://img.shields.io/badge/python-3.12%2B-3776AB?logo=python&logoColor=white)
![JavaScript](https://img.shields.io/badge/frontend-vanilla%20JS-F7DF1E?logo=javascript&logoColor=black)
![Docker](https://img.shields.io/badge/docker-ready-2496ED?logo=docker&logoColor=white)
![Apache](https://img.shields.io/badge/apache-reverse%20proxy-D22128?logo=apache&logoColor=white)
![Baremo](https://img.shields.io/badge/baremo-mod.%2018--12--2025-9D1B33)
![Status](https://img.shields.io/badge/status-en%20producci%C3%B3n-1F7A1F)
![Offline](https://img.shields.io/badge/offline--first-yes-blueviolet)

</div>

---

## Tabla de contenidos

- [Demo](#demo)
- [Arquitectura](#arquitectura)
- [Inicio rápido](#inicio-rápido)
- [Estructura del baremo](#estructura-del-baremo)
- [API](#api)
- [Atajos de teclado](#atajos-de-teclado)
- [Configuración](#configuración)
- [Despliegue en producción](#despliegue-en-producción)
- [Cómo se descubre el catálogo](#cómo-se-descubre-el-catálogo)
- [Privacidad](#privacidad)
- [Aviso legal](#aviso-legal)

---

## Demo

Recorrido visual por la app — cada paso es expandible, pulsa para abrir.

<details>
<summary><b>1. Selección de área</b> — rama de conocimiento (cinco ramas, 174 áreas oficiales del BOCYL)</summary>

<br>

<img src="docs/uploads/demo/01-welcome.png" alt="Pantalla de bienvenida con selector de rama de conocimiento" width="900">

<sub>Paso 1 del flujo. Cada tarjeta muestra el conteo real de departamentos y áreas que cuelgan de esa rama.</sub>

</details>

<details>
<summary><b>2. Departamento + convocatorias en vivo</b> — listado filtrable y panel con las plazas PAD abiertas en USAL ahora mismo</summary>

<br>

<img src="docs/uploads/demo/02-departamento.png" alt="Selector de departamento con panel de convocatorias abiertas en USAL" width="900">

<sub>El panel inferior trae las convocatorias <code>20XXDLDMD###</code> directamente del nodo oficial <code>usal.es/node/26003</code>, con fecha y enlace al BOCYL.</sub>

</details>

<details>
<summary><b>3. Área de conocimiento</b> — paso final del selector, áreas del departamento elegido con estado de convocatoria</summary>

<br>

<img src="docs/uploads/demo/03-area.png" alt="Selector de área de conocimiento dentro del departamento Geología" width="900">

<sub>Las áreas con convocatoria activa se marcan visualmente; las que no, llevan la etiqueta <code>SIN CONVOCATORIA RECIENTE</code>.</sub>

</details>

<details>
<summary><b>4. Vista principal</b> — apartados I–VI con puntuación total y umbrales (Apto / Competitivo / Excelente / Máximo)</summary>

<br>

<img src="docs/uploads/demo/04-overview.png" alt="Vista principal de la app con puntuación total y umbrales" width="900">

<sub>El sidebar derecho recalcula la puntuación total en directo y marca el umbral alcanzado. La distribución por apartado se muestra como barras al final.</sub>

</details>

<details>
<summary><b>5. Méritos dentro de un subapartado</b> — cada entrada lleva descripción, notas, puntos y fecha relativa</summary>

<br>

<img src="docs/uploads/demo/05-meritos.png" alt="Listado de méritos dentro del subapartado 1.2 Contratos de investigación" width="900">

<sub>Los méritos se reordenan, editan y borran con confirmación. La fecha relativa (<em>hace 1 min</em>) ayuda a auditar cuándo añadiste cada uno.</sub>

</details>

<details>
<summary><b>6. Formulario con plantilla</b> — chips de presets con la puntuación oficial pre-rellenada</summary>

<br>

<img src="docs/uploads/pasted-1776979336277-0.png" alt="Formulario de mérito con plantilla en Apartado V" width="700">

<sub>Apartado V — Actividad profesional. Las plantillas (<em>Año máximo / Medio año</em>) inyectan puntuación y etiqueta correctas; el campo de descripción y las notas son libres.</sub>

</details>

<details>
<summary><b>7. Modo oscuro</b> — tecla <code>D</code>, también con detección automática del sistema</summary>

<br>

<img src="docs/uploads/demo/06-dark.png" alt="Vista principal en modo oscuro" width="900">

<sub>Tokens de color extraídos del manual de identidad corporativa USAL. Persiste en <code>localStorage</code>.</sub>

</details>

<details>
<summary><b>8. Exportación</b> — JSON (importable), CSV (Excel), PDF (impresión con estilo dedicado)</summary>

<br>

<img src="docs/uploads/demo/07-export.png" alt="Menú de exportación con opciones JSON, CSV y PDF" width="900">

<sub>El JSON guarda el estado completo y se puede re-importar más tarde. El CSV abre directo en Excel; el PDF usa <code>window.print()</code> con CSS específico de impresión.</sub>

</details>

---

## Arquitectura

```
Baremo-PAD-USAL/
├── docs/                     ← sitio estático (raíz de GitHub Pages)
│   ├── index.html · app.js · usal-tokens.css · assets/
│   ├── data/                 ← catálogo horneado, se versiona
│   │   ├── catalog.json      ← 175 áreas · 59 departamentos
│   │   └── live.json         ← convocatorias PAD abiertas
│   └── plazas.json           ← último recurso si falla todo
├── server/                   ← scraper + servidor de desarrollo
│   ├── server.py · Dockerfile · docker-compose.yml
└── .github/workflows/actualizar-catalogo.yml   ← cron semanal
```

**El backend no hace falta en producción.** Su único cometido es producir un JSON,
y eso lo puede hornear GitHub Actions una vez por semana. La app busca los datos en
tres sitios, en orden de frescura:

```mermaid
flowchart LR
    app([Navegador]) --> a1{api/plazas/catalog}
    a1 -- hay backend --> dev[server.py<br/>scraping en vivo]
    a1 -- 404 --> a2{data/catalog.json}
    a2 -- publicado --> pages[GitHub Pages<br/>horneado semanal]
    a2 -- 404 --> a3[plazas.json<br/>respaldo mínimo]

    cron[GitHub Actions<br/>lunes 05:00 UTC] --> scraper[server.py --build-catalog]
    scraper --> bocyl[(BOCYL · PDFs)]
    scraper --> usal[(usal.es)]
    scraper --> pages
```

Así el sitio publicado tiene exactamente los mismos datos que el servidor local, sin
servidor ninguno. Para desplegar con backend en vivo (Apache + Docker) sigue valiendo
todo lo de más abajo: una sola imagen `python:3.12-slim` + `pypdf 5.1.0`.

### Publicar en GitHub Pages

En *Settings → Pages*, elegir **Deploy from a branch**, rama `main` y carpeta **`/docs`**.
El catálogo se refresca solo cada lunes; también se puede lanzar a mano desde la pestaña
*Actions* → *Actualizar catálogo* → *Run workflow*.

Para regenerarlo en local:

```bash
python server/server.py --build-catalog
```

---

## Inicio rápido

<details>
<summary><b>Desarrollo local</b> — un único proceso Python, sin dependencias JS</summary>

```bash
pip install pypdf==5.1.0
python server/server.py 8000
# http://localhost:8000
```

Comprueba que el servidor está vivo:

```bash
curl http://localhost:8000/api/health
# {"ok": true, "time": 1761735000.0}
```

</details>

<details>
<summary><b>Docker (modo producción local)</b></summary>

```bash
docker compose -f server/docker-compose.yml up -d --build
docker compose -f server/docker-compose.yml logs -f baremo
```

El contenedor escucha solo en `127.0.0.1:8000` por defecto (Apache va delante con TLS).
Para exponer el puerto directamente sin Apache, edita `server/docker-compose.yml` y cambia
`"127.0.0.1:8000:8000"` por `"8000:8000"`.

</details>

<details>
<summary><b>Sin servidor (offline puro)</b></summary>

Abre `docs/index.html` directamente en el navegador. La app sigue funcionando
con `plazas.json` empaquetado como fallback. Se pierde la actualización en vivo del catálogo
y el panel de convocatorias abiertas, pero la calculadora del baremo es 100% operativa.

</details>

---

## Estructura del baremo

Modificación 18-12-2025 vigente. Total = **46 puntos**.

| # | Apartado | Máx | Subapartados |
|:---:|:----------|----:|:--------------|
| **I** | Formación académica e investigadora | 13 | 1.1 Expediente · 1.2 Contratos predoc/postdoc |
| **II** | Docencia | 11 | 2.1 Experiencia · 2.2 REA/MOOC · 2.3 Calidad · 2.4 Innovación · 2.5 Tutorización |
| **III** | Investigación | 11 | 3.1 Proyectos · 3.2 Publicaciones · 3.3 Congresos · 3.4 Sexenios · 3.5 Estancias |
| **IV** | Liderazgo | 1 | 4.1 Dirección · 4.2 Tesis · 4.3 Cargos · 4.4 Órganos · 4.5 Premios |
| **V** | Actividad profesional | 2 | 5.1 Experiencia profesional fuera de la academia |
| **VI** | Méritos preferentes | 8 | 6.1 PDI público previo · 6.3 Acreditación ANECA |

> Cada subapartado trae plantillas pre-rellenadas con la puntuación oficial. La clasificación
> A/B/C/D de publicaciones (3.2) la determina la comisión específica de cada plaza.

---

## API

Todos los endpoints son `GET`, devuelven JSON, con `Cache-Control: no-store` y `Access-Control-Allow-Origin: *`.

| Endpoint | Descripción | Cache |
|:----------|:-------------|:-------|
| `/api/plazas/catalog` | Catálogo completo (rama → departamento → área) construido desde BOCYL | 7 días |
| `/api/plazas/live` | Convocatorias PAD abiertas (scraping `usal.es/node/26003`) | 7 días |
| `/api/plazas/match` | Mezcla `live` + `plazas.json` por nombre de área (matching aproximado) | en memoria |
| `/api/health` | `{ "ok": true, "time": <epoch> }` | — |

Para forzar refresco saltándose la cache: `?force=1` (también acepta `?refresh=1` en `live`).

```bash
curl "http://localhost:8000/api/plazas/catalog?force=1" | jq '.ramas | length'
```

---

## Atajos de teclado

Funcionan en cualquier vista (excepto si estás escribiendo en un campo de texto).

| Tecla | Acción |
|:----:|:--------|
| `B` | Cambiar área (volver al selector rama → departamento → área) |
| `D` | Alternar tema claro / oscuro |
| `S` | Compartir enlace (estado completo codificado en la URL) |
| `P` | Imprimir / exportar PDF |
| `E` | Expandir todos los apartados |
| `C` | Colapsar todos los apartados |
| `?` | Mostrar ayuda |
| `Esc` | Cerrar diálogo o formulario abierto |

Además, **Exportar** ofrece JSON (estado completo), CSV (Excel) y PDF (impresión con
estilo dedicado).

---

## Configuración

Variables de entorno reconocidas por `server.py`:

| Variable | Default | Descripción |
|:----------|:---------|:-------------|
| `PORT` | `8000` | Puerto HTTP del servidor Python |
| `BAREMO_CACHE_DIR` | dir del script | Directorio para `.plazas_cache.json` y PDFs cacheados (volumen Docker) |

Constantes editables en código (`server/server.py`):

| Constante | Valor | Notas |
|:----------|:------|:------|
| `CACHE_TTL` | 7 días | Refresco semanal del catálogo y de convocatorias abiertas |
| `PDF_CACHE_TTL` | 365 días | Los PDFs del BOCYL son inmutables una vez publicados |
| `USAL_CONCURSOS_URL` | `https://www.usal.es/node/26003` | Listado oficial de concursos PDI |
| `USAL_RAMAS_URL` | `https://usal.es/dptos-orden-ramas` | Agrupamiento rama → departamento |

---

## Despliegue en producción

<details>
<summary><b>Apache vhost + certbot (HTTPS)</b></summary>

```apache
<VirtualHost *:80>
    ServerName baremo-pad.tudominio.es
    ProxyPreserveHost On
    ProxyPass        / http://127.0.0.1:8000/
    ProxyPassReverse / http://127.0.0.1:8000/
</VirtualHost>
```

```bash
rsync -av --delete --exclude .git ./ user@servidor:/srv/baremo/
ssh user@servidor "cd /srv/baremo && docker compose up -d --build"
sudo certbot --apache -d baremo-pad.tudominio.es
```

</details>

<details>
<summary><b>Healthcheck Docker</b></summary>

`Dockerfile` ya define un healthcheck que comprueba `/api/health` cada 60 s:

```dockerfile
HEALTHCHECK --interval=60s --timeout=5s --start-period=10s \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=3)" || exit 1
```

`docker compose ps` muestra `(healthy)` cuando el endpoint responde.

</details>

<details>
<summary><b>Persistencia y purga de cache</b></summary>

El volumen `baremo-cache` mantiene `.plazas_cache.json` entre reinicios del contenedor.
Para purgar la cache y forzar un re-scraping completo:

```bash
docker compose down -v        # -v elimina el volumen
docker compose up -d --build
```

Sin Docker, simplemente borra `server/.plazas_cache.json` y reinicia.

</details>

<details>
<summary><b>Hardening (no-root, mínima superficie)</b></summary>

- Imagen base: `python:3.12-slim` (sin `apt` extras).
- Usuario no-root: `app:app` (system user/group, sin shell ni home propio).
- Una única dependencia Python (`pypdf`), sin compiladores ni cabeceras nativas.
- Bind a loopback en `docker-compose.yml`: el contenedor no es accesible desde fuera del host
  salvo a través de Apache.

</details>

---

## Cómo se descubre el catálogo

Cero datos hardcodeados. Si la USAL añade un departamento, renombra un área o el BOCYL
publica una nueva plaza, el catálogo se reconstruye solo en el siguiente refresco semanal.

```mermaid
sequenceDiagram
    autonumber
    participant App
    participant Server as server.py
    participant USAL as usal.es
    participant BOCYL

    App->>Server: GET /api/plazas/catalog
    Server->>Server: cache hit? (TTL 7d)
    alt cache válido
        Server-->>App: catálogo cacheado + cachedAt
    else cache caducado o ?force=1
        Server->>USAL: GET /node/26003
        USAL-->>Server: HTML con sección PAD
        Server->>Server: aislar bloque PAD · regex 20XXDLDMD###
        loop por cada PDF del BOCYL enlazado
            Server->>BOCYL: GET PDF
            BOCYL-->>Server: bytes
            Server->>Server: pypdf · extraer PLAZA / Código G###/DB#### / ÁREA / DEPARTAMENTO
        end
        Server->>USAL: GET /dptos-orden-ramas
        USAL-->>Server: agrupamiento rama → departamento
        Server->>Server: build_catalog_from_bocyl()
        Server->>Server: persist .plazas_cache.json
        Server-->>App: catálogo recién construido
    end
```

El parser tolera erratas habituales del BOCYL (espaciado irregular, saltos de línea dentro
de nombres, acentos rotos). Los PDFs se cachean en disco un año por defecto, ya que son
inmutables una vez publicados.

---

## Privacidad

Todos los datos del baremo (méritos añadidos, puntuación, descripciones, notas) se guardan
**únicamente en `localStorage` del navegador del usuario**. El servidor no recibe nada
relacionado con la autoevaluación; solo expone scraping de páginas oficiales públicas.

Compartir un enlace (`S`) codifica el estado en el fragmento (`#`) de la URL. El fragmento
**nunca se envía al servidor** según el estándar HTTP, así que un enlace compartido no
expone datos a la USAL ni a ningún proxy intermedio.

---

## Aviso legal

Herramienta orientativa. **No sustituye a la solicitud oficial.** La presentación efectiva
del baremo y sus méritos debe realizarse por los cauces que determine cada convocatoria
de la Universidad de Salamanca.

Fuentes oficiales:

- [Concursos PAD · usal.es/node/26003](https://www.usal.es/node/26003)
- [Departamentos por rama · usal.es/dptos-orden-ramas](https://usal.es/dptos-orden-ramas)
- [BOCYL · bocyl.jcyl.es](https://bocyl.jcyl.es)
