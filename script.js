import {
  registerNewUser,
  loginUser,
  logoutUser,
  createTodo,
  getTodos,
  deleteTodo,
  editTodo,
} from "./modules/httpHelpers.js";
import {
  clearTodosList,
  resetAllForms,
  restoreLoginState,
} from "./modules/resetHelpers.js";
import {
  getCookie,
  saveCookie,
  clearAuthCookies,
} from "./modules/cookieHelpers.js";

window.addEventListener("DOMContentLoaded", restoreLoginState);

////// Selectors //////

const authUserLabel = document.querySelector("#authUserLabel");
const logoutButton = document.querySelector("#logoutButton");
const tabLogin = document.querySelector("#tabLogin");
const tabRegister = document.querySelector("#tabRegister");
const tabTodos = document.querySelector("#tabTodos");
const loginSection = document.querySelector("#loginSection");
const registerSection = document.querySelector("#registerSection");
const todosSection = document.querySelector("#todosSection");
const loginForm = document.querySelector("#loginForm");
const registerForm = document.querySelector("#registerForm");
const todoForm = document.querySelector("#todoForm");
const globalMessage = document.querySelector("#globalMessage");
const todosList = document.querySelector("#todosList");

/// EVENT LISTENERS ///

// Register
registerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = registerForm.querySelector("#registerUsername").value;
  const password = registerForm.querySelector("#registerPassword").value;
  if (registerNewUser(username, password)) {
    registerForm.reset();
  }
});

// Login
loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = loginForm.querySelector("#loginUsername").value;
  const password = loginForm.querySelector("#loginPassword").value;
  if (loginUser(username, password)) {
    loginForm.reset();
  }
});

// Create Todo
todoForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const todoTitle = todoForm.querySelector("#todoTitle").value;
  const todoDescription = todoForm.querySelector("#todoDescription").value;
  if (createTodo(todoTitle, todoDescription)) {
    todoForm.reset();
  }
});

// Edit Todo

// Logout
logoutButton.addEventListener("click", (e) => {
  logoutUser();
  resetAllForms();
});

//// NAVIGATION TABS ////
// login tab
tabLogin.addEventListener("click", (e) => {
  e.preventDefault();
  if (tabLogin.classList.contains("active")) return;

  tabLogin.classList.add("active");
  tabRegister.classList.remove("active");
  tabTodos.classList.remove("active");
  loginSection.classList.remove("hidden");
  registerSection.classList.add("hidden");
  todosSection.classList.add("hidden");
  globalMessage.classList = "hidden";
  clearTodosList();
});

// register tab
tabRegister.addEventListener("click", (e) => {
  e.preventDefault();
  if (tabRegister.classList.contains("active")) return;

  tabLogin.classList.remove("active");
  tabRegister.classList.add("active");
  tabTodos.classList.remove("active");
  loginSection.classList.add("hidden");
  registerSection.classList.remove("hidden");
  todosSection.classList.add("hidden");
  globalMessage.classList = "hidden";
  clearTodosList();
});

// todos tab
tabTodos.addEventListener("click", (e) => {
  e.preventDefault();
  if (tabTodos.classList.contains("active")) return;
  if (tabTodos.classList.contains("disabled")) return;

  tabLogin.classList.remove("active");
  tabRegister.classList.remove("active");
  tabTodos.classList.add("active");
  todosSection.classList.remove("hidden");
  registerSection.classList.add("hidden");
  loginSection.classList.add("hidden");
  globalMessage.classList = "hidden";

  let todosList = getTodos();
  console.log(todosList);
});
