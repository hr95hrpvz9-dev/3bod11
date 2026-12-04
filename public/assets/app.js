async function apiPost(path, data) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

function showError(el, message) {
  el.textContent = message;
  el.classList.add("show");
}

function hideError(el) {
  el.classList.remove("show");
}

const registerForm = document.getElementById("register-form");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById("form-error");
    hideError(errorBox);
    const username = document.getElementById("username").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    const { ok, body } = await apiPost("/api/auth/register", { username, email, password });
    if (!ok) {
      showError(errorBox, body.error || "تعذر إنشاء الحساب");
      return;
    }
    window.location.href = "/dashboard.html";
  });
}

const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById("form-error");
    hideError(errorBox);
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    const { ok, body } = await apiPost("/api/auth/login", { username, password });
    if (!ok) {
      showError(errorBox, body.error || "بيانات الدخول غير صحيحة");
      return;
    }
    window.location.href = "/dashboard.html";
  });
}

async function guardDashboard() {
  const box = document.getElementById("dash-user");
  if (!box) return;
  const res = await fetch("/api/auth/me");
  if (!res.ok) {
    window.location.href = "/login.html";
    return;
  }
  const { user } = await res.json();
  box.textContent = user.username;
}

guardDashboard();

const logoutBtn = document.getElementById("logout-btn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async (e) => {
    e.preventDefault();
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login.html";
  });
}
