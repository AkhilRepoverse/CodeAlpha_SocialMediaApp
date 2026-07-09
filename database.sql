
CREATE DATABASE IF NOT EXISTS social_media_db;

USE social_media_db;

DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS likes;
DROP TABLE IF EXISTS followers;
DROP TABLE IF EXISTS posts;
DROP TABLE IF EXISTS users;


CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    bio VARCHAR(255) DEFAULT '',
    profile_pic VARCHAR(255) DEFAULT 'default-avatar.png',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE posts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    caption TEXT,
    image VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    post_id INT NOT NULL,
    user_id INT NOT NULL,
    comment_text VARCHAR(500) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE likes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    post_id INT NOT NULL,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY one_like_per_user (post_id, user_id)
);
CREATE TABLE followers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    follower_id INT NOT NULL,
    following_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY one_follow_only (follower_id, following_id)
);

INSERT INTO users (name, username, email, password, bio, profile_pic) VALUES
('Rahul Sharma', 'rahul_sharma', 'rahul@example.com', '$2b$10$47atJrf7HcO4iQGjedwJ1O2.J60auhrN7.AC8S0qBMdWLeJFrk/PC', 'B.Tech CSE student | Love coding and cricket', 'default-avatar.png'),
('Priya Verma', 'priya_verma', 'priya@example.com', '$2b$10$47atJrf7HcO4iQGjedwJ1O2.J60auhrN7.AC8S0qBMdWLeJFrk/PC', 'Foodie | Traveler | Web Developer', 'default-avatar.png'),
('Amit Kumar', 'amit_kumar', 'amit@example.com', '$2b$10$47atJrf7HcO4iQGjedwJ1O2.J60auhrN7.AC8S0qBMdWLeJFrk/PC', 'Competitive programmer and tech blogger', 'default-avatar.png'),
('Sneha Singh', 'sneha_singh', 'sneha@example.com', '$2b$10$47atJrf7HcO4iQGjedwJ1O2.J60auhrN7.AC8S0qBMdWLeJFrk/PC', 'Photography + Music + Chai', 'default-avatar.png'),
('Vikram Rao', 'vikram_rao', 'vikram@example.com', '$2b$10$47atJrf7HcO4iQGjedwJ1O2.J60auhrN7.AC8S0qBMdWLeJFrk/PC', 'Final year student, building cool projects', 'default-avatar.png');

INSERT INTO posts (user_id, caption, image, created_at) VALUES
(1, 'Just finished my first full stack project! Feeling proud.', NULL, NOW() - INTERVAL 5 DAY),
(2, 'College fest was amazing this year, met so many new people.', NULL, NOW() - INTERVAL 4 DAY),
(3, 'Finally solved that DP problem I was stuck on for 3 days.', NULL, NOW() - INTERVAL 3 DAY),
(1, 'Weekend trip with friends, needed this break from assignments.', NULL, NOW() - INTERVAL 2 DAY),
(4, 'New semester, new goals. Let us do this!', NULL, NOW() - INTERVAL 1 DAY),
(5, 'Exploring Node.js and MySQL for my mini project submission.', NULL, NOW());

INSERT INTO comments (post_id, user_id, comment_text) VALUES
(1, 2, 'Congrats! Which stack did you use?'),
(1, 3, 'Nice work bro, keep it up'),
(2, 1, 'Looked so much fun, wish I could come'),
(3, 5, 'DP problems are the worst, well done for solving it'),
(5, 3, 'All the best for your project!');

INSERT INTO likes (post_id, user_id) VALUES
(1, 2), (1, 3), (1, 4),
(2, 1), (2, 5),
(3, 1), (3, 2), (3, 4), (3, 5),
(5, 2);
INSERT INTO followers (follower_id, following_id) VALUES
(2, 1), (3, 1), (4, 1),
(1, 2), (5, 2),
(1, 3), (2, 3),
(1, 5);
