# Hostel Management System

A single-property hotel/hostel management system with a staff operations portal and a responsive guest booking website.

## Included workflows

- Role-based sign-in for administrators, receptionists, housekeeping staff, and guests. Staff accounts are created by an administrator; guests register through the public booking website.
- Room inventory with floor, room number, 1/2/4/6 beds, nightly room-type rates, and cleanliness states.
- Guest reservations online and at the front desk, including check-in, checkout, and cancellation.
- Invoices and manually recorded cash/card payments, including partial payments. No payment gateway is connected.
- Guest profiles with contact details, passport/ID, and emergency contact.
- Dashboard and reports for occupancy, arrivals/departures, revenue, and unpaid balances.
- In-app staff notifications for reservations, daily arrivals/departures, unpaid balances, and housekeeping.

Channel-manager synchronization, multiple branches, mobile apps, promotions, loyalty, payroll, scheduling, and AI pricing are not included.

## Run locally

The backend requires PostgreSQL. Configure `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`, and `JWT_SECRET` in the environment. Apply the SQL migrations in `backend/migrations` in filename order before starting the API.

```sh
cd backend
npm install
npm run start:dev
```

In another terminal:

```sh
cd frontend
npm install
npm run dev
```

The staff management frontend is available at `http://localhost:5173`.

## Create the initial administrator

The project does not ship with default credentials. From `backend`, set the bootstrap email and username, enter a password without echoing it to the terminal, then run the guarded one-time command:

```sh
export BOOTSTRAP_ADMIN_EMAIL=admin@hostel.local
export BOOTSTRAP_ADMIN_USERNAME=admin
export BOOTSTRAP_ADMIN_PASSWORD
printf "Choose an admin password (8+ characters): "
read -r -s BOOTSTRAP_ADMIN_PASSWORD
printf '\n'
npm run bootstrap:admin
unset BOOTSTRAP_ADMIN_PASSWORD
```

The command refuses to run if an administrator already exists or the email is already in use. It stores a bcrypt hash, not the plaintext password.

To reset a staff password, run this from `backend` and use the same hidden terminal prompt:

```sh
export RESET_STAFF_EMAIL=admin@hostel.local
export RESET_STAFF_PASSWORD
printf "Choose a new staff password (8+ characters): "
read -r -s RESET_STAFF_PASSWORD
printf '\n'
npm run reset:staff-password
unset RESET_STAFF_PASSWORD
```

The reset command only accepts administrator, receptionist, or housekeeping accounts and stores a bcrypt hash.

For the guest booking website:

```sh
cd forguest/guestWeb
npm install
npm run dev
```

The guest website is available at `http://localhost:5174`.

Set `VITE_API_URL` in the guest website environment when the API is not at `http://localhost:3000`.

## Tests

Run backend Jest unit tests with `cd backend && npm test`. Run the k6 public-room-list load scenario against a running API with `cd backend && BASE_URL=http://localhost:3000 npm run test:load`.
