FROM python:3.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN python -m pip install --no-cache-dir -r requirements.txt
COPY manage.py preparar_banco.py ./
COPY config config
COPY finance finance
USER 10001
# O servidor só começa a aceitar requisições se todas as migrações passarem.
CMD ["sh", "-ec", "python preparar_banco.py && python manage.py migrate --noinput && exec python manage.py runserver ${API_BIND:-0.0.0.0}:8000 --noreload"]
