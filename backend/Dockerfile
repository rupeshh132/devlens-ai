FROM maven:3.9.9-eclipse-temurin-21-alpine AS build
WORKDIR /app
COPY pom.xml docker-settings.xml ./
RUN mvn -s docker-settings.xml -Dmaven.artifact.threads=2 -Dmaven.wagon.http.retryHandler.count=5 dependency:go-offline
COPY src ./src
RUN mvn -s docker-settings.xml -Dmaven.artifact.threads=2 -Dmaven.wagon.http.retryHandler.count=5 package -DskipTests
RUN java -Djarmode=tools -jar target/*.jar extract --destination extracted && mv extracted/*.jar extracted/app.jar

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /app/extracted/lib/ ./lib/
COPY --from=build /app/extracted/app.jar ./app.jar
EXPOSE 8080
ENTRYPOINT ["java", \
  "-Xms128m", \
  "-Xmx320m", \
  "-XX:MaxMetaspaceSize=128m", \
  "-XX:ReservedCodeCacheSize=48m", \
  "-XX:+UseSerialGC", \
  "-XX:+ExitOnOutOfMemoryError", \
  "-Djava.security.egd=file:/dev/./urandom", \
  "-jar", "app.jar"]
