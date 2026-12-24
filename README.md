# EventHive – Campus Event Management System

EventHive is a full-stack campus event management application built with the MERN stack (MongoDB, Express.js, React.js and Node.js).

## Live application

https://eventhive-virid.vercel.app

## User roles

EventHive supports two roles:

- **Student:** Register for an account, browse and search campus events, filter events by category, register for events and cancel registrations.
- **Organizer:** Sign in to create, update and delete events, and view event registrations and participant details.

New accounts created through the registration form are assigned the **Student** role. Organizer accounts are provisioned separately and cannot be created through the public student registration form.

## How to try the application

1. Open the live application.
2. Sign in with an existing demo account, or select **Get Started** to create a student account.
3. To switch roles, log out and sign in with an account belonging to the other role.
4. Use the Student account to explore and register for events. Use the Organizer account to manage events and view registrations.

**Demo access:** Demo login details can be shared directly for an interview or project demonstration. Demo passwords are intentionally not published in this public repository. Do not use personal or production credentials for demonstrations.

## Technology stack

- **Frontend:** React.js, Vite, HTML, CSS and JavaScript
- **Backend:** Node.js and Express.js
- **Database:** MongoDB Atlas with Mongoose
- **Authentication:** JSON Web Tokens (JWT) and bcryptjs
- **Deployment:** Vercel (frontend), Render (backend)

## Repository structure

```text
EventHive/
├── client/   # React frontend
└── server/   # Express backend, API routes, models and middleware
```

## Security note

The public repository does not contain demo passwords, JWT secrets, MongoDB connection strings or other private environment variables. Configure backend environment variables in the hosting provider and keep secrets out of source control.
