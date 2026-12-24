set -eu
if [ ! -f imported ]; then
  rm -rf photon_data
  curl -fL --retry 3 -o places.jsonl.zst "$PHOTON_DUMP_URL"
  zstd -dc places.jsonl.zst | java -Xmx1g -jar /opt/photon.jar import -import-file - -languages es,en
  rm places.jsonl.zst
  touch imported
fi
exec java $JAVA_OPTS -jar /opt/photon.jar serve -listen-ip 0.0.0.0 -default-language es
