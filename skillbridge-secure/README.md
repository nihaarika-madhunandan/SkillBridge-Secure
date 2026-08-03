# SkillBridge Secure

An AI-powered Career Portfolio and Cybersecurity Management Platform built with React.js, Node.js, Express.js, and MySQL.

## Features

- **Career Portfolio** - Manage projects, internships, and certificates
- **Cyber Lab Tracker** - Track progress across TryHackMe, HackTheBox, PortSwigger, OverTheWire
- **Password Strength Checker** - Advanced analysis with crack time estimation
- **URL Safety Checker** - Detect phishing, malware, and suspicious patterns
- **Admin Panel** - User management, certificate approval, analytics dashboard
- **Dark Mode** - Full dark mode support with persistence
- **JWT Authentication** - Secure token-based auth with role-based access
- **Responsive Design** - Works on desktop, tablet, and mobile

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite 8, React Router 7, Bootstrap 5 |
| Backend | Node.js, Express 4 |
| Database | MySQL 8 |
| Auth | JWT, bcryptjs |
| Security | Helmet, CORS, Rate Limiting, Input Validation |

## Project Structure

```
skillbridge-secure/
├── database/
│   └── skillbridge.sql          # MySQL schema
├── server/
│   ├── config/                  # DB connection, email config
│   ├── controllers/             # Route handlers
│   ├── middleware/               # Auth, upload, validation, error handler
│   ├── routes/                  # API routes
│   ├── uploads/                 # File uploads
│   ├── server.js                # Express entry point
│   └── package.json
├── src/
│   ├── components/
│   │   ├── Layout/              # DashboardLayout, PublicNavbar, Footer
│   │   └── common/              # StatCard, Pagination, EmptyState, etc.
│   ├── context/                 # AuthContext, ToastContext, ThemeContext
│   ├── hooks/                   # useAuth, useToast, useTheme, useDebounce
│   ├── pages/                   # All page components (12 modules)
│   ├── services/                # API service layer
│   ├── styles/                  # Global CSS with dark mode
│   ├── utils/                   # Validators, formatters, constants
│   ├── App.jsx                  # Route configuration
│   └── main.jsx                 # Entry point
├── .env                         # Environment variables
├── index.html
├── package.json
└── vite.config.js
```

## Prerequisites

- Node.js >= 18
- MySQL >= 8
- npm or yarn

## Installation

### 1. Clone and install dependencies

```bash
git clone <repo-url>
cd skillbridge-secure
npm install
cd server && npm install && cd ..
```

### 2. Set up MySQL database

```bash
mysql -u root -p < database/skillbridge.sql
```

Or run the SQL file manually in MySQL Workbench.

### 3. Configure environment variables

Edit `server/.env`:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=skillbridge_secure
JWT_SECRET=your_very_long_random_secret_key_here
```

Edit `.env` at project root if needed:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Create admin user

After starting the server, create an admin user via the register endpoint, then update the role:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
```

### 5. Start development servers

Terminal 1 - Backend:
```bash
cd server
npm run dev
```

Terminal 2 - Frontend:
```bash
npm run dev
```

The app runs at:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/change-password` | Change password |

### Projects (Authenticated)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | List projects (search, filter) |
| GET | `/api/projects/stats` | Project statistics |
| GET | `/api/projects/:id` | Get project |
| POST | `/api/projects` | Create project |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |

### Internships (Authenticated)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/internships` | List internships |
| GET | `/api/internships/stats` | Statistics |
| POST | `/api/internships` | Create |
| PUT | `/api/internships/:id` | Update |
| DELETE | `/api/internships/:id` | Delete |

### Certificates (Authenticated)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/certificates` | List certificates |
| GET | `/api/certificates/stats` | Statistics |
| POST | `/api/certificates` | Upload (multipart) |
| PUT | `/api/certificates/:id` | Update |
| DELETE | `/api/certificates/:id` | Delete |

### Cyber Labs (Authenticated)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/cyberlabs` | List labs |
| GET | `/api/cyberlabs/stats` | Statistics |
| GET | `/api/cyberlabs/leaderboard` | Leaderboard |
| POST | `/api/cyberlabs` | Create |
| PUT | `/api/cyberlabs/:id` | Update |
| DELETE | `/api/cyberlabs/:id` | Delete |

### Profile (Authenticated)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/profile` | Get profile |
| PUT | `/api/profile` | Update profile |
| POST | `/api/profile/photo` | Upload photo |
| POST | `/api/profile/resume` | Upload resume |
| DELETE | `/api/profile` | Delete account |

### Dashboard (Authenticated)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | Dashboard stats |
| GET | `/api/dashboard/activity` | Recent activity |
| GET | `/api/dashboard/notifications` | Notifications |
| PUT | `/api/dashboard/notifications/:id/read` | Mark read |
| PUT | `/api/dashboard/notifications/read-all` | Mark all read |

### Security Tools (Optional Auth)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/password/analyze` | Password strength check |
| POST | `/api/url/analyze` | URL safety check |

### Admin (Admin Only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/users` | List all users |
| DELETE | `/api/admin/users/:id` | Delete user |
| GET | `/api/admin/certificates` | All certificates |
| PUT | `/api/admin/certificates/:id` | Approve/reject |
| GET | `/api/admin/analytics` | Platform analytics |
| GET | `/api/admin/cyberlab-reports` | Lab reports |

## Security Features

- JWT authentication with httpOnly cookies
- bcrypt password hashing (10 rounds)
- Helmet.js security headers
- CORS configuration
- Rate limiting (100 requests per 15 minutes)
- Input validation with express-validator
- Parameterized SQL queries (injection prevention)
- File upload validation (type + size)
- Role-based access control
- XSS protection via Helmet
- Secure cookie settings

## Building for Production

```bash
npm run build
cd server && npm start
```

The built frontend will be in `dist/`. Serve it with Nginx or copy to `server/public/`.

## License

MIT
