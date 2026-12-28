const whatsappForm = document.querySelector("#whatsapp-form");

whatsappForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const fields = new FormData(whatsappForm);
  const message = [
    "Hi Wind Ads, I’d like to enquire about your services.",
    "",
    `Name: ${fields.get("name").trim()}`,
    `Service: ${fields.get("service")}`,
    `Place: ${fields.get("place").trim()}`,
  ].join("\n");
  const whatsapp = new URL(whatsappForm.action);
  whatsapp.searchParams.set("text", message);
  window.location.assign(whatsapp.href);
});

whatsappForm.querySelector('button[type="submit"]').disabled = false;
