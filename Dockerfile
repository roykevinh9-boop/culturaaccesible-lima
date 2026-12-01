FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build
COPY backend-java/pom.xml backend-java/pom.xml
COPY backend-java/src backend-java/src
COPY frontend frontend
RUN mvn -B --no-transfer-progress -f backend-java/pom.xml package

FROM eclipse-temurin:17-jre AS java-runtime

FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
COPY --from=java-runtime /opt/java/openjdk /opt/java/openjdk
ENV JAVA_HOME=/opt/java/openjdk
ENV PATH="/opt/java/openjdk/bin:${PATH}"
WORKDIR /app
COPY python-service/requirements.txt python-service/requirements-lock.txt /tmp/
RUN pip install --no-cache-dir -r /tmp/requirements.txt -c /tmp/requirements-lock.txt \
    && useradd --uid 10001 --create-home cultura
COPY --from=build /build/backend-java/target/culturaaccesible-1.0.0.jar ./app.jar
COPY --chown=cultura:cultura python-service ./python-service
COPY --chown=cultura:cultura database/schema ./database/schema
COPY --chown=cultura:cultura database/migrations ./database/migrations
COPY --chown=cultura:cultura database/procedures ./database/procedures
COPY --chown=cultura:cultura database/seeds ./database/seeds
COPY --chown=cultura:cultura scripts/catalog_import.py scripts/install_procedures.py scripts/setup_database.py scripts/deploy_database.py scripts/start_hosted.py scripts/hosting_credentials.py ./scripts/
RUN mkdir /app/.local && chown cultura:cultura /app/.local
USER cultura
CMD ["python", "scripts/start_hosted.py"]
