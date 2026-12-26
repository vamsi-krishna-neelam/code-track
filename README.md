# CodeTrack

CodeTrack is a local study journal for coding interviews. Save a problem, compare brute force and optimal solutions, and write down the clue that helped you recognize the pattern. The review queue brings each problem back on days 1, 3, 7, 15 and 30.

[Project documentation](docs/CodeTrack-Project-Documentation.pdf) · [Database schema](source/server/src/main/resources/schema.sql)

## Practice workflow

1. Register or sign in to start a private notebook. The signed-out demo uses sample records stored in the browser.
2. Add a solved problem from LeetCode, HackerRank, Codeforces or another site. Record the link, pattern, complexities, trigger line and mistakes.
3. Open **Reviews** to revisit the problem. The solve date counts as Day 1. Completing a review late keeps the original schedule.
4. Log subsequent attempts on the same record. The dashboard tracks solve streaks, points, review completions and submission activity.
5. Export a JSON backup or import a previous CodeTrack export. The app skips existing IDs and matching title and link pairs.

The learner records attempts manually. CodeTrack does not pull submissions from external coding platforms.

## Architecture

![React interface, Spring Boot application and PostgreSQL](docs/CodeTrack-Architecture.png)

| Layer | Implementation |
| --- | --- |
| Interface | React, TypeScript, Tailwind CSS and Vite |
| Application | Java 21, Spring Boot 3.4.5, Maven |
| Storage | PostgreSQL, Spring JDBC and JSONB |
| Authentication | BCrypt password hashes and database-backed sessions |

The local launcher runs the authentication and tracking profiles together in one JVM. Spring Boot serves both the built frontend and REST endpoints on port 8787. The browser checks for updates every five seconds while signed in and idle. A revision check prevents stale edits from overwriting a newer save.

## Build from source

Install JDK 21, Maven 3.9 or later, Node.js 22 with npm, and PostgreSQL server tools. The launcher needs access to initdb and pg_ctl. If it cannot locate them, set PG_BIN to the PostgreSQL bin directory.

Run the following from the repository root using Git Bash. Stop any running copy before rebuilding.

```bash
(
  set -e
  cd source/web
  npm ci
  npm run build
  mkdir -p ../server/src/main/resources/static
  cp -R dist/. ../server/src/main/resources/static/
  cd ../server
  mvn clean package
  cp target/codetrack-1.0.jar ../../CodeTrack.jar
)
```

After a successful build, run the application from the repository root.

```bash
java -jar CodeTrack.jar
```

Open [CodeTrack on this computer](http://127.0.0.1:8787/). On Windows, subsequent launches can use Start-CodeTrack.cmd. Keep the terminal open and press Ctrl+C to stop. If the website already responds, use the existing instance.

## Data model

![PostgreSQL accounts, sessions and notebooks](docs/CodeTrack-ERD.png)

An account can own multiple sessions and up to one notebook. Each notebook contains a JSONB array of problem records with nested review dates and submission attempts. The launcher initializes a separate PostgreSQL cluster on loopback port 55439 in the local user's .codetrack-local directory. Keep this directory, its database key and personal exports out of version control.

## Manual verification

- Save one Easy and one Medium problem today in a new account. Expect 30 points and a one-day streak.
- Mark a review complete, refresh and check that its completion date persists.
- Export, delete a test problem, then import the backup. Repeat the import and check for duplicates.
- Sign in with a different account and verify that its notebook is separate.
