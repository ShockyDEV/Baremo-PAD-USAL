FROM python:3.12-slim

# Non-root for safety
RUN groupadd --system app && useradd --system --gid app --home /app app

# Only runtime dependency: pypdf, for BOCYL PDF text extraction.
# Kept intentionally small (~500 KB) to keep the image minimal.
RUN pip install --no-cache-dir pypdf==5.1.0

WORKDIR /app
# El contexto de build es la raíz del repo: necesitamos el servidor y el sitio.
COPY --chown=app:app server/ /app/server/
COPY --chown=app:app docs/   /app/docs/

# Cache lives on a volume so it survives container restarts
RUN mkdir -p /app/cache && chown app:app /app/cache
ENV BAREMO_CACHE_DIR=/app/cache
ENV PORT=8000

USER app
EXPOSE 8000

HEALTHCHECK --interval=60s --timeout=5s --start-period=10s \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=3)" || exit 1

CMD ["python", "server/server.py"]
