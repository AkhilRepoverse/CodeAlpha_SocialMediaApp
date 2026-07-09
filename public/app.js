// ====================================================
// SocialHub - Frontend JavaScript
// This one file handles every page. At the bottom we
// check which page we are on and call the right function.
// ====================================================

// ---------------- Helper Functions ----------------

// simple helper to escape user text before putting it into the page
// (stops someone from breaking the page by typing html/script tags in a post)
function escapeHtml(text) {
    if (!text) return "";
    let div = document.createElement("div");
    div.innerText = text;
    return div.innerHTML;
}

// turns a mysql date into something like "2 hours ago"
function timeAgo(dateString) {
    const now = new Date();
    const posted = new Date(dateString);
    const diffMs = now - posted;
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSecs < 60) return "just now";
    if (diffMins < 60) return diffMins + (diffMins === 1 ? " minute ago" : " minutes ago");
    if (diffHours < 24) return diffHours + (diffHours === 1 ? " hour ago" : " hours ago");
    if (diffDays < 7) return diffDays + (diffDays === 1 ? " day ago" : " days ago");
    return posted.toLocaleDateString();
}

// works out the correct image url, falling back to the default avatar
function getImageUrl(fileName) {
    if (!fileName) {
        return "/uploads/default-avatar.png";
    }
    return "/uploads/" + fileName;
}

// asks the server who (if anyone) is currently logged in
async function getCurrentUser() {
    try {
        const response = await fetch("/currentuser");
        const data = await response.json();
        return data;
    } catch (err) {
        console.log(err);
        return { loggedIn: false };
    }
}

// ---------------- Navbar (feed.html + profile.html) ----------------

let loggedInUser = null;

async function setupNavbar() {
    const myProfileLink = document.getElementById("myProfileLink");
    const logoutBtn = document.getElementById("logoutBtn");

    const currentUserData = await getCurrentUser();

    if (!currentUserData.loggedIn) {
        window.location.href = "login.html";
        return null;
    }

    if (myProfileLink) {
        myProfileLink.href = "profile.html?id=" + currentUserData.user.id;
    }

    if (logoutBtn) {
        logoutBtn.addEventListener("click", async function (e) {
            e.preventDefault();
            await fetch("/logout");
            window.location.href = "login.html";
        });
    }

    setupSearch();

    return currentUserData.user;
}

function setupSearch() {
    const searchInput = document.getElementById("searchInput");
    const searchResults = document.getElementById("searchResults");

    if (!searchInput) return;

    let searchTimer;

    searchInput.addEventListener("input", function () {
        clearTimeout(searchTimer);
        const query = searchInput.value.trim();

        if (query === "") {
            searchResults.style.display = "none";
            searchResults.innerHTML = "";
            return;
        }

        // wait a little bit so we are not sending a request on every keystroke
        searchTimer = setTimeout(async function () {
            try {
                const response = await fetch("/search?query=" + encodeURIComponent(query));
                const data = await response.json();

                if (data.success && data.users.length > 0) {
                    let html = "";
                    data.users.forEach(function (userItem) {
                        html += `<a href="profile.html?id=${userItem.id}" class="list-group-item list-group-item-action d-flex align-items-center gap-2">
                            <img src="${getImageUrl(userItem.profile_pic)}" style="width:32px;height:32px;border-radius:50%;object-fit:cover;">
                            <span>${escapeHtml(userItem.name)} <span class="text-muted">@${escapeHtml(userItem.username)}</span></span>
                        </a>`;
                    });
                    searchResults.innerHTML = html;
                } else {
                    searchResults.innerHTML = `<div class="list-group-item text-muted">No users found</div>`;
                }
                searchResults.style.display = "block";
            } catch (err) {
                console.log(err);
            }
        }, 300);
    });

    // hide the dropdown when clicking anywhere else on the page
    document.addEventListener("click", function (e) {
        if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
            searchResults.style.display = "none";
        }
    });
}

// ---------------- Index Page ----------------

async function initIndexPage() {
    const currentUserData = await getCurrentUser();
    if (currentUserData.loggedIn) {
        window.location.href = "feed.html";
    }
}

// ---------------- Register Page ----------------

function initRegisterPage() {
    const registerForm = document.getElementById("registerForm");

    registerForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const userData = {
            name: document.getElementById("regName").value,
            username: document.getElementById("regUsername").value,
            email: document.getElementById("regEmail").value,
            password: document.getElementById("regPassword").value,
            bio: document.getElementById("regBio").value
        };

        try {
            const response = await fetch("/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(userData)
            });

            const data = await response.json();
            alert(data.message);

            if (data.success) {
                window.location.href = "login.html";
            }
        } catch (err) {
            console.log(err);
            alert("Something went wrong. Please try again.");
        }
    });
}

// ---------------- Login Page ----------------

function initLoginPage() {
    const loginForm = document.getElementById("loginForm");

    loginForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const loginData = {
            username: document.getElementById("loginUsername").value,
            password: document.getElementById("loginPassword").value
        };

        try {
            const response = await fetch("/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(loginData)
            });

            const data = await response.json();

            if (data.success) {
                window.location.href = "feed.html";
            } else {
                alert(data.message);
            }
        } catch (err) {
            console.log(err);
            alert("Something went wrong. Please try again.");
        }
    });
}

// ---------------- Feed Page ----------------

async function initFeedPage() {
    loggedInUser = await setupNavbar();
    if (!loggedInUser) return;

    loadPosts();

    const createPostForm = document.getElementById("createPostForm");
    createPostForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const caption = document.getElementById("postCaption").value;
        const imageFile = document.getElementById("postImage").files[0];

        const formData = new FormData();
        formData.append("caption", caption);
        if (imageFile) {
            formData.append("postImage", imageFile);
        }

        try {
            const response = await fetch("/posts", {
                method: "POST",
                body: formData
            });

            const data = await response.json();
            alert(data.message);

            if (data.success) {
                createPostForm.reset();
                loadPosts();
            }
        } catch (err) {
            console.log(err);
            alert("Something went wrong while posting.");
        }
    });
}

async function loadPosts() {
    const feedContainer = document.getElementById("feedContainer");

    try {
        const response = await fetch("/posts");
        const data = await response.json();

        if (!data.success) {
            feedContainer.innerHTML = `<p class="text-center text-muted">Could not load posts.</p>`;
            return;
        }

        const allPosts = data.posts;

        if (allPosts.length === 0) {
            feedContainer.innerHTML = `<p class="text-center text-muted">No posts yet. Be the first to post something!</p>`;
            return;
        }

        feedContainer.innerHTML = "";
        allPosts.forEach(function (postData) {
            feedContainer.innerHTML += buildPostCard(postData);
        });

        attachPostEventListeners();
    } catch (err) {
        console.log(err);
        feedContainer.innerHTML = `<p class="text-center text-muted">Could not load posts.</p>`;
    }
}

// builds the html for one post card - used on both feed.html and profile.html
function buildPostCard(postData) {
    const heartClass = postData.likedByMe ? "bi-heart-fill" : "bi-heart";
    const likedClass = postData.likedByMe ? "liked" : "";

    let deleteButton = "";
    if (postData.isOwnPost) {
        deleteButton = `<button class="btn btn-sm btn-outline-danger ms-auto delete-post-btn" data-post-id="${postData.id}">
            <i class="bi bi-trash"></i>
        </button>`;
    }

    let imageHtml = "";
    if (postData.image) {
        imageHtml = `<img src="${getImageUrl(postData.image)}" class="post-image" alt="post image">`;
    }

    return `
    <div class="card post-card mb-3" data-post-id="${postData.id}">
        <div class="card-body">
            <div class="d-flex align-items-center">
                <a href="profile.html?id=${postData.user_id}">
                    <img src="${getImageUrl(postData.profile_pic)}" class="avatar-img me-2" alt="profile">
                </a>
                <div>
                    <a href="profile.html?id=${postData.user_id}" class="fw-bold text-decoration-none text-dark">${escapeHtml(postData.username)}</a>
                    <div class="post-time">${timeAgo(postData.created_at)}</div>
                </div>
                ${deleteButton}
            </div>

            <p class="post-caption">${escapeHtml(postData.caption)}</p>
            ${imageHtml}

            <div class="post-actions d-flex gap-3">
                <button class="btn btn-sm like-btn ${likedClass}" data-post-id="${postData.id}">
                    <i class="bi ${heartClass}"></i> <span class="like-count">${postData.totalLikes}</span>
                </button>
                <button class="btn btn-sm comment-toggle-btn" data-post-id="${postData.id}">
                    <i class="bi bi-chat-fill"></i> <span class="comment-count">${postData.totalComments}</span>
                </button>
            </div>

            <div class="comments-section mt-2" id="comments-${postData.id}" style="display:none;">
                <div class="comment-list mb-2"></div>
                <form class="d-flex gap-2 add-comment-form" data-post-id="${postData.id}">
                    <input type="text" class="form-control form-control-sm" placeholder="Write a comment...">
                    <button class="btn btn-sm btn-primary" type="submit">Post</button>
                </form>
            </div>
        </div>
    </div>`;
}

// adds click/submit handlers to every post card currently on the page
// (called again every time new post cards get added to the page)
function attachPostEventListeners() {

    // like / unlike
    document.querySelectorAll(".like-btn").forEach(function (btn) {
        btn.onclick = async function () {
            const postId = btn.getAttribute("data-post-id");
            const isLiked = btn.classList.contains("liked");

            try {
                const response = await fetch("/like", {
                    method: isLiked ? "DELETE" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ postId: postId })
                });

                const data = await response.json();

                if (data.success) {
                    const icon = btn.querySelector("i");
                    const countSpan = btn.querySelector(".like-count");
                    let currentCount = parseInt(countSpan.innerText);

                    if (isLiked) {
                        btn.classList.remove("liked");
                        icon.classList.remove("bi-heart-fill");
                        icon.classList.add("bi-heart");
                        countSpan.innerText = currentCount - 1;
                    } else {
                        btn.classList.add("liked");
                        icon.classList.remove("bi-heart");
                        icon.classList.add("bi-heart-fill");
                        countSpan.innerText = currentCount + 1;
                    }
                }
            } catch (err) {
                console.log(err);
            }
        };
    });

    // toggle comment section open/closed + load comments the first time
    document.querySelectorAll(".comment-toggle-btn").forEach(function (btn) {
        btn.onclick = function () {
            const postId = btn.getAttribute("data-post-id");
            const commentsSection = document.getElementById("comments-" + postId);

            if (commentsSection.style.display === "none") {
                commentsSection.style.display = "block";
                loadComments(postId);
            } else {
                commentsSection.style.display = "none";
            }
        };
    });

    // add a new comment
    document.querySelectorAll(".add-comment-form").forEach(function (form) {
        form.onsubmit = async function (e) {
            e.preventDefault();

            const postId = form.getAttribute("data-post-id");
            const input = form.querySelector("input");
            const commentText = input.value.trim();

            if (commentText === "") return;

            try {
                const response = await fetch("/comments", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ postId: postId, commentText: commentText })
                });

                const data = await response.json();

                if (data.success) {
                    input.value = "";
                    loadComments(postId);

                    // bump up the comment count shown on the button
                    const postCard = document.querySelector('.card[data-post-id="' + postId + '"]');
                    const countSpan = postCard.querySelector(".comment-count");
                    countSpan.innerText = parseInt(countSpan.innerText) + 1;
                } else {
                    alert(data.message);
                }
            } catch (err) {
                console.log(err);
            }
        };
    });

    // delete a post
    document.querySelectorAll(".delete-post-btn").forEach(function (btn) {
        btn.onclick = async function () {
            const postId = btn.getAttribute("data-post-id");

            if (!confirm("Are you sure you want to delete this post?")) return;

            try {
                const response = await fetch("/posts/" + postId, { method: "DELETE" });
                const data = await response.json();

                if (data.success) {
                    const postCard = document.querySelector('.card[data-post-id="' + postId + '"]');
                    if (postCard) postCard.remove();
                } else {
                    alert(data.message);
                }
            } catch (err) {
                console.log(err);
            }
        };
    });
}

async function loadComments(postId) {
    const commentsSection = document.getElementById("comments-" + postId);
    const commentList = commentsSection.querySelector(".comment-list");

    commentList.innerHTML = `<p class="text-muted small mb-1">Loading comments...</p>`;

    try {
        const response = await fetch("/comments/" + postId);
        const data = await response.json();

        if (!data.success || data.comments.length === 0) {
            commentList.innerHTML = `<p class="text-muted small mb-1">No comments yet.</p>`;
            return;
        }

        let html = "";
        data.comments.forEach(function (commentData) {
            html += `<div class="comment-item">
                <a href="profile.html?id=${commentData.user_id}" class="fw-bold text-decoration-none text-dark">${escapeHtml(commentData.username)}</a>
                ${escapeHtml(commentData.comment_text)}
            </div>`;
        });

        commentList.innerHTML = html;
    } catch (err) {
        console.log(err);
        commentList.innerHTML = `<p class="text-muted small mb-1">Could not load comments.</p>`;
    }
}

// ---------------- Profile Page ----------------

async function initProfilePage() {
    loggedInUser = await setupNavbar();
    if (!loggedInUser) return;

    const urlParams = new URLSearchParams(window.location.search);
    let profileId = urlParams.get("id");

    if (!profileId) {
        profileId = loggedInUser.id;
    }

    loadProfile(profileId);
}

async function loadProfile(profileId) {
    const loadingText = document.getElementById("profileLoadingText");
    const headerContent = document.getElementById("profileHeaderContent");

    try {
        const response = await fetch("/profile/" + profileId);
        const data = await response.json();

        if (!data.success) {
            loadingText.innerText = "User not found.";
            return;
        }

        loadingText.style.display = "none";
        headerContent.style.display = "block";

        document.getElementById("profilePicImg").src = getImageUrl(data.user.profile_pic);
        document.getElementById("profileName").innerText = data.user.name;
        document.getElementById("profileUsername").innerText = "@" + data.user.username;
        document.getElementById("profileBio").innerText = data.user.bio || "";
        document.getElementById("postsCount").innerText = data.totalPosts;
        document.getElementById("followersCount").innerText = data.followersCount;
        document.getElementById("followingCount").innerText = data.followingCount;

        const followBtn = document.getElementById("followBtn");
        const editProfileBtn = document.getElementById("editProfileBtn");

        if (data.isOwnProfile) {
            editProfileBtn.style.display = "inline-block";
            followBtn.style.display = "none";
            setupEditProfile(data.user);
        } else {
            followBtn.style.display = "inline-block";
            editProfileBtn.style.display = "none";
            setFollowButtonState(followBtn, data.isFollowing);
            setupFollowButton(followBtn, profileId);
        }

        renderProfilePosts(data.posts);
    } catch (err) {
        console.log(err);
        loadingText.innerText = "Could not load profile.";
    }
}

function setupFollowButton(followBtn, profileId) {
    followBtn.onclick = async function () {
        const currentlyFollowing = followBtn.classList.contains("following");

        try {
            const response = await fetch("/follow", {
                method: currentlyFollowing ? "DELETE" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ followingId: profileId })
            });

            const followData = await response.json();

            if (followData.success) {
                setFollowButtonState(followBtn, !currentlyFollowing);

                const followersCountEl = document.getElementById("followersCount");
                let currentCount = parseInt(followersCountEl.innerText);
                followersCountEl.innerText = currentlyFollowing ? currentCount - 1 : currentCount + 1;
            } else {
                alert(followData.message);
            }
        } catch (err) {
            console.log(err);
        }
    };
}

function setFollowButtonState(followBtn, isFollowing) {
    if (isFollowing) {
        followBtn.classList.add("following");
        followBtn.classList.remove("btn-primary");
        followBtn.classList.add("btn-outline-secondary");
        followBtn.innerHTML = `<i class="bi bi-person-check-fill"></i> Following`;
    } else {
        followBtn.classList.remove("following");
        followBtn.classList.remove("btn-outline-secondary");
        followBtn.classList.add("btn-primary");
        followBtn.innerHTML = `<i class="bi bi-person-plus-fill"></i> Follow`;
    }
}

function setupEditProfile(userData) {
    const editBtn = document.getElementById("editProfileBtn");
    const editSection = document.getElementById("editProfileSection");
    const cancelBtn = document.getElementById("cancelEditBtn");
    const editForm = document.getElementById("editProfileForm");

    editBtn.onclick = function () {
        document.getElementById("editName").value = userData.name;
        document.getElementById("editBio").value = userData.bio || "";
        editSection.style.display = "block";
    };

    cancelBtn.onclick = function () {
        editSection.style.display = "none";
    };

    editForm.onsubmit = async function (e) {
        e.preventDefault();

        const formData = new FormData();
        formData.append("name", document.getElementById("editName").value);
        formData.append("bio", document.getElementById("editBio").value);

        const picFile = document.getElementById("editProfilePic").files[0];
        if (picFile) {
            formData.append("profilePic", picFile);
        }

        try {
            const response = await fetch("/profile/update", {
                method: "PUT",
                body: formData
            });

            const data = await response.json();
            alert(data.message);

            if (data.success) {
                editSection.style.display = "none";
                loadProfile(userData.id);
            }
        } catch (err) {
            console.log(err);
            alert("Something went wrong while updating profile.");
        }
    };
}

function renderProfilePosts(posts) {
    const container = document.getElementById("profilePostsContainer");

    if (posts.length === 0) {
        container.innerHTML = `<p class="text-center text-muted">No posts yet.</p>`;
        return;
    }

    container.innerHTML = "";
    posts.forEach(function (postData) {
        container.innerHTML += buildPostCard(postData);
    });

    attachPostEventListeners();
}

// ====================================================
// Figure out which page we are on and run its code
// ====================================================
document.addEventListener("DOMContentLoaded", function () {
    if (document.getElementById("registerForm")) {
        initRegisterPage();
    } else if (document.getElementById("loginForm")) {
        initLoginPage();
    } else if (document.getElementById("feedContainer")) {
        initFeedPage();
    } else if (document.getElementById("profilePostsContainer")) {
        initProfilePage();
    } else if (document.body) {
        initIndexPage();
    }
});
