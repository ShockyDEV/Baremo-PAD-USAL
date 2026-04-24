# Web de Baremación PAD · Universidad de Salamanca

Calculadora de autoevaluación para el **Baremo de Profesor Ayudante Doctor (PAD)** de la
Universidad de Salamanca, con sincronización automática del catálogo oficial de áreas
desde el BOCYL.

## Stack

- **Frontend:** HTML + CSS + JavaScript vanilla (sin build, sin dependencias JS).
- **Backend:** servidor Python (stdlib + `pypdf`) que sirve los ficheros estáticos y
  expone una API mínima de scraping para refrescar los datos oficiales.
- **Despliegue:** Docker + Apache como reverse-proxy + certbot para HTTPS.

## Arquitectura

```
Browser  →  Apache (TLS)  →  Docker container (python server.py)
                                    │
                                    ├─ sirve HTML/JS/CSS
                                    └─ API:
                                       /api/plazas/catalog  — catálogo completo (semanal)
                                       /api/plazas/live     — convocatorias abiertas
                                       /api/plazas/match    — matching aproximado
                                       /api/health
```

El catálogo de áreas se **descubre automáticamente** parseando los PDFs oficiales del
BOCYL (cada PDF contiene `PLAZA: … Código: G###/DB#### · ÁREA: … · DEPARTAMENTO: …`).
El agrupamiento `rama → departamento` viene de `usal.es/dptos-orden-ramas`. Nada
hardcodeado, cero mantenimiento manual.

Cache semanal en disco (`.plazas_cache.json`). PDFs cacheados un año (son inmutables).

## Desarrollo local

Requiere Python 3.12+ y `pypdf`:

```bash
pip install pypdf
cd "WEB BAREMO PLAZAS"
python server.py 8000
# abrir http://localhost:8000
```

## Despliegue (Docker + Apache)

```bash
# En la máquina local
rsync -av --delete "WEB BAREMO PLAZAS/" user@servidor:/srv/baremo/

# En el servidor
cd /srv/baremo
docker compose up -d --build
```

Apache vhost mínimo:

```apache
<VirtualHost *:80>
    ServerName baremo-pad.tudominio.es
    ProxyPreserveHost On
    ProxyPass        / http://127.0.0.1:8000/
    ProxyPassReverse / http://127.0.0.1:8000/
</VirtualHost>
```

HTTPS con certbot:

```bash
sudo certbot --apache -d baremo-pad.tudominio.es
```

## Características

- **Baremo completo** (Apartados I–VI, modificación 18/12/2025): formación, docencia,
  investigación, liderazgo, actividad profesional, méritos preferentes.
- **Tres niveles de selección:** rama → departamento → área.
- **Catálogo en vivo** desde el BOCYL, con panel de convocatorias abiertas y filtro por
  palabra clave.
- **Exportación** a JSON, CSV (Excel) y PDF (vía impresión con estilo específico).
- **Compartir enlace:** estado completo codificado en la URL.
- **Modo oscuro** + detección automática del sistema.
- **Atajos de teclado:** `B` cambiar área, `D` tema, `S` compartir, `P` imprimir,
  `E`/`C` expandir/colapsar todo, `?` ayuda.
- **Accesibilidad:** ARIA, navegación por teclado, estados de foco visibles.
- **Offline-first:** si el servidor no está disponible, la app sigue funcionando con el
  `plazas.json` estático como fallback.

## Aviso

Herramienta orientativa. **No sustituye a la solicitud oficial**; la presentación
efectiva debe realizarse por los cauces que determine cada convocatoria. Los datos
se guardan únicamente en el navegador del usuario.
