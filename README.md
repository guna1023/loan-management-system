# Loan Management System

This project will become a record-keeping application for customers, loans, installments, and payments. It does not transfer money or make lending decisions.

## Phase 1: project setup

The project has two parts:

- **Frontend (`client`)**: the screens people use in their browser. It uses React, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts, and Zod.
- **Backend (`server`)**: a Node.js and Express API. It will later connect to Firebase securely. For now it only has a health check.

An **API** is a set of URLs that lets the frontend ask the backend to do something. A **database** is where application information is saved. Firebase Firestore will be added in Phase 2.

## Requirements

Install Node.js from https://nodejs.org/. npm is included with Node.js.

## Run the frontend

```powershell
cd client
npm install
npm run dev
```

Open http://localhost:5173.

## Run the backend

Open a second terminal:

```powershell
cd server
npm install
npm run dev
```

The backend runs at http://localhost:5000. Visit http://localhost:5000/api/health and expect:

```json
{"success":true,"message":"Server is running"}
```

## Build checks

```powershell
cd client
npm run build

cd ..\server
npm run build
```

## Phase 2: Firebase setup

### What is Firebase?

Firebase is a set of cloud services from Google. We are using **Cloud Firestore**, Firebase's document database, to save loan-management records. Firestore stores information in collections and documents and can be accessed securely by our backend.

The application will use this path:

```text
React frontend -> Express backend -> Firebase Admin SDK -> Cloud Firestore
```

The Firebase Admin SDK is a server-only tool. Its private key must never be placed in the React frontend.

### Create a Firebase project

1. Open https://console.firebase.google.com/.
2. Click **Create a project**.
3. Enter a name such as `loan-management-system`.
4. Continue through the setup. Google Analytics is optional for this project.
5. Open the new project.

### Enable Cloud Firestore

1. In the Firebase Console, open **Build > Firestore Database**.
2. Click **Create database**.
3. Choose a location near your users.
4. For this development phase, choose **Start in test mode** only if the console requires an initial rule choice.
5. Click **Create**.

We will add protected Firestore rules in a later security phase. Do not leave a production database in test mode.

### Enable Email/Password Authentication

1. Open **Build > Authentication**.
2. Click **Get started**.
3. Open the **Sign-in method** tab.
4. Select **Email/Password**.
5. Turn on the first Email/Password switch.
6. Click **Save**.

The login screen is now available at `/login`. Passwords are stored and checked by Firebase Authentication. They are never stored in Firestore or in this application.

### Register the web application

1. From the Firebase project overview, click the **Web** icon (`</>`).
2. Enter an app nickname such as `Loan Management Web`.
3. Firebase Hosting is not needed yet, so leave that option off.
4. Click **Register app**.
5. Firebase will show a web configuration object. Do not paste that configuration into the server Admin credentials. We will use the appropriate public web settings in the frontend during the authentication phase.

Copy the values from that web configuration into a new file named `client/.env`:

```powershell
cd client
Copy-Item .env.example .env
```

Then replace the placeholders in `client/.env` with the Firebase web app values:

```text
VITE_API_URL=http://localhost:5000
VITE_FIREBASE_API_KEY=your-web-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-storage-bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-web-app-id
```

These web configuration values are designed for the browser. They are different from the private Admin SDK values in `server/.env`. Never copy `FIREBASE_PRIVATE_KEY` into `client/.env`.

### Create a login user

1. In Firebase Console, open **Build > Authentication > Users**.
2. Click **Add user**.
3. Enter an email address and password for a test team member.
4. Click **Add user**.

The first time this user signs in, the backend creates a Firestore document at `users/{firebase-user-id}` with the role `STAFF`. The password remains in Firebase Authentication only.

To make a user an administrator for local testing:

1. Copy the user's **User UID** from Firebase Authentication.
2. Open **Firestore Database > Data**.
3. Create or open the `users` collection.
4. Use the UID as the document ID.
5. Add these fields: `uid` (string), `email` (string), `displayName` (string), and `role` (string with value `ADMIN`).

The login page supports both administrators and staff. The role is read from Firestore after Firebase verifies the login; it is not chosen in the browser.

### Authentication files

- `client/src/config/firebase.ts` initializes the public Firebase browser app.
- `client/src/services/authService.ts` signs in and sends the Firebase ID token to the backend.
- `client/src/hooks/useAuth.tsx` tracks loading, login, logout, and profile state.
- `client/src/components/ProtectedRoute.tsx` redirects signed-out users to `/login`.
- `client/src/pages/LoginPage.tsx` contains the responsive login form.
- `client/src/pages/DashboardPage.tsx` is the first protected page.
- `server/src/middleware/requireAuth.ts` verifies Firebase ID tokens with the Admin SDK.
- `server/src/app.ts` stores and returns the Firestore user profile.

### Test authentication locally

Use two terminals.

Terminal 1, backend:

```powershell
cd "C:\Users\acer\Desktop\loan management system\server"
npm install
npm run dev
```

Keep this terminal open. It must show `http://localhost:5000`.

Terminal 2, frontend:

```powershell
cd "C:\Users\acer\Desktop\loan management system\client"
npm install
npm run dev
```

Open http://localhost:5173/login and sign in with the Firebase Authentication user.

Expected result:

- A loading message appears while the session is checked.
- Invalid credentials show a friendly error.
- A valid user is redirected to `/dashboard`.
- The dashboard shows the user's display name and `STAFF` or `ADMIN` role.
- Clicking **Log out** returns to `/login`.
- Opening http://localhost:5173/dashboard while signed out redirects to `/login`.

The backend profile endpoint is protected too. A request without a Firebase token receives HTTP `401`; the browser obtains and sends the token automatically after login.

### Create backend Admin SDK credentials

1. In Firebase Console, open **Project settings** using the gear icon.
2. Open the **Service accounts** tab.
3. Click **Generate new private key**.
4. Confirm by clicking **Generate key**.
5. A JSON file will download. Treat it like a password. Do not upload it to GitHub or place it in the `client` folder.
6. Open the downloaded JSON file with a text editor. Copy its `project_id`, `client_email`, and `private_key` values into `server/.env` as shown below.
7. Delete the downloaded JSON file after copying the values to the local environment, or store it outside the project in a secure password-protected location.

Create the real environment file from the server folder:

```powershell
cd server
Copy-Item .env.example .env
```

Then edit `server/.env` and replace the three placeholder Firebase values. Keep the private key on one line with the `\\n` characters preserved inside the quotes. The backend code converts those characters into new lines when it connects.

The file should look like this, using your own values:

```text
PORT=5000
FIREBASE_PROJECT_ID=your-real-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-real-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...your key...\\n-----END PRIVATE KEY-----\\n"
```

Never create `server/.env` with real credentials in a commit. The root `.gitignore` excludes it. The React frontend has no Firebase Admin variables.

### Install and test the Firebase connection

From the project root, install backend dependencies and start the server:

```powershell
cd server
npm install
npm run dev
```

In a browser, open http://localhost:5000/api/health/firebase. A successful setup returns:

```json
{"success":true,"message":"Firebase Firestore connection is working"}
```

If the credentials are missing or invalid, the endpoint returns HTTP `503` with a safe message. The terminal contains the technical error needed for troubleshooting, but the API does not expose a stack trace to the browser.

The connection check only reads one document from a reserved test collection. It does not create loan data.

## Deployment

1. Deploy `server` (Node host such as Render): build `npm install && npm run build`, start `npm start`. Set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `CORS_ORIGIN` (your Vercel URL) and optionally `ALLOWED_EMAILS`.
2. Deploy `client` on Vercel with Root Directory `client`. Set `VITE_API_URL` (backend URL) and all `VITE_FIREBASE_*` variables, then redeploy.
3. In Firebase Authentication, add the Vercel domain under Settings, Authorized domains.
4. To make someone an admin, set `role` to `ADMIN` in their document in the Firestore `users` collection.
