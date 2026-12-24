document.addEventListener("DOMContentLoaded", () => {
    const container = document.querySelector(".publication-groups");
    if (!container || !container.querySelector(".pub-card")) return;

    const groups = [...container.querySelectorAll(".publication-group")];
    const names = {
        primary: "Primary author",
        chinese: "Chinese",
        collaborative: "Collaborative"
    };

    const filters = document.createElement("fieldset");
    filters.className = "publication-filter";
    filters.setAttribute("aria-label", "Filter publications");

    function addOption(value, text, list) {
        const label = document.createElement("label");
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "publication-category";
        radio.value = value;
        radio.checked = value === "all";

        const caption = document.createElement("span");
        const count = document.createElement("small");
        count.textContent = list.querySelectorAll(".pub-card").length;
        caption.append(text, count);
        label.append(radio, caption);
        filters.append(label);
    }

    addOption("all", "All", container);
    for (const group of groups) {
        const key = group.dataset.group;
        addOption(key, names[key] || group.querySelector("h3").textContent, group);
    }
    container.prepend(filters);

    for (const link of container.querySelectorAll(".pub-card p a")) {
        const card = link.closest(".pub-card");
        link.textContent = "View paper";
        link.setAttribute("aria-label", "View paper, " + card.querySelector("h4").textContent);
        card.append(link);
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function selectCategory(value) {
        for (const group of groups) {
            if (value === "all" || group.dataset.group === value) {
                group.removeAttribute("hidden");
                if (!reducedMotion.matches && group.animate) {
                    group.animate([
                        { opacity: 0.45, transform: "translateY(7px)" },
                        { opacity: 1, transform: "translateY(0)" }
                    ], { duration: 260, easing: "ease-out" });
                }
            } else {
                group.setAttribute("hidden", "until-found");
            }
        }
    }

    filters.addEventListener("change", event => selectCategory(event.target.value));
    // Keep the selected filter consistent when browser Find reveals a hidden result.
    container.addEventListener("beforematch", () => {
        filters.querySelector('input[value="all"]').checked = true;
        selectCategory("all");
    });
});
