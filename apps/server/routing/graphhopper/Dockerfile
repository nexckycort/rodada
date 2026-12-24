FROM eclipse-temurin:21-jre
ADD --checksum=sha256:8462f758d9ea49edaded557cec5c687a0a24f004ec371cd4daaeb0534824ea33 https://github.com/graphhopper/graphhopper/releases/download/11.1/graphhopper-web-11.1.jar /opt/graphhopper.jar
COPY config.yml rodada.json /etc/graphhopper/
CMD ["sh", "-c", "exec java $JAVA_OPTS -jar /opt/graphhopper.jar server /etc/graphhopper/config.yml"]
