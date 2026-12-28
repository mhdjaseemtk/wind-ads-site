{
  const form = document.querySelector("#form");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form), name = data.get("name").trim();
    const body = [data.get("message").trim(), "", name, data.get("email").trim()].join("\n");
    location.href = `mailto:windadsdigital@gmail.com?subject=${encodeURIComponent(`Enquiry from ${name || "a website visitor"}`)}&body=${encodeURIComponent(body)}`;
    document.querySelector("#status").textContent = "Send the draft from your email app when it opens.";
  });
}
