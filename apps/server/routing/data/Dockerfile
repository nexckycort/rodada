FROM debian:trixie-slim
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl osmium-tool python3-pyosmium \
  && rm -rf /var/lib/apt/lists/*
COPY toll-roads.py /usr/local/lib/toll-roads.py
COPY roads.sh /usr/local/bin/roads
ENTRYPOINT ["sh", "/usr/local/bin/roads"]
