# syntax=docker/dockerfile:1
# Build context for this Dockerfile is ../python-agent (see docker-compose.yml)

FROM python:3.11-slim AS base
WORKDIR /app
ENV PYTHONUNBUFFERED=1

COPY pyproject.toml README.md ./
COPY src ./src
RUN pip install --no-cache-dir .

RUN useradd --system agent
USER agent

EXPOSE 8000
ENV AGENT_HOST=0.0.0.0
ENV AGENT_PORT=8000

CMD ["shopnow-agent-serve"]
