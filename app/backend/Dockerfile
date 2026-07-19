FROM python:3.12-slim

WORKDIR /app

COPY . .

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libpq-dev ca-certificates build-essential\
    && rm -rf /var/lib/apt/lists/*

RUN mkdir -p /app/uploads/recognitions

RUN pip install .

EXPOSE 8000

# CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
CMD ["fastapi", "run", "--host", "0.0.0.0", "--port", "8000"]
