set -eu
cd /data
[ -f roads.osm.pbf ] && exit 0
curl -fL --retry 3 -o extract.osm.pbf "$OSM_EXTRACT_URL"
python3 /usr/local/lib/toll-roads.py extract.osm.pbf tolls.osc.gz
osmium apply-changes extract.osm.pbf tolls.osc.gz --overwrite -o roads.tmp.osm.pbf
mv roads.tmp.osm.pbf roads.osm.pbf
rm -f extract.osm.pbf tolls.osc.gz
