# EngineRoom 🛠️

> A production-simulation debugging lab, intentionally built to learn, Observability, DevOps , ci/cd , github actions, and the LGTM stack.

## About This Project

This repository serves as a sandbox for learning  **infrastructure, observability, and debugging**. 

 Node.js backend to serve as the foundation for integrating the **LGTM Observability Stack** (Loki, Grafana, Tempo, Mimir).

### Current Tech Stack
- **Backend:** Node.js, Express, TypeScript
- **Database:** MongoDB (Running via Docker)
- **Logging:** Pino (Structured JSON logging for Loki ingestion)
- **Infrastructure:** Docker & Docker Compose

---

## 🚀 Getting Started

To ensure a completely identical development environment regardless of your operating system, we use Docker to manage infrastructure dependencies.

### Prerequisites
- [Docker Engine](https://docs.docker.com/engine/install/) & Docker Compose
- Node.js (v22+)
- pnpm

### 1. Start the Infrastructure (MongoDB)
Instead of installing MongoDB natively, we spin it up using Docker Compose. This ensures data persistence via volumes and sets up the internal Docker network.

```bash
docker compose up -d
```
*(You can verify it is running with `docker compose ps`)*

### 2. Configure Environment
Copy the example environment file and ensure the MongoDB URI points to your local forwarded port.

```bash
cp .env.example .env
```
*(Ensure `MONGODB_URI=mongodb://localhost:27017/engineroom` is set)*

### 3. Start the Application
Run the Express application locally. Thanks to `pino-pretty`, your local development logs will be beautifully formatted, while remaining production-ready JSON under the hood.

```bash
pnpm install
pnpm run dev
```

The server will start on `http://localhost:3000`.
You can hit the health check at `http://localhost:3000/health`.

---

## 🐳 Docker Production Build

While we use `pnpm run dev` for local development, the project will include a production-grade, multi-stage `Dockerfile` later. 

To test building and running the actual production image:
```bash
docker compose up -d --build
```
*(Note: To switch back to local dev, remember to run `docker compose down` first so the production container releases port 3000).*

---

## 🗺️ Roadmap & Future Goals

- [x] Dockerize MongoDB infrastructure
- [ ] Integrate **Promtail / Loki** for log aggregation
- [ ] Add **Prometheus / Mimir** for metrics scraping
- [ ] Instrument code with **OpenTelemetry / Tempo** for distributed tracing
- [ ] Build **Grafana** dashboards to visualize the LGTM triad
- [ ] Intentionally inject latency/errors and debug via dashboards
