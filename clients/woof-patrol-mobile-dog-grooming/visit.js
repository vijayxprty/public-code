(() => {
  const form = document.querySelector("[data-service-form]");
  const serviceGroup = form.querySelector("[data-service-options]");
  const dateWrapper = form.querySelector("[data-visit-date]");
  const dateInput = form.elements.date;
  const button = form.querySelector("[data-visit-submit]");
  const slip = document.querySelector("[data-live-slip]");
  const servicePreview = slip.querySelector("[data-visit-service]");
  const whenLabel = slip.querySelector("[data-visit-label]");
  const whenPreview = slip.querySelector("[data-visit-when]");
  const dateDisplay = new Intl.DateTimeFormat("en-ZA", { dateStyle: "long", timeZone: "UTC" });
  const today = new Date();
  const dateFields = [today.getFullYear(), today.getMonth() + 1, today.getDate()];
  dateInput.min = dateFields.map((value) => String(value).padStart(2, "0")).join("-");

  function renderVisitPreview(animate) {
    const service = form.elements.service.value;
    const callback = service === "Grooming callback";
    dateWrapper.hidden = callback;
    dateInput.disabled = callback;
    servicePreview.textContent = service;
    whenLabel.textContent = callback ? "Follow-up" : "Preferred date";
    whenPreview.textContent = callback
      ? "Request a call"
      : dateInput.value ? dateDisplay.format(new Date(dateInput.value)) : "Flexible";
    button.textContent = callback ? "Continue with callback request" : "Continue to WhatsApp";

    if (animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      slip.animate(
        [{ opacity: 0.65, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 340, easing: "ease-out" }
      );
    }
  }

  serviceGroup.addEventListener("change", () => renderVisitPreview(true));
  dateInput.addEventListener("change", () => renderVisitPreview(true));
  renderVisitPreview(false);
})();
