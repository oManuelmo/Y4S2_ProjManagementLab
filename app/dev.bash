#!/usr/bin/bash
docker compose -f app/docker-compose-dev.yaml down
docker compose -f app/docker-compose-dev.yaml up
