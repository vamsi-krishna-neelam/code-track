# CodeTrack hosted demo

This deployment adds a hosted entry point to the local edition. The Docker build compiles the React UI, copies the result into Spring Boot and substitutes deploy/Local.java.template for the desktop launcher inside the build. Do not replace the original Local.java in source/server. Run all Git commands from the repository root.

## 1. Upload the deployment files

Extract the ZIP next to the existing source folder. Check that Dockerfile is next to README.md.

```bash
git add Dockerfile .dockerignore deploy/Local.java.template deploy/README.md
git diff --cached --name-only
git commit -m "Build CodeTrack for hosted PostgreSQL deployment"
git push origin main
```

## 2. Prepare PostgreSQL

Create a Free project in https://console.neon.tech/ using a dedicated database for this demo. Select Connect and choose a direct connection. Choose the database and role and copy the details individually. Use the raw password, not a URL-encoded value. Do not commit a connection string, password, database export or .env file.

## 3. Deploy the web service

In https://dashboard.render.com/ create a new Web Service and select the code-track repository. Choose main, Docker, the Free instance and a region near the database. Leave the root directory empty and use ./Dockerfile. Keep the Docker command empty. No persistent disk is needed.

Add these variables in Render's environment settings before deploying.

| Name | Value |
| --- | --- |
| PGHOST | Bare Neon hostname without a scheme, port, username, path or query string |
| PGDATABASE | Database name from Connect, such as neondb |
| PGUSER | Database role from Connect |
| PGPASSWORD | Raw database password from Connect |
| COOKIE_SECURE | true |

Use the platform-provided PORT. The JDBC connection uses port 5432 with TLS certificate and hostname verification. Set the health check path to / if desired. Do not use /api/auth as a health check because it requires a session. The database role needs permission to create tables in the public schema.

## 4. Verify

Open the HTTPS URL after deployment. Create a test account, add a problem and reload. Sign out, sign back in and verify the problem. In the Neon SQL editor run the following to check the database connection without displaying any passwords.

```sql
SELECT count(*) AS registered_users FROM public.accounts;
SELECT coalesce(sum(jsonb_array_length(problems)), 0) AS saved_problems FROM public.notebooks;
```

Signed-out sample records are browser-local. To transfer practice records, sign in on the desktop app, export JSON, then sign in on the hosted site and import the file. Accounts and passwords are separate.

## Common issues

- Local PostgreSQL or initdb errors indicate that the desktop launcher ran. Verify the root Dockerfile and commit.
- Missing environment variable errors indicate a spelling mistake or an empty value. Save the environment settings and redeploy.
- For a database authentication failure, recheck that host, database, user and password all come from the same Neon project and branch.
- If the first page takes time to load after inactivity, allow the free service to wake up.
- Treat this as a portfolio demo. Registration is open. Use test data, monitor free usage and close the signed-in tab after testing because it polls every five seconds. Before broader use, add registration controls, abuse protection and backups.
