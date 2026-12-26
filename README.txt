CodeTrack for local testing

Windows
1. Install Java 21 (or newer) with java on PATH and PostgreSQL server tools.
   Standard locations like C:\Program Files\PostgreSQL\16\bin are detected.
   For another location set PG_BIN to the folder containing pg_ctl.exe and initdb.exe.
2. Extract the entire ZIP. Double-click Start-CodeTrack.cmd as a regular user.
3. Keep the terminal open. Open http://127.0.0.1:8787/ on this computer.
4. Click Sign in, then Create account. The signed-out dashboard is sample data.
5. Click Add problem. Problems > All 15 fields shows the detailed table.
6. Use Ctrl+C in the terminal to stop. Start again with the same file.

Other systems
Use Java 21 or newer. Set PG_BIN to the PostgreSQL server bin directory and run
java -jar CodeTrack.jar as a regular user. Open http://127.0.0.1:8787/

Local operation
The React build is included. Both Spring Boot profiles run in one JVM.
The launcher initializes an independent PostgreSQL cluster in .codetrack-local
under your home directory. It uses port 55439 on loopback and leaves any
existing PostgreSQL installation's databases alone. Do not share the folder
or its local.key file. Keep the same PostgreSQL major version for this cluster.
Exit the running app before starting a second instance. Export records as JSON
before changing installations. This build is intended only for local testing.

Source
The source folder contains the Java app and the Vite project. To rebuild the
frontend run npm ci and npm run build in web. Copy the contents of dist to
server/src/main/resources/static, then run mvn clean package in server.
