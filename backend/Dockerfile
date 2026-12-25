FROM python:3.12-slim

ARG INSTALL_TORCH=false

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

COPY requirements.txt ./
RUN pip install --upgrade pip && \
    pip install -r requirements.txt && \
    if [ "$INSTALL_TORCH" = "true" ]; then \
      pip install torch --index-url https://download.pytorch.org/whl/cpu && \
      pip install "pandas>=2.0" "scipy>=1.10"; \
    fi

COPY . .

RUN addgroup --system argon && \
    adduser --system --ingroup argon argon && \
    mkdir -p /app/storage/pronosticos /app/data /app/models && \
    chown -R argon:argon /app

USER argon

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/salud', timeout=3)"

CMD ["uvicorn", "argon_api.main:app", "--host", "0.0.0.0", "--port", "8000"]
