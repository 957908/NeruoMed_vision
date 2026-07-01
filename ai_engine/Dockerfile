FROM python:3.9-slim

WORKDIR /app

# Install system dependencies (build tools, pg tools, and OpenCV libraries)
RUN apt-get update && apt-get install -y \
    build-essential \
    libpq-dev \
    libgl1-mesa-glx \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Install requirements
COPY ai_engine/requirements.txt ./ai_engine_requirements.txt
RUN pip install --no-cache-dir -r ./ai_engine_requirements.txt

# Copy everything
COPY . .

# Set pythonpath to allow imports from backend and ai_engine
ENV PYTHONPATH=/app

CMD ["celery", "-A", "backend.app.core.celery_app", "worker", "--loglevel=info", "-P", "solo"]
