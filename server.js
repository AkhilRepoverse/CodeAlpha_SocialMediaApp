
require("dotenv").config();

const express = require("express");
const mysql = require("mysql2");
const session = require("express-session");
const cors = require("cors");
const multer = require("multer");
const bcrypt = require("bcrypt");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 24
    }
}));

app.use(express.static("public"));

app.use("/uploads", express.static("uploads"));

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

db.getConnection((err, connection) => {
    if (err) {
        console.log("Error connecting to MySQL database: ", err);
    } else {
        console.log("MySQL Database connected successfully!");
        connection.release();
    }
});

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, "uploads"));
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + "-" + file.originalname);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: function (req, file, cb) {
        if (file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Only image files are allowed"));
        }
    }
});

function checkLogin(req, res, next) {
    if (req.session && req.session.userId) {
        next();
    } else {
        res.status(401).json({ success: false, message: "Please login first" });
    }
}

app.post("/register", (req, res) => {
    const userData = req.body;
    const name = userData.name;
    const username = userData.username;
    const email = userData.email;
    const password = userData.password;
    const bio = userData.bio;
    if (!name || !username || !email || !password) {
        return res.json({ success: false, message: "Please fill all required fields" });
    }
    let checkQuery = "SELECT * FROM users WHERE username = ? OR email = ?";
    db.query(checkQuery, [username, email], (err, result) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }

        if (result.length > 0) {
            return res.json({ success: false, message: "Username or Email already exists" });
        }
        bcrypt.hash(password, 10, (err, hashedPassword) => {
            if (err) {
                console.log(err);
                return res.json({ success: false, message: "Error while creating account" });
            }

            let insertQuery = "INSERT INTO users (name, username, email, password, bio) VALUES (?, ?, ?, ?, ?)";
            db.query(insertQuery, [name, username, email, hashedPassword, bio || ""], (err, result) => {
                if (err) {
                    console.log(err);
                    return res.json({ success: false, message: "Database Error" });
                }

                res.json({ success: true, message: "Account created successfully! Please login." });
            });
        });
    });
});
app.post("/login", (req, res) => {
    const username = req.body.username;
    const password = req.body.password;

    if (!username || !password) {
        return res.json({ success: false, message: "Please enter username and password" });
    }
    let query = "SELECT * FROM users WHERE username = ? OR email = ?";
    db.query(query, [username, username], (err, result) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }

        if (result.length === 0) {
            return res.json({ success: false, message: "User not found" });
        }

        let foundUser = result[0];
        bcrypt.compare(password, foundUser.password, (err, isMatch) => {
            if (err) {
                console.log(err);
                return res.json({ success: false, message: "Login Error" });
            }

            if (!isMatch) {
                return res.json({ success: false, message: "Wrong password" });
            }
            req.session.userId = foundUser.id;
            req.session.username = foundUser.username;
            req.session.name = foundUser.name;

            res.json({
                success: true,
                message: "Login successful",
                user: {
                    id: foundUser.id,
                    name: foundUser.name,
                    username: foundUser.username,
                    email: foundUser.email,
                    bio: foundUser.bio,
                    profile_pic: foundUser.profile_pic
                }
            });
        });
    });
});
app.get("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Error logging out" });
        }
        res.json({ success: true, message: "Logged out successfully" });
    });
});
app.get("/currentuser", (req, res) => {
    if (!req.session.userId) {
        return res.json({ loggedIn: false });
    }

    let query = "SELECT id, name, username, email, bio, profile_pic FROM users WHERE id = ?";
    db.query(query, [req.session.userId], (err, result) => {
        if (err) {
            console.log(err);
            return res.json({ loggedIn: false });
        }

        if (result.length === 0) {
            return res.json({ loggedIn: false });
        }

        res.json({ loggedIn: true, user: result[0] });
    });
});

app.get("/users", (req, res) => {
    let query = "SELECT id, name, username, bio, profile_pic FROM users ORDER BY name ASC";
    db.query(query, (err, allUsers) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }
        res.json({ success: true, users: allUsers });
    });
});
app.get("/search", (req, res) => {
    const searchQuery = req.query.query;

    if (!searchQuery || searchQuery.trim() === "") {
        return res.json({ success: true, users: [] });
    }

    let query = "SELECT id, name, username, bio, profile_pic FROM users WHERE username LIKE ?";
    db.query(query, ["%" + searchQuery + "%"], (err, result) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }
        res.json({ success: true, users: result });
    });
});
app.get("/profile/:id", (req, res) => {
    const profileId = req.params.id;

    let userQuery = "SELECT id, name, username, email, bio, profile_pic, created_at FROM users WHERE id = ?";
    db.query(userQuery, [profileId], (err, userResult) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }

        if (userResult.length === 0) {
            return res.json({ success: false, message: "User not found" });
        }

        let foundUser = userResult[0];

        let postsQuery = `SELECT posts.*, users.username, users.name, users.profile_pic,
            (SELECT COUNT(*) FROM likes WHERE likes.post_id = posts.id) AS totalLikes,
            (SELECT COUNT(*) FROM comments WHERE comments.post_id = posts.id) AS totalComments
            FROM posts
            JOIN users ON posts.user_id = users.id
            WHERE posts.user_id = ?
            ORDER BY posts.created_at DESC`;

        db.query(postsQuery, [profileId], (err, allPosts) => {
            if (err) {
                console.log(err);
                return res.json({ success: false, message: "Database Error" });
            }

            let currentUser = req.session.userId;

            allPosts.forEach(function (post) {
                post.likedByMe = false;
                post.isOwnPost = currentUser ? (post.user_id == currentUser) : false;
            });

            function finishProfileResponse() {
                let followersQuery = "SELECT COUNT(*) AS count FROM followers WHERE following_id = ?";
                db.query(followersQuery, [profileId], (err, followersResult) => {
                    if (err) {
                        console.log(err);
                        return res.json({ success: false, message: "Database Error" });
                    }

                    let userFollowers = followersResult[0].count;

                    let followingQuery = "SELECT COUNT(*) AS count FROM followers WHERE follower_id = ?";
                    db.query(followingQuery, [profileId], (err, followingResult) => {
                        if (err) {
                            console.log(err);
                            return res.json({ success: false, message: "Database Error" });
                        }

                        let userFollowing = followingResult[0].count;

                        if (currentUser && currentUser != profileId) {
                            let checkFollowQuery = "SELECT * FROM followers WHERE follower_id = ? AND following_id = ?";
                            db.query(checkFollowQuery, [currentUser, profileId], (err, followCheckResult) => {
                                if (err) {
                                    console.log(err);
                                    return res.json({ success: false, message: "Database Error" });
                                }

                                res.json({
                                    success: true,
                                    user: foundUser,
                                    posts: allPosts,
                                    totalPosts: allPosts.length,
                                    followersCount: userFollowers,
                                    followingCount: userFollowing,
                                    isFollowing: followCheckResult.length > 0,
                                    isOwnProfile: false
                                });
                            });
                        } else {
                            res.json({
                                success: true,
                                user: foundUser,
                                posts: allPosts,
                                totalPosts: allPosts.length,
                                followersCount: userFollowers,
                                followingCount: userFollowing,
                                isFollowing: false,
                                isOwnProfile: currentUser == profileId
                            });
                        }
                    });
                });
            }

            if (currentUser) {
                let likedQuery = "SELECT post_id FROM likes WHERE user_id = ?";
                db.query(likedQuery, [currentUser], (err, likedRows) => {
                    if (err) {
                        console.log(err);
                        return res.json({ success: false, message: "Database Error" });
                    }

                    let likedPostIds = likedRows.map(function (row) {
                        return row.post_id;
                    });

                    allPosts.forEach(function (post) {
                        post.likedByMe = likedPostIds.includes(post.id);
                    });

                    finishProfileResponse();
                });
            } else {
                finishProfileResponse();
            }
        });
    });
});

app.put("/profile/update", checkLogin, upload.single("profilePic"), (req, res) => {
    const userData = req.body;
    const name = userData.name;
    const bio = userData.bio;
    const currentUser = req.session.userId;

    if (!name) {
        return res.json({ success: false, message: "Name cannot be empty" });
    }

    if (req.file) {
        let newProfilePic = req.file.filename;
        let query = "UPDATE users SET name = ?, bio = ?, profile_pic = ? WHERE id = ?";
        db.query(query, [name, bio || "", newProfilePic, currentUser], (err, result) => {
            if (err) {
                console.log(err);
                return res.json({ success: false, message: "Database Error" });
            }
            req.session.name = name;
            res.json({ success: true, message: "Profile updated successfully", profile_pic: newProfilePic });
        });
    } else {
        let query = "UPDATE users SET name = ?, bio = ? WHERE id = ?";
        db.query(query, [name, bio || "", currentUser], (err, result) => {
            if (err) {
                console.log(err);
                return res.json({ success: false, message: "Database Error" });
            }
            req.session.name = name;
            res.json({ success: true, message: "Profile updated successfully" });
        });
    }
});

app.get("/posts", (req, res) => {
    let query = `SELECT posts.*, users.username, users.name, users.profile_pic,
        (SELECT COUNT(*) FROM likes WHERE likes.post_id = posts.id) AS totalLikes,
        (SELECT COUNT(*) FROM comments WHERE comments.post_id = posts.id) AS totalComments
        FROM posts
        JOIN users ON posts.user_id = users.id
        ORDER BY posts.created_at DESC`;

    db.query(query, (err, allPosts) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }

        let currentUser = req.session.userId;

        if (currentUser) {
            let likedQuery = "SELECT post_id FROM likes WHERE user_id = ?";
            db.query(likedQuery, [currentUser], (err, likedRows) => {
                if (err) {
                    console.log(err);
                    return res.json({ success: false, message: "Database Error" });
                }

                let likedPostIds = likedRows.map(function (row) {
                    return row.post_id;
                });

                allPosts.forEach(function (post) {
                    post.likedByMe = likedPostIds.includes(post.id);
                    post.isOwnPost = post.user_id == currentUser;
                });

                res.json({ success: true, posts: allPosts });
            });
        } else {
            allPosts.forEach(function (post) {
                post.likedByMe = false;
                post.isOwnPost = false;
            });
            res.json({ success: true, posts: allPosts });
        }
    });
});

app.post("/posts", checkLogin, upload.single("postImage"), (req, res) => {
    const postData = req.body;
    const caption = postData.caption;
    const currentUser = req.session.userId;

    if ((!caption || caption.trim() === "") && !req.file) {
        return res.json({ success: false, message: "Post cannot be empty" });
    }

    let postImage = req.file ? req.file.filename : null;

    let query = "INSERT INTO posts (user_id, caption, image) VALUES (?, ?, ?)";
    db.query(query, [currentUser, caption || "", postImage], (err, result) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }

        let newPost = {
            id: result.insertId,
            user_id: currentUser,
            caption: caption || "",
            image: postImage
        };

        res.json({ success: true, message: "Post created successfully", post: newPost });
    });
});

app.delete("/posts/:id", checkLogin, (req, res) => {
    const postId = req.params.id;
    const currentUser = req.session.userId;

    let checkQuery = "SELECT * FROM posts WHERE id = ?";
    db.query(checkQuery, [postId], (err, result) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }

        if (result.length === 0) {
            return res.json({ success: false, message: "Post not found" });
        }

        if (result[0].user_id != currentUser) {
            return res.json({ success: false, message: "You can only delete your own posts" });
        }

        let deleteQuery = "DELETE FROM posts WHERE id = ?";
        db.query(deleteQuery, [postId], (err, result) => {
            if (err) {
                console.log(err);
                return res.json({ success: false, message: "Database Error" });
            }

            res.json({ success: true, message: "Post deleted successfully" });
        });
    });
});

app.post("/comments", checkLogin, (req, res) => {
    const postId = req.body.postId;
    const commentText = req.body.commentText;
    const currentUser = req.session.userId;

    if (!commentText || commentText.trim() === "") {
        return res.json({ success: false, message: "Comment cannot be empty" });
    }

    let query = "INSERT INTO comments (post_id, user_id, comment_text) VALUES (?, ?, ?)";
    db.query(query, [postId, currentUser, commentText], (err, result) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }

        res.json({ success: true, message: "Comment added successfully" });
    });
});

app.get("/comments/:postId", (req, res) => {
    const postId = req.params.postId;

    let query = `SELECT comments.*, users.username, users.profile_pic
        FROM comments
        JOIN users ON comments.user_id = users.id
        WHERE comments.post_id = ?
        ORDER BY comments.created_at ASC`;

    db.query(query, [postId], (err, allComments) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }

        res.json({ success: true, comments: allComments });
    });
});

app.post("/like", checkLogin, (req, res) => {
    const postId = req.body.postId;
    const currentUser = req.session.userId;

    let checkQuery = "SELECT * FROM likes WHERE post_id = ? AND user_id = ?";
    db.query(checkQuery, [postId, currentUser], (err, result) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }

        if (result.length > 0) {
            return res.json({ success: false, message: "You already liked this post" });
        }

        let insertQuery = "INSERT INTO likes (post_id, user_id) VALUES (?, ?)";
        db.query(insertQuery, [postId, currentUser], (err, result) => {
            if (err) {
                console.log(err);
                return res.json({ success: false, message: "Database Error" });
            }

            res.json({ success: true, message: "Post liked" });
        });
    });
});

app.delete("/like", checkLogin, (req, res) => {
    const postId = req.body.postId;
    const currentUser = req.session.userId;

    let query = "DELETE FROM likes WHERE post_id = ? AND user_id = ?";
    db.query(query, [postId, currentUser], (err, result) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }

        res.json({ success: true, message: "Post unliked" });
    });
});

app.post("/follow", checkLogin, (req, res) => {
    const followingId = req.body.followingId;
    const currentUser = req.session.userId;

    if (followingId == currentUser) {
        return res.json({ success: false, message: "You cannot follow yourself" });
    }

    let checkQuery = "SELECT * FROM followers WHERE follower_id = ? AND following_id = ?";
    db.query(checkQuery, [currentUser, followingId], (err, result) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }

        if (result.length > 0) {
            return res.json({ success: false, message: "You already follow this user" });
        }

        let followUser = "INSERT INTO followers (follower_id, following_id) VALUES (?, ?)";
        db.query(followUser, [currentUser, followingId], (err, result) => {
            if (err) {
                console.log(err);
                return res.json({ success: false, message: "Database Error" });
            }

            res.json({ success: true, message: "Followed successfully" });
        });
    });
});

app.delete("/follow", checkLogin, (req, res) => {
    const followingId = req.body.followingId;
    const currentUser = req.session.userId;

    let query = "DELETE FROM followers WHERE follower_id = ? AND following_id = ?";
    db.query(query, [currentUser, followingId], (err, result) => {
        if (err) {
            console.log(err);
            return res.json({ success: false, message: "Database Error" });
        }

        res.json({ success: true, message: "Unfollowed successfully" });
    });
});

app.use(function (req, res) {
    res.status(404).send("Page not found");
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
