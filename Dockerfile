FROM node:22-bookworm-slim AS frontend
WORKDIR /web
COPY source/web/package*.json ./
RUN npm ci --no-audit --no-fund
COPY source/web/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /server
COPY source/server/pom.xml ./
COPY source/server/src/ ./src/
# Use the hosted launcher only inside the container.
COPY deploy/Local.java.template ./src/main/java/tracker/Local.java
COPY --from=frontend /web/dist/ ./src/main/resources/static/
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=backend /server/target/codetrack-1.0.jar ./app.jar
ENV COOKIE_SECURE=true
USER 10001:10001
EXPOSE 10000
ENTRYPOINT ["java","-Xms48m","-Xmx240m","-XX:ActiveProcessorCount=2","-jar","/app/app.jar"]
