#!/bin/bash

# --- ONDC Platform Local Build & Run ---

COMPOSE_FILE="docker-compose.local.yml"
PROJECT_NAME="ondc_platform_local"

handle_down() {
  echo "🛑 Tearing down services..."
  docker compose -f ${COMPOSE_FILE} -p ${PROJECT_NAME} down
  exit 0
}

if [[ "$1" == "--down" ]]; then handle_down; fi

echo "🚀 Starting ONDC Platform Build & Run..."

# 1. Build & Start
docker compose -f ${COMPOSE_FILE} -p ${PROJECT_NAME} up --build -d

if [ $? -ne 0 ]; then
  echo "❌ Build failed."
  exit 1
fi

echo "✅ Services are starting up!"
echo ""
echo "   🌐 Frontend  → http://localhost:3000"
echo "   🔌 Backend   → http://localhost:8000"
echo ""
echo "Tip: Run './build_run_local.sh --down' to stop."
