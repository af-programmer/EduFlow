# 🎓 EduFlow

> **A production-ready full-stack school management platform featuring real-time collaboration, print workflow automation, grade management, internal messaging, and role-based access control.**

> 🚧 **Roadmap:** EduFlow is currently being expanded into a multi-school (multi-tenant) platform for real-world deployment.

---

## 🎥 Demo

> A complete walkthrough video demonstrating the entire system, including all user roles and workflows.

**📹 Demo Video:** *(Add YouTube or Loom link here)*

---

## 📸 Screenshots

| Login | Dashboard |
|-------|-----------|
| ![](images/login.png) | ![](images/dashboard.png) |

| Print Queue | Grade Management |
|-------------|------------------|
| ![](images/print-queue.png) | ![](images/grades.png) |

| Messaging | Notifications |
|-----------|---------------|
| ![](images/messages.png) | ![](images/notifications.png) |

---

# 📖 Overview

EduFlow is a full-stack web application designed to digitize and streamline daily school operations.

Instead of manual paperwork and physical communication between teachers and the school office, EduFlow provides a centralized platform for managing:

- Print requests
- Student grades
- Internal messaging
- School notifications
- User management
- Classroom administration

The platform combines a modern React frontend with a secure Node.js backend and MySQL database while delivering real-time updates using Socket.IO.

---

## 👥 Role-Based Experience

EduFlow provides a different interface and workflow for every user role.

- 👨‍💼 Administrator
- 🖨 Secretary
- 👩‍🏫 Teacher
- 👩‍🏫 Homeroom Teacher

Each role has its own dashboard, permissions, navigation, and business workflow.

---

# ✨ Key Features

- Real-time school workflow management
- Print request automation
- Internal messaging system
- Grade management
- Dashboard tailored for every user role
- JWT Authentication
- Role-Based Access Control (RBAC)
- Real-time notifications using Socket.IO
- File uploads
- PDF cover generation
- Responsive modern UI
- RESTful API
- Secure backend architecture

---

# 👥 User Roles

### 👨‍💼 Administrator

- User management
- Teacher & homeroom assignments
- Class management
- System notifications
- Staff profiles
- Administrative dashboard

---

### 🖨 Secretary

- Manage print queue
- Update print statuses
- Generate PDF cover pages
- Student management
- Teacher profiles
- Internal messaging

---

### 👩‍🏫 Teacher

- Submit print requests
- Upload teaching materials
- Manage personal file library
- Grade students
- Receive real-time updates
- Messaging

---

### 👩‍🏫 Homeroom Teacher

Includes every Teacher capability plus:

- Manage homeroom students
- View all grades of the class
- Contact teachers assigned to the class
- Dedicated dashboard and navigation

---

# 🔄 Print Workflow

```
Teacher
      │
      ▼
Submit Print Request
      │
      ▼
Secretary receives real-time notification
      │
      ▼
Processing
      │
      ▼
Printed
      │
      ▼
Completed
```

Teachers receive live status updates throughout the process.

---

# ⚡ Real-Time Features

EduFlow uses **Socket.IO** to synchronize users instantly.

Real-time capabilities include:

- New print request notifications
- Status updates
- Internal messages
- System notifications

No manual page refresh is required.

---

# 🔐 Security

- JWT Authentication
- Password hashing (bcrypt)
- Role-Based Authorization
- Joi validation
- Parameterized SQL queries
- Helmet
- Express Rate Limiter
- File type validation
- Protected API routes

---

# 🏗 Architecture

```
React + Vite
        │
 Axios + Socket.IO
        │
 REST API
        │
Node.js + Express
        │
Controllers
        │
Services
        │
Data Access Layer
        │
MySQL
```

---

# 🛠 Tech Stack

## Frontend

- React
- Vite
- React Router
- Tailwind CSS
- Zustand
- Axios
- React Hook Form
- Zod
- Socket.IO Client

## Backend

- Node.js
- Express
- JWT
- bcrypt
- Joi
- Multer
- PDFKit
- Socket.IO
- Helmet
- express-rate-limit

## Database

- MySQL

---

# 🚀 Getting Started

## Database

```bash
mysql -u root -p eduflow < database/seed_full.sql
```

## Backend

```bash
cd server
npm install
npm run dev
```

## Frontend

```bash
cd client
npm install
npm run dev
```

Open:

```
http://localhost:5173
```

---

# 👤 Demo Accounts

| Role | Email |
|------|-------|
| Admin | admin@gmail.com |
| Secretary | secretary@gmail.com |
| Teacher | teacher1@gmail.com |
| Teacher Educator | TeacherEducator@gmail.com |

Password:

```
Password123!
```

---

# 🛣 Roadmap

- Multi-school (multi-tenant) support
- Cloud deployment
- Email notifications
- Analytics dashboard
- CI/CD pipeline
- Docker support
- Unit & Integration Testing

---

# 👩‍💻 Author

**Ahuva Fogel**

Software Developer specializing in Backend, Full-Stack Development, Database Systems, and AI-powered applications.

GitHub: https://github.com/af-programmer
