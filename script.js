const API_BASE = "http://localhost:3000";

/* Cookie Helpers */
const setCookie = (name, value, days) => {
  let expires = "";
  if (days) {
    const date = new Date();
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
    expires = "; expires=" + date.toUTCString();
  }
  document.cookie =
    name + "=" + encodeURIComponent(value) + expires + "; path=/";
};

const getCookie = (name) => {
  const nameEQ = name + "=";
  const ca = document.cookie.split(";");
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === " ") c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0)
      return decodeURIComponent(c.substring(nameEQ.length, c.length));
  }
  return null;
};

const eraseCookie = (name) => {
  document.cookie = name + "=; Max-Age=-99999999; path=/";
};

/* Auth State */
let currentUser = null; // { id, username, token }

function loadAuthFromCookie() {
  const token = getCookie("authToken");
  const username = getCookie("authUsername");
  const userId = getCookie("authUserId");
  if (token && username && userId) {
    currentUser = { id: parseInt(userId, 10), username, token };
  } else {
    currentUser = null;
  }
  updateAuthUI();
}

function saveAuthToCookie(user) {
  setCookie("authToken", user.token, 7);
  setCookie("authUsername", user.username, 7);
  setCookie("authUserId", String(user.id), 7);
  currentUser = user;
  updateAuthUI();
}

function clearAuth() {
  eraseCookie("authToken");
  eraseCookie("authUsername");
  eraseCookie("authUserId");
  currentUser = null;
  updateAuthUI();
}

function updateAuthUI() {
  const authUserLabel = document.getElementById("authUserLabel");
  const logoutBtn = document.getElementById("logoutBtn");
  if (currentUser && currentUser.token) {
    authUserLabel.textContent = "Logged in as: " + currentUser.username;
    logoutBtn.disabled = false;
  } else {
    authUserLabel.textContent = "Not logged in";
    logoutBtn.disabled = true;
  }
}

/* UI Elements */
const tabLogin = document.getElementById("tabLogin");
const tabRegister = document.getElementById("tabRegister");
const tabTodos = document.getElementById("tabTodos");

const loginSection = document.getElementById("loginSection");
const registerSection = document.getElementById("registerSection");
const todosSection = document.getElementById("todosSection");

const globalMessage = document.getElementById("globalMessage");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const logoutBtn = document.getElementById("logoutBtn");

const todoForm = document.getElementById("todoForm");
const todoIdInput = document.getElementById("todoId");
const todoTitleInput = document.getElementById("todoTitle");
const todoDescriptionInput = document.getElementById("todoDescription");
const todoCompletedInput = document.getElementById("todoCompleted");
const todoSubmitBtn = document.getElementById("todoSubmitBtn");
const todoCancelEditBtn = document.getElementById("todoCancelEditBtn");
const todosList = document.getElementById("todosList");
const refreshTodosBtn = document.getElementById("refreshTodosBtn");

function showMessage(text, type) {
  globalMessage.textContent = text;
  globalMessage.classList.remove("hidden", "error", "success");
  if (type === "error") globalMessage.classList.add("error");
  if (type === "success") globalMessage.classList.add("success");
}

function clearMessage() {
  globalMessage.textContent = "";
  globalMessage.classList.add("hidden");
  globalMessage.classList.remove("error", "success");
}

/* Tab Handling */
function setActiveTab(tabName) {
  clearMessage();
  tabLogin.classList.remove("active");
  tabRegister.classList.remove("active");
  tabTodos.classList.remove("active");
  loginSection.classList.add("hidden");
  registerSection.classList.add("hidden");
  todosSection.classList.add("hidden");

  if (tabName === "login") {
    tabLogin.classList.add("active");
    loginSection.classList.remove("hidden");
  } else if (tabName === "register") {
    tabRegister.classList.add("active");
    registerSection.classList.remove("hidden");
  } else if (tabName === "todos") {
    tabTodos.classList.add("active");
    todosSection.classList.remove("hidden");
    if (!currentUser || !currentUser.token) {
      showMessage("You must be logged in to view todos.", "error");
    } else {
      fetchTodos();
    }
  }
}

tabLogin.addEventListener("click", function () {
  setActiveTab("login");
});
tabRegister.addEventListener("click", function () {
  setActiveTab("register");
});
tabTodos.addEventListener("click", function () {
  setActiveTab("todos");
});

async function apiRequest(path, options) {
  const url = API_BASE + path;
  const headers = options && options.headers ? options.headers : {};
  if (currentUser && currentUser.token) {
    headers["Authorization"] = "Bearer " + currentUser.token;
  }
  const finalOptions = Object.assign({}, options, { headers });
  const response = await fetch(url, finalOptions);
  let data = null;
  const contentType = response.headers.get("Content-Type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => null);
  }
  return { response, data };
}

/* Auth Actions */
loginForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  clearMessage();
  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value;

  if (!username || !password) {
    showMessage("Please enter username and password.", "error");
    return;
  }

  try {
    const { response, data } = await apiRequest("/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) {
      if (response.status === 401) {
        showMessage("Invalid credentials.", "error");
      } else {
        showMessage("Login failed. Status: " + response.status, "error");
      }
      return;
    }

    if (data && data.token) {
      saveAuthToCookie(data);
      showMessage("Login successful.", "success");
      setActiveTab("todos");
    } else {
      showMessage("Unexpected login response.", "error");
    }
  } catch (err) {
    showMessage("Error during login: " + err.message, "error");
  }
});

registerForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  clearMessage();
  const username = document.getElementById("registerUsername").value.trim();
  const password = document.getElementById("registerPassword").value;

  if (!username || !password) {
    showMessage("Please enter username and password.", "error");
    return;
  }

  try {
    const { response, data } = await apiRequest("/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (response.status === 400) {
      showMessage("Username already exists.", "error");
      return;
    }

    if (!response.ok) {
      showMessage("Registration failed. Status: " + response.status, "error");
      return;
    }

    if (data && data.token) {
      saveAuthToCookie(data);
      showMessage("Registration successful. You are now logged in.", "success");
      setActiveTab("todos");
    } else {
      showMessage("Unexpected registration response.", "error");
    }
  } catch (err) {
    showMessage("Error during registration: " + err.message, "error");
  }
});

logoutBtn.addEventListener("click", async function () {
  clearMessage();
  if (!currentUser || !currentUser.token) {
    clearAuth();
    setActiveTab("login");
    return;
  }
  try {
    const { response } = await apiRequest("/logout", {
      method: "POST",
    });
    if (!response.ok && response.status !== 401) {
      showMessage("Logout request failed (continuing locally).", "error");
    }
  } catch (err) {}
  clearAuth();
  showMessage("Logged out.", "success");
  setActiveTab("login");
});

/* Todo Actions */
async function fetchTodos() {
  if (!currentUser || !currentUser.token) {
    todosList.innerHTML = "";
    return;
  }
  try {
    const { response, data } = await apiRequest("/todos", {
      method: "GET",
    });
    if (response.status === 401) {
      showMessage("Unauthorized. Please log in again.", "error");
      clearAuth();
      setActiveTab("login");
      return;
    }
    if (!response.ok) {
      showMessage("Failed to fetch todos. Status: " + response.status, "error");
      return;
    }
    renderTodos(Array.isArray(data) ? data : []);
  } catch (err) {
    showMessage("Error fetching todos: " + err.message, "error");
  }
}

function renderTodos(todos) {
  todosList.innerHTML = "";
  if (!todos.length) {
    const li = document.createElement("li");
    li.textContent = "No todos yet.";
    todosList.appendChild(li);
    return;
  }

  todos.forEach((todo) => {
    const li = document.createElement("li");
    li.className = "todo-item" + (todo.completed ? " todo-completed" : "");
    li.dataset.id = todo.id;

    const mainDiv = document.createElement("div");
    mainDiv.className = "todo-main";

    const titleDiv = document.createElement("div");
    titleDiv.className = "todo-title";
    titleDiv.textContent = todo.title;

    const metaDiv = document.createElement("div");
    metaDiv.className = "todo-meta";
    const createdAt = todo.createdAt
      ? new Date(todo.createdAt).toLocaleString()
      : "";
    metaDiv.textContent =
      "Created: " +
      createdAt +
      " | Status: " +
      (todo.completed ? "Completed" : "Pending");

    const descDiv = document.createElement("div");
    descDiv.className = "todo-desc";
    descDiv.textContent = todo.description || "";

    mainDiv.appendChild(titleDiv);
    mainDiv.appendChild(metaDiv);
    mainDiv.appendChild(descDiv);

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "todo-actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.className = "btn-toggle";
    toggleBtn.textContent = todo.completed
      ? "Mark Incomplete"
      : "Mark Complete";
    toggleBtn.addEventListener("click", function () {
      toggleTodoCompletion(todo);
    });

    const editBtn = document.createElement("button");
    editBtn.className = "btn-edit";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", function () {
      startEditTodo(todo);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn-delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", function () {
      deleteTodo(todo.id);
    });

    actionsDiv.appendChild(toggleBtn);
    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(deleteBtn);

    li.appendChild(mainDiv);
    li.appendChild(actionsDiv);
    todosList.appendChild(li);
  });
}

todoForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  clearMessage();
  if (!currentUser || !currentUser.token) {
    showMessage("You must be logged in to manage todos.", "error");
    return;
  }

  const id = todoIdInput.value.trim();
  const title = todoTitleInput.value.trim();
  const description = todoDescriptionInput.value.trim();
  const completed = todoCompletedInput.checked;

  if (!title) {
    showMessage("Title is required.", "error");
    return;
  }

  const payload = { title, description };
  if (id) {
    payload.completed = completed;
  }

  try {
    if (!id) {
      // Create
      const { response, data } = await apiRequest("/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.status === 401) {
        showMessage("Unauthorized. Please log in again.", "error");
        clearAuth();
        setActiveTab("login");
        return;
      }
      if (!response.ok) {
        showMessage(
          "Failed to create todo. Status: " + response.status,
          "error",
        );
        return;
      }
      showMessage("Todo created successfully.", "success");
    } else {
      // Update
      const { response } = await apiRequest(
        "/todos/" + encodeURIComponent(id),
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (response.status === 404) {
        showMessage("Todo not found.", "error");
        return;
      }
      if (response.status === 401) {
        showMessage("Unauthorized. Please log in again.", "error");
        clearAuth();
        setActiveTab("login");
        return;
      }
      if (!response.ok) {
        showMessage(
          "Failed to update todo. Status: " + response.status,
          "error",
        );
        return;
      }
      showMessage("Todo updated successfully.", "success");
    }
    resetTodoForm();
    fetchTodos();
  } catch (err) {
    showMessage("Error saving todo: " + err.message, "error");
  }
});

function startEditTodo(todo) {
  clearMessage();
  todoIdInput.value = todo.id;
  todoTitleInput.value = todo.title || "";
  todoDescriptionInput.value = todo.description || "";
  todoCompletedInput.checked = !!todo.completed;
  todoSubmitBtn.textContent = "Update Todo";
  todoCancelEditBtn.classList.remove("hidden");
}

function resetTodoForm() {
  todoIdInput.value = "";
  todoTitleInput.value = "";
  todoDescriptionInput.value = "";
  todoCompletedInput.checked = false;
  todoSubmitBtn.textContent = "Add Todo";
  todoCancelEditBtn.classList.add("hidden");
}

todoCancelEditBtn.addEventListener("click", function () {
  resetTodoForm();
  clearMessage();
});

async function deleteTodo(id) {
  clearMessage();
  if (!currentUser || !currentUser.token) {
    showMessage("You must be logged in to delete todos.", "error");
    return;
  }
  if (!confirm("Are you sure you want to delete this todo?")) return;

  try {
    const { response } = await apiRequest("/todos/" + encodeURIComponent(id), {
      method: "DELETE",
    });
    if (response.status === 404) {
      showMessage("Todo not found.", "error");
      return;
    }
    if (response.status === 401) {
      showMessage("Unauthorized. Please log in again.", "error");
      clearAuth();
      setActiveTab("login");
      return;
    }
    if (!response.ok && response.status !== 204) {
      showMessage("Failed to delete todo. Status: " + response.status, "error");
      return;
    }
    showMessage("Todo deleted successfully.", "success");
    fetchTodos();
  } catch (err) {
    showMessage("Error deleting todo: " + err.message, "error");
  }
}

async function toggleTodoCompletion(todo) {
  clearMessage();
  if (!currentUser || !currentUser.token) {
    showMessage("You must be logged in to update todos.", "error");
    return;
  }
  const updated = {
    title: todo.title,
    description: todo.description,
    completed: !todo.completed,
  };
  try {
    const { response } = await apiRequest(
      "/todos/" + encodeURIComponent(todo.id),
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      },
    );
    if (response.status === 404) {
      showMessage("Todo not found.", "error");
      return;
    }
    if (response.status === 401) {
      showMessage("Unauthorized. Please log in again.", "error");
      clearAuth();
      setActiveTab("login");
      return;
    }
    if (!response.ok) {
      showMessage(
        "Failed to update todo status. Status: " + response.status,
        "error",
      );
      return;
    }
    fetchTodos();
  } catch (err) {
    showMessage("Error updating todo status: " + err.message, "error");
  }
}

refreshTodosBtn.addEventListener("click", function () {
  clearMessage();
  if (!currentUser || !currentUser.token) {
    showMessage("You must be logged in to view todos.", "error");
    return;
  }
  fetchTodos();
});

loadAuthFromCookie();
setActiveTab(currentUser && currentUser.token ? "todos" : "login");
