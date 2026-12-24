import sys

import osmium
from osmium.filter import KeyFilter, TagFilter
from osmium.osm import NODE, WAY

source, changes = sys.argv[1:3]

booths = {
    node.id
    for node in osmium.FileProcessor(source, NODE).with_filter(
        TagFilter(("barrier", "toll_booth"))
    )
}

tagged = 0
with osmium.SimpleWriter(changes, overwrite=True) as writer:
    for way in osmium.FileProcessor(source, WAY).with_filter(KeyFilter("highway")):
        if "toll" not in way.tags and any(node.ref in booths for node in way.nodes):
            tagged += 1
            writer.add_way(
                way.replace(
                    version=way.version + 1, tags=dict(way.tags, toll="yes")
                )
            )

print(f"{len(booths)} toll booths, {tagged} roads tagged")
