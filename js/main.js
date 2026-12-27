const form = document.querySelector("#contactForm");
const status = document.querySelector("#formStatus");
const recipient = document.querySelector("#contactEmail").getAttribute("href");

form.hidden = false;

form.addEventListener("input", (event) => {
  if (event.target === form.elements.message) {
    form.elements.message.setCustomValidity("");
  }
  status.textContent = "";
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const message = form.elements.message.value.trim();
  if (message.length < 3) {
    form.elements.message.setCustomValidity("Please tell us a little about your project.");
    form.elements.message.reportValidity();
    return;
  }

  const data = new FormData(form);
  const name = data.get("name").trim();
  const email = data.get("email").trim();
  const kind = data.get("kind") === "quote" ? "Quote request" : "Hello";
  const subject = kind + " from " + (name || "a Wind Ads website visitor");
  const body = [message, "", name, email].join("\n");

  window.location.href = recipient + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  status.textContent = "Send the draft from your email app when it opens.";
});
