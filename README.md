# Deploy ReLoop AI (demo candidate)

This is a separate deployment copy. It does not contain the local database, original uploads, passwords or order history. It starts with 30 synthetic sample listings and locally generated demo illustrations. It does not process real payments or deliveries.

1. Review all copied source files for credentials, personal information and third-party image rights. This is not a full security audit.
2. Create an empty private GitHub repository and push this folder after review.
3. On Render create a Web Service from the repository, runtime Docker, Dockerfile `./Dockerfile`, health check `/health`.
4. Set `SECRET_KEY` to a fresh random secret of at least 32 characters in the hosting environment (never in Git). `RELOOP_SEED_DEMO=1` is optional, enabled by default. `PUBLIC_BASE_URL` can be set to the HTTPS public service URL if `RENDER_EXTERNAL_URL` is not available. Do not set a real customer password as a demo secret.
5. For a persistent deployment, choose a paid service and mount a persistent disk at `/data`. For a free trial, SQLite records and uploads can disappear on restart/redeploy. Do not use the free trial for actual transactions. The public URL is assigned only after hosting succeeds.
6. Test registration, login, product photo upload, checkout with separate buyer/seller accounts, direct page reloads and admin access restrictions. No Docker or hosted test has been performed by this preparer.

Local development remains in the original project folder. Use this copy for deployment only. The demo seller has a random unknown password; create a separate buyer account to browse and test checkout. For testing seller actions, register another account and list an item. Never publish known demo passwords or personal databases.
