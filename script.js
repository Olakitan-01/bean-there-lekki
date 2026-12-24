const menuButton = document.querySelector("[data-nav-toggle]");
const siteNav = document.getElementById("site-nav");
if (menuButton && siteNav) {
  const setMenu = (open) => {
    siteNav.classList.toggle("is-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
  };
  menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
  siteNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
      setMenu(false);
      menuButton.focus();
    }
  });
}

const here = location.pathname.replace(/\/$/, "") || "/";
for (const link of document.querySelectorAll("#site-nav a")) {
  const url = new URL(link.href);
  if (!url.hash && (url.pathname.replace(/\/$/, "") || "/") === here) link.setAttribute("aria-current", "page");
}

const now = new Date();
const today = now.getDay();
for (const row of document.querySelectorAll("[data-day]")) {
  if (!row.dataset.day.split(",").map(Number).includes(today)) continue;
  row.classList.add("is-today");
  row.setAttribute("aria-current", "date");
  const day = row.querySelector(".day");
  if (day) day.insertAdjacentHTML("beforeend", '<span class="today-badge">Today</span>');
}

const hoursOn = (day) => {
  const row = [...document.querySelectorAll("[data-hours][data-day]")].find((r) => r.dataset.day.split(",").map(Number).includes(day));
  const value = row?.dataset.hours ?? "";
  const hours = value.split("-").map(Number);
  return hours.length === 2 && hours.every(Number.isFinite) ? hours : null;
};
const clock = (hour) => {
  const minutes = Math.round((hour % 1) * 60);
  return (Math.floor(hour) % 12 || 12) + (minutes ? ":" + String(minutes).padStart(2, "0") : "") + (hour < 12 ? "am" : "pm");
};
const pills = document.querySelectorAll("[data-open-status]");
if (pills.length && document.querySelector("[data-hours]")) {
  const open = hoursOn(today);
  const hour = now.getHours() + now.getMinutes() / 60;
  let text;
  if (open && hour >= open[0] && hour < open[1]) text = `Open now · until ${clock(open[1])}`;
  else if (open && hour < open[0]) text = `Opens today at ${clock(open[0])}`;
  else {
    const next = hoursOn((today + 1) % 7);
    text = next ? `Closed now · opens tomorrow at ${clock(next[0])}` : "Closed now";
  }
  for (const pill of pills) {
    pill.classList.add(text.startsWith("Open now") ? "is-open" : "is-closed");
    pill.querySelector(".status-text").textContent = text;
  }
}

const chips = [...document.querySelectorAll(".menu-nav a[href^='#']")];
if (chips.length && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const chip = chips.find((a) => a.getAttribute("href") === `#${entry.target.id}`);
      if (!chip) continue;
      chips.forEach((a) => a.classList.toggle("is-active", a === chip));
      chip.closest("ul").scrollTo({ left: chip.offsetLeft - 16, behavior: "smooth" });
    }
  }, { rootMargin: "-40% 0px -55% 0px" });
  for (const chip of chips) {
    const section = document.getElementById(chip.getAttribute("href").slice(1));
    if (section) observer.observe(section);
  }
}

const order = document.querySelector("[data-order]");
if (order) {
  const inputs = [...order.querySelectorAll("input[data-price]")];
  const tabs = [...order.querySelectorAll("[data-tab]")];
  const groups = [...order.querySelectorAll("[data-group]")];
  const submit = order.querySelector("[data-order-submit]");
  const currency = order.dataset.currency ?? "";
  const money = (amount) => currency + amount.toFixed(2);
  const qtyOf = (input) => Math.max(0, Math.min(20, parseInt(input.value, 10) || 0));
  const setQty = (input, qty) => {
    input.value = Math.max(0, Math.min(20, qty)) || "";
  };

  const show = (id) => {
    tabs.forEach((tab) => tab.setAttribute("aria-pressed", String(tab.dataset.tab === id)));
    groups.forEach((group) => (group.hidden = group.id !== id));
  };

  const update = () => {
    let count = 0;
    let total = 0;
    const lines = [];
    for (const input of inputs) {
      const qty = qtyOf(input);
      const line = qty * Number(input.dataset.price);
      input.closest("li").querySelector("[data-line]").textContent = money(line);
      if (!qty) continue;
      count += qty;
      total += line;
      lines.push(`${qty} × ${order.querySelector(`label[for="${input.id}"]`).textContent}`);
    }
    order.querySelector("[data-subtotal]").textContent = money(total);
    order.querySelector("[data-total]").textContent = money(total);
    order.querySelector("[data-total-field]").value = count ? money(total) : "";
    order.querySelector("[data-item-count]").textContent = count ? `${count} ${count === 1 ? "item" : "items"} for pickup` : "Nothing here yet";
    order.querySelector("[data-summary]").textContent = count ? lines.join(", ") : "Nothing chosen yet: use the + buttons to add something.";
    submit.textContent = count ? `Place pickup order · ${money(total)}` : "Place pickup order";
    submit.setCustomValidity(count ? "" : "Add at least one item to your order.");
  };

  order.addEventListener("click", (event) => {
    const step = event.target.closest("[data-step]");
    const add = event.target.closest("[data-add-item]");
    if (step) setQty(step.parentElement.querySelector("input"), qtyOf(step.parentElement.querySelector("input")) + Number(step.dataset.step));
    if (add) {
      const input = document.getElementById(add.dataset.addItem);
      if (input) setQty(input, qtyOf(input) + 1);
      add.classList.add("is-added");
      setTimeout(() => add.classList.remove("is-added"), 1200);
    }
    if (step || add) update();
  });
  order.addEventListener("input", update);
  order.addEventListener("change", (event) => {
    if (event.target.matches("input[data-price]")) setQty(event.target, qtyOf(event.target));
  });
  order.addEventListener("reset", () => setTimeout(update));
  tabs.forEach((tab) => tab.addEventListener("click", () => show(tab.dataset.tab)));

  const tabBar = order.querySelector("[data-tabs]");
  if (tabBar && tabs.length) {
    tabBar.hidden = false;
    const picked = inputs.find((input) => `#${input.id}` === location.hash);
    if (picked) {
      if (!qtyOf(picked)) setQty(picked, 1);
      show(picked.closest("[data-group]").id);
      picked.scrollIntoView({ block: "center" });
      picked.focus({ preventScroll: true });
    } else show(tabs[0].dataset.tab);
  }
  update();
}
