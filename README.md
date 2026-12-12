# FuelSense

FuelSense is a Flutter mobile starter for localized short-term fuel-price
forecasts and refueling guidance for transport stakeholders in Davao City.
Postgres stores published model forecasts; a Neon Function is the only
database-facing service. The mobile app never receives database credentials.

## Backend

- `api/migrations/001_create_fuel_forecasts.sql` defines the forecast table.
- `npm run db:migrate` applies that migration using `DATABASE_URL_UNPOOLED`.
- `api/index.ts` exposes `GET /health`, `GET /api/v1/forecasts`, and
  `POST /api/v1/guidance`.
- `npm run build` type-checks the API and Neon configuration.
- `npm test` runs the refueling decision unit tests.
- `neon deploy --env .env.local` deploys the Function declared in `neon.ts`.

The API currently serves only public forecast records and computes guidance
without persisting user-entered fuel usage. No forecasts are seeded: connect a
verified Davao City forecast source/model before presenting price predictions.
The guidance endpoint returns `503` until an eligible forecast is published.
Add user authentication before introducing saved profiles or private data.

## Flutter app

Install Flutter, then run:

```powershell
Set-Location mobile
flutter pub get
flutter run --dart-define=API_BASE_URL=https://your-function-invocation-url
```

Replace `<function-invocation-url>` with the `invocation_url` printed by
`neon functions get api`. Do not put `DATABASE_URL` in the mobile app or a
`--dart-define`.

Android builds also require the Android SDK. This project has Android and iOS
platform scaffolding; iOS builds require macOS and Xcode.

## Admin web preview

The browser-based admin interface is a separate app under `admin/`. It can
read and preview CSV files locally in the browser:

```powershell
Set-Location admin
npm install
npm run dev
```

This is a UI preview only. It does not upload data or update Neon. The
publish action remains disabled until the admin authentication, DOE import
format, and secured backend ingestion/forecast workflow are implemented.
