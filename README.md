# SocialHub - Mini Social Media Platform

A full stack mini social media web app built as a college internship/mini project. Users can register, log in, create posts, like and comment on posts, follow other users, and view profiles — basically a very simplified Instagram/Twitter style app.

This was built to practice full stack web development using plain HTML/CSS/JS on the frontend and Node.js + Express + MySQL on the backend.

---

## Features

- User registration and login (with hashed passwords using bcrypt)
- Session based authentication (login stays active using cookies)
- Create text posts with an optional image
- Home feed showing all posts, newest first
- Like / unlike posts (duplicate likes are blocked)
- Comment on posts and view all comments
- Follow / unfollow other users
- User profile page showing bio, posts, follower count and following count
- Edit your own profile (name, bio, profile picture)
- Search for users by username
- Delete your own posts

---

## Technologies Used

**Frontend**
- HTML5
- CSS3
- Vanilla JavaScript (fetch API, no frontend framework)
- Bootstrap 5 (via CDN)
- Bootstrap Icons (via CDN)

**Backend**
- Node.js
- Express.js
- express-session (for login sessions)
- multer (for handling image uploads)
- bcrypt (for password hashing)
- dotenv (for environment variables)

**Database**
- MySQL (using the `mysql2` package with raw SQL queries)

---

## Folder Structure

```
social-media-platform/
│
├── server.js              # all backend code + API routes
├── package.json
├── .env.example            # copy this to .env and fill in your own values
├── .gitignore
├── database.sql            # run this to create the database + tables + dummy data
├── README.md
│
├── public/                 # frontend files
│   ├── index.html          # landing page
│   ├── login.html
│   ├── register.html
│   ├── feed.html           # home feed (after login)
│   ├── profile.html
│   ├── style.css
│   └── app.js               # all frontend JS
│
└── uploads/                 # uploaded profile pictures & post images get saved here
    └── default-avatar.png   # default profile picture
```

This project intentionally keeps almost all backend logic inside a single `server.js` file instead of using an MVC folder structure, to keep things simple.

---

## Installation Steps

### 1. Install prerequisites
Make sure you already have installed on your system:
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [MySQL](https://dev.mysql.com/downloads/) (v8 recommended)

### 2. Get the project files
Download / extract this project folder, then open a terminal inside it.

### 3. Install dependencies
```bash
npm install
```

This installs express, mysql2, dotenv, cors, express-session, multer, bcrypt and nodemon.

---

## MySQL Setup

1. Open your MySQL client (MySQL Workbench, or the `mysql` command line).
2. Run the whole `database.sql` file. This will:
   - Create the `social_media_db` database
   - Create the `users`, `posts`, `comments`, `likes` and `followers` tables
   - Insert some dummy users and posts so the app is not empty the first time you run it

Using the command line, from inside the project folder:
```bash
mysql -u root -p < database.sql
```

**Dummy login accounts** (created by `database.sql`) — the password for all of them is `password123`:

| Username       | Email                  |
|----------------|-------------------------|
| rahul_sharma   | rahul@example.com       |
| priya_verma    | priya@example.com       |
| amit_kumar     | amit@example.com        |
| sneha_singh    | sneha@example.com       |
| vikram_rao     | vikram@example.com      |

---

## Environment Variables

Copy `.env.example` to a new file named `.env` in the project root, and fill in your own MySQL details:

```
PORT=5000

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=social_media_db

SESSION_SECRET=mysecretkey
```

- `DB_PASSWORD` should be whatever password you set for your MySQL root user (leave it blank if you don't have one set).
- `SESSION_SECRET` can be any random string, it's just used to sign the session cookie.

> **Note for Linux users:** if you installed MySQL with `apt` and get an "Access denied" error even with the correct password, it's usually because the `root` MySQL user is set up to only allow login through a Unix socket (`auth_socket`), not over a normal username/password connection. You can fix this by running the following inside the MySQL shell (logged in as root via `sudo mysql`):
> ```sql
> ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'yourpassword';
> FLUSH PRIVILEGES;
> ```
> Then use that password in your `.env` file. Alternatively, create a separate MySQL user just for this app instead of using root.

---

## Running the Project

Start the server normally:
```bash
npm start
```

Or start it with nodemon (auto restarts when you change a file, useful while developing):
```bash
npm run dev
```

Once it's running, you should see:
```
Server is running on http://localhost:5000
MySQL Database connected successfully!
```

Open **http://localhost:5000** in your browser to use the app.

---

## Screenshots

*(Add screenshots of the login page, feed, and profile page here before submitting)*

| Page | Screenshot |
|------|------------|
| Login | |
| Feed | |
| Profile | |

---

## API Endpoints

**Auth**
| Method | Endpoint | Description |
|--------|----------|--------------|
| POST | `/register` | Create a new account |
| POST | `/login` | Log in with username/email + password |
| GET | `/logout` | Log out and destroy the session |
| GET | `/currentuser` | Get the currently logged in user (used by the frontend) |

**Users / Profile**
| Method | Endpoint | Description |
|--------|----------|--------------|
| GET | `/users` | Get a list of all users |
| GET | `/search?query=...` | Search users by username |
| GET | `/profile/:id` | Get a user's profile, posts, and follower/following counts |
| PUT | `/profile/update` | Update your own name, bio and profile picture |

**Posts**
| Method | Endpoint | Description |
|--------|----------|--------------|
| GET | `/posts` | Get all posts for the home feed |
| POST | `/posts` | Create a new post (caption + optional image) |
| DELETE | `/posts/:id` | Delete one of your own posts |

**Comments**
| Method | Endpoint | Description |
|--------|----------|--------------|
| POST | `/comments` | Add a comment to a post |
| GET | `/comments/:postId` | Get all comments on a post |

**Likes**
| Method | Endpoint | Description |
|--------|----------|--------------|
| POST | `/like` | Like a post |
| DELETE | `/like` | Unlike a post |

**Follow**
| Method | Endpoint | Description |
|--------|----------|--------------|
| POST | `/follow` | Follow a user |
| DELETE | `/follow` | Unfollow a user |

---

## Future Improvements

- Add pagination / infinite scroll on the feed instead of loading all posts at once
- Add edit option for posts and comments (currently you can only delete)
- Add notifications when someone likes/comments/follows you
- Move from sessions to JWT so the API could support a mobile app too
- Add private messaging between users
- Move image storage to a cloud service like Cloudinary/S3 instead of the local `uploads/` folder

---

## Author

Made by [Your Name] — B.Tech CSE, [Your College Name]
Submitted as an internship/mini project.
