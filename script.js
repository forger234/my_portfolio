/* ==========================================================================
   Anila Thomas — Portfolio
   Content is loaded from ./jsons/*.json and rendered into the page.
   ========================================================================== */

/* Contact form delivery.
   Web3Forms is used when WEB3FORMS_ACCESS_KEY is filled in (get a free key at https://web3forms.com
   with the inbox the messages should go to). While it is empty, the form falls back to EmailJS. */
const WEB3FORMS_ACCESS_KEY = "08d62e01-09bf-4672-b9f2-d86ea082990c";

const EMAILJS_PUBLIC_KEY = "mOaTYdWFtPk7sb_9Y";
const EMAILJS_SERVICE = "service_riodep5";
const EMAILJS_TEMPLATE = "template_n48rkyl";

/* ---------- helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (v, min = 0, max = 1) => Math.min(Math.max(v, min), max);
const pad2 = (n) => String(n).padStart(2, "0");

/* "reduce motion" (e.g. Windows > Animation effects off) only switches off the strong movement:
   3D tilt, parallax and drifting words. Fades, typing, fills and smooth scroll always run. */
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));

const getJSON = (path) => fetch(path).then((r) => {
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return r.json();
});

/* Splits "2022 - 2026 (CGPA:7.63)" into { period: "2022 - 2026", note: "CGPA:7.63" } */
function splitYear(text) {
    const match = /^(.*?)\s*\((.*)\)\s*$/.exec(text || "");
    return match ? { period: match[1], note: match[2] } : { period: text || "", note: "" };
}

/* Runs a callback once per element when it scrolls into view */
function onVisible(elements, callback, options = {}) {
    if (!("IntersectionObserver" in window)) { elements.forEach(callback); return; }
    const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            callback(entry.target);
            io.unobserve(entry.target);
        });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px", ...options });
    elements.forEach((el) => io.observe(el));
}

/* Counts a number up from 0 */
function countUp(el, target, suffix = "", duration = 1400) {
    const start = performance.now();
    const tick = (now) => {
        const t = clamp((now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}

/* ---------- smooth scrolling (Lenis) ---------- */
let lenis = null;

function setupSmoothScroll() {
    if (typeof Lenis !== "undefined") {
        lenis = new Lenis({ lerp: reduceMotion ? 0.14 : 0.085, wheelMultiplier: 1, smoothWheel: true });
        document.documentElement.classList.add("has-lenis");
        const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
        requestAnimationFrame(raf);
    }

    // in-page links glide to their section
    document.addEventListener("click", (e) => {
        const link = e.target.closest('a[href^="#"]');
        if (!link) return;
        const id = link.getAttribute("href");
        const target = id === "#" || id === "#home" ? document.body : $(id);
        if (!target) return;
        e.preventDefault();
        const offset = -($("#nav").offsetHeight || 72) + 1;
        if (lenis) lenis.scrollTo(target === document.body ? 0 : target, { offset, duration: 1.4 });
        else window.scrollTo({ top: target === document.body ? 0 : target.getBoundingClientRect().top + window.scrollY + offset, behavior: "smooth" });
    });
}

const lockScroll = (locked) => {
    document.body.classList.toggle("no-scroll", locked);
    if (lenis) locked ? lenis.stop() : lenis.start();
};

/* ---------- hero ---------- */
function splitName() {
    let i = 0;
    $$("[data-split]").forEach((el) => {
        el.innerHTML = [...el.dataset.split].map((ch) =>
            `<span class="char" style="--c:${i++}" aria-hidden="true">${escapeHTML(ch)}</span>`
        ).join("");
    });
}

/* types each role in the cursive line, one after another, like the original site */
function startTyped(roles) {
    const target = $(".typed-text-output");
    if (!roles.length) return;
    const cursor = document.createElement("span");
    cursor.className = "typed-cursor";
    cursor.setAttribute("aria-hidden", "true");
    cursor.textContent = "|";
    target.after(cursor);

    let role = 0, length = 0, deleting = false;
    const step = () => {
        const word = roles[role];
        length += deleting ? -1 : 1;
        target.textContent = word.slice(0, length);

        let delay = deleting ? 35 : 85;
        if (!deleting && length === word.length) { deleting = true; delay = 1500; }
        else if (deleting && length === 0) { deleting = false; role = (role + 1) % roles.length; delay = 350; }
        cursor.classList.toggle("is-typing", delay < 300);
        setTimeout(step, delay);
    };
    setTimeout(step, 900);
}

/* portrait tilts towards the pointer; floating icons sit at different depths */
function setupHeroTilt() {
    if (!finePointer || reduceMotion) return;
    const hero = $("#home");
    const tilt = $("#heroTilt");
    const bg = $("#heroBg");
    let rx = 0, ry = 0, tx = 0, ty = 0, raf = null;

    const loop = () => {
        rx += (tx - rx) * 0.08;
        ry += (ty - ry) * 0.08;
        tilt.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
        tilt.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
        bg.style.setProperty("--bx", `${(ry * -2).toFixed(1)}px`);
        bg.style.setProperty("--by", `${(rx * 2).toFixed(1)}px`);
        raf = Math.abs(tx - rx) + Math.abs(ty - ry) > 0.02 ? requestAnimationFrame(loop) : null;
    };

    hero.addEventListener("pointermove", (e) => {
        const r = hero.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        ty = px * 14;
        tx = py * -10;
        if (!raf) raf = requestAnimationFrame(loop);
    });
    hero.addEventListener("pointerleave", () => {
        tx = ty = 0;
        if (!raf) raf = requestAnimationFrame(loop);
    });
}

/* generic 3D tilt with a soft glare (mouse only) */
function addTilt(elements, max = 7) {
    if (!finePointer || reduceMotion) return;
    elements.forEach((el) => {
        el.classList.add("tilt");
        el.addEventListener("pointermove", (e) => {
            const r = el.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width;
            const py = (e.clientY - r.top) / r.height;
            el.style.setProperty("--tx", `${((px - 0.5) * max * 2).toFixed(2)}deg`);
            el.style.setProperty("--ty", `${((0.5 - py) * max * 2).toFixed(2)}deg`);
            el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
            el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
            el.classList.add("is-tilting");
        });
        el.addEventListener("pointerleave", () => {
            el.style.setProperty("--tx", "0deg");
            el.style.setProperty("--ty", "0deg");
            el.classList.remove("is-tilting");
        });
    });
}

/* ---------- renderers ---------- */
function renderAbout(about) {
    $("#about_para").textContent = (about.about_para || "").trim();
    $("#degree").textContent = about.degree || "";
    $("#experience").textContent = about.experience || "";
    $("#freelance").textContent = about.freelance || "";
    if (about.freelance) $("#freelanceBadge").textContent = about.freelance;
}

function renderStats(expCount, projectCount, skillCount) {
    $("#statExp").dataset.count = expCount;
    $("#statProj").dataset.count = projectCount;
    $("#statSkill").dataset.count = skillCount;
    onVisible([$("#stats")], (list) => {
        $$("strong", list).forEach((el) => countUp(el, Number(el.dataset.count)));
    });
}

function renderExperience(list) {
    $("#my_exp").innerHTML = list.map((item, i) => `
        <li class="stack__item" style="--n:${i}">
            <article class="stack__card reveal">
                <div class="stack__side">
                    <span class="stack__num">${pad2(list.length - i)}</span>
                    <time class="stack__date">${escapeHTML(item.year)}</time>
                </div>
                <div class="stack__main">
                    <h3 class="stack__title">${escapeHTML(item.title)}</h3>
                    <p class="stack__org"><i class="fas fa-building"></i>${escapeHTML(item.organization)}</p>
                    <p class="stack__desc clamp">${escapeHTML(item.description)}</p>
                    <button type="button" class="link-btn more-btn" hidden>Read more</button>
                </div>
            </article>
        </li>
    `).join("");
}

function renderEducation(list) {
    $("#education").innerHTML = list.map((item) => {
        const { period, note } = splitYear(item.year);
        return `
        <article class="edu__card reveal reveal--flip">
            <div class="edu__top">
                <span class="edu__period">${escapeHTML(period)}</span>
                ${note ? `<span class="edu__score">${escapeHTML(note)}</span>` : ""}
            </div>
            <h4 class="edu__degree">${escapeHTML(item.degrees)}</h4>
            <p class="edu__school"><i class="fas fa-university"></i>${escapeHTML(item.institution)}</p>
            <p class="edu__desc clamp">${escapeHTML(item.description)}</p>
            <button type="button" class="link-btn more-btn" hidden>Read more</button>
        </article>`;
    }).join("");
}

function renderSkills(list) {
    $("#my_skills").innerHTML = list.map((item) => {
        const value = Math.min(Math.max(Number(item.proficiency) || 0, 0), 100);
        return `
        <div class="skill reveal" style="--value:${value}%">
            <div class="skill__head">
                <span class="skill__name">${escapeHTML(item.name)}</span>
                <span class="skill__value" data-value="${value}">0%</span>
            </div>
            <div class="skill__track" role="progressbar" aria-label="${escapeHTML(item.name)}"
                 aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="100">
                <span class="skill__bar"></span>
            </div>
        </div>`;
    }).join("");

    // the bar fills while the number counts up alongside it
    onVisible($$("#my_skills .skill"), (skill) => {
        const label = $(".skill__value", skill);
        setTimeout(() => {
            skill.classList.add("is-filled");
            countUp(label, Number(label.dataset.value), "%", 1600);
        }, 150);
    });
}

function renderTools(groups) {
    $("#my_tools").innerHTML = groups.map((group) => `
        <div class="tool reveal reveal--rise">
            <span class="tool__icon"><i class="${escapeHTML(group.icon || "fas fa-cube")}"></i></span>
            <h4 class="tool__name">${escapeHTML(group.category)}</h4>
            <ul class="tool__list">
                ${(group.items || []).map((t) => `<li>${escapeHTML(t)}</li>`).join("")}
            </ul>
        </div>`).join("");
}

function renderCertifications(list) {
    $("#certifications").innerHTML = list.map((item, i) => `
        <article class="cert reveal reveal--flip">
            <div class="cert__card">
                <span class="cert__seal" aria-hidden="true"><i class="fas fa-award"></i></span>
                <div class="cert__body">
                    ${item.issuer ? `<span class="cert__issuer">${escapeHTML(item.issuer)}</span>` : ""}
                    <h4 class="cert__title">${escapeHTML(item.title)}</h4>
                </div>
                <span class="cert__year">${escapeHTML(item.year)}</span>
                <span class="cert__no" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
                <span class="glare" aria-hidden="true"></span>
            </div>
        </article>`).join("");
    addTilt($$("#certifications .cert__card"), 6);
}

function renderServices(list) {
    $("#my_services").innerHTML = list.map((item, i) => {
        const icon = String(item.icon || "").replace(/\bfa-\dx\b/g, "").trim();
        return `
        <article class="service reveal reveal--rise">
            <div class="service__card">
                <div class="service__top">
                    <span class="service__icon"><i class="${escapeHTML(icon)}"></i></span>
                    <span class="service__num">${pad2(i + 1)}</span>
                </div>
                <h3 class="service__title">${escapeHTML(item.title)}</h3>
                <p class="service__desc">${escapeHTML(item.description)}</p>
                <span class="glare" aria-hidden="true"></span>
            </div>
        </article>`;
    }).join("");
    addTilt($$("#my_services .service__card"), 6);
}

function renderProjects(list, categories = []) {
    $("#my_projects").innerHTML = list.map((item, i) => {
        const tags = (item.tags || []).map((t) => `<li>${escapeHTML(t)}</li>`).join("");
        return `
        <article class="project reveal reveal--rise" data-index="${i}"
                 data-cats="${escapeHTML((item.category || []).join("|"))}">
            <div class="project__hit">
                <button type="button" class="project__trigger" aria-haspopup="menu"
                        aria-label="${escapeHTML(item.description)} — open options">
                    <div class="project__media">
                        <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.description)}" loading="lazy">
                        <span class="project__cue"><i class="fas fa-ellipsis-h"></i></span>
                    </div>
                    <div class="project__body">
                        <span class="project__num">${pad2(i + 1)}</span>
                        <h3 class="project__title">${escapeHTML(item.description)}</h3>
                        ${tags ? `<ul class="project__tags">${tags}</ul>` : ""}
                    </div>
                </button>
                <!-- direct links: View opens the hosted site, Code opens GitHub -->
                <div class="project__links">
                    ${projectLink(item.live, "fas fa-external-link-alt", "View", "Not hosted yet")}
                    ${projectLink(item.code, "fab fa-github", "Code", "Repository not linked yet")}
                </div>
                <span class="glare" aria-hidden="true"></span>
            </div>
        </article>`;
    }).join("");

    // placeholder when an image file is missing (e.g. a newly added project)
    $$("#my_projects img").forEach((img) => {
        const swap = () => {
            const ph = document.createElement("div");
            ph.className = "project__placeholder";
            ph.innerHTML = `<i class="far fa-image"></i><span>Image coming soon</span>`;
            img.replaceWith(ph);
        };
        if (img.complete && img.naturalWidth === 0) swap();
        else img.addEventListener("error", swap, { once: true });
    });

    addTilt($$("#my_projects .project__hit"), 5);
    setupProjectMenu(list);
    setupProjectFilters(list, categories);
    setupCursorTag();
}

/* a project's View / Code link, or a greyed-out label when the URL is missing */
function projectLink(url, icon, label, offText) {
    return url
        ? `<a class="project__link" href="${escapeHTML(url)}" target="_blank" rel="noopener"><i class="${icon}"></i>${label}</a>`
        : `<span class="project__link is-off" title="${offText}"><i class="${icon}"></i>${label}</span>`;
}

/* ---------- "Code / View" popover for projects ---------- */
function setupProjectMenu(projects) {
    const menu = $("#projectMenu");
    const title = $("#projectMenuTitle");
    const view = $("#projectMenuView");
    const code = $("#projectMenuCode");
    let opener = null;
    let openedAt = 0;

    const setLink = (el, url, offText) => {
        const small = $("small", el);
        if (!small.dataset.default) small.dataset.default = small.textContent;
        if (url) {
            el.href = url;
            el.removeAttribute("aria-disabled");
            el.tabIndex = 0;
            small.textContent = small.dataset.default;
        } else {
            el.removeAttribute("href");
            el.setAttribute("aria-disabled", "true");
            el.tabIndex = -1;
            small.textContent = offText;
        }
    };

    const close = () => {
        if (menu.hidden) return;
        menu.hidden = true;
        menu.classList.remove("is-open");
        if (opener) opener.setAttribute("aria-expanded", "false");
    };

    const open = (project, button, x, y) => {
        title.textContent = project.description;
        setLink(view, project.live, "Not hosted yet");
        setLink(code, project.code, "Repository not linked yet");

        menu.hidden = false;
        const { width, height } = menu.getBoundingClientRect();
        const pad = 12;
        const left = Math.min(Math.max(x - width / 2, pad), window.innerWidth - width - pad);
        let top = y + 14;
        if (top + height > window.innerHeight - pad) top = y - height - 14;
        menu.style.left = `${left}px`;
        menu.style.top = `${Math.max(top, pad)}px`;
        requestAnimationFrame(() => menu.classList.add("is-open"));

        opener = button;
        openedAt = window.scrollY;
        button.setAttribute("aria-expanded", "true");
    };

    $("#my_projects").addEventListener("click", (e) => {
        const button = e.target.closest(".project__trigger");
        if (!button) return;
        e.stopPropagation();
        const project = projects[Number(button.closest(".project").dataset.index)];
        if (opener === button && !menu.hidden) return close();
        close();

        // pointer: open where the user clicked; keyboard: open over the card image
        if (e.detail > 0) {
            open(project, button, e.clientX, e.clientY);
        } else {
            const r = $(".project__media", button).getBoundingClientRect();
            open(project, button, r.left + r.width / 2, r.bottom - 40);
            const first = $(".project-menu__item:not([aria-disabled])", menu);
            if (first) first.focus();
        }
    });

    menu.addEventListener("click", (e) => {
        const item = e.target.closest(".project-menu__item");
        if (item && item.getAttribute("aria-disabled") === "true") e.preventDefault();
        else if (item) close();
        e.stopPropagation();
    });

    document.addEventListener("click", close);
    // close once the page has really moved, not on tiny/momentum scroll events
    window.addEventListener("scroll", () => {
        if (!menu.hidden && Math.abs(window.scrollY - openedAt) > 40) close();
    }, { passive: true });
    window.addEventListener("resize", close);
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !menu.hidden) {
            close();
            if (opener) opener.focus();
        }
    });
}

/* small "Open →" tag that follows the pointer over project cards (mouse only) */
function setupCursorTag() {
    if (!finePointer || reduceMotion) return;
    const tag = $("#cursorTag");
    const menu = $("#projectMenu");
    let x = 0, y = 0, tx = 0, ty = 0, raf = null;

    const loop = () => {
        x += (tx - x) * 0.22;
        y += (ty - y) * 0.22;
        tag.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
        raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(loop) : null;
    };

    $$("#my_projects .project__trigger").forEach((card) => {
        card.addEventListener("pointerenter", (e) => {
            x = tx = e.clientX; y = ty = e.clientY;
            tag.classList.add("is-visible");
            loop();
        });
        card.addEventListener("pointermove", (e) => {
            tx = e.clientX; ty = e.clientY;
            tag.classList.toggle("is-visible", menu.hidden);
            if (!raf) raf = requestAnimationFrame(loop);
        });
        card.addEventListener("pointerleave", () => tag.classList.remove("is-visible"));
        card.addEventListener("click", () => tag.classList.remove("is-visible"));
    });
}

/* ---------- "Read more" for long descriptions ---------- */
function setupReadMore() {
    $$(".clamp").forEach((p) => {
        const btn = p.nextElementSibling;
        if (!btn || !btn.classList.contains("more-btn")) return;
        if (!p.classList.contains("is-expanded")) btn.hidden = p.scrollHeight <= p.clientHeight + 2;
        btn.onclick = () => {
            const expanded = p.classList.toggle("is-expanded");
            btn.textContent = expanded ? "Show less" : "Read more";
            if (lenis) lenis.resize();
        };
    });
}

/* ---------- project category filter ---------- */
function setupProjectFilters(list, categories) {
    const bar = $("#projectFilters");
    const cards = $$("#my_projects .project");
    const empty = $("#projectsEmpty");
    const count = (cat) => list.filter((p) => (p.category || []).includes(cat)).length;
    const tabs = [["All", list.length], ...categories.map((c) => [c, count(c)])];

    bar.innerHTML = tabs.map(([name, n], i) => `
        <button type="button" class="filter${i === 0 ? " is-active" : ""}" role="tab"
                aria-selected="${i === 0}" data-filter="${escapeHTML(name)}">
            ${escapeHTML(name)}<span class="filter__count">${n}</span>
        </button>`).join("") + `<span class="filters__pill" aria-hidden="true"></span>`;

    // a pill slides behind the active tab
    const pill = $(".filters__pill", bar);
    const movePill = () => {
        const active = $(".filter.is-active", bar);
        if (!active) return;
        pill.style.width = `${active.offsetWidth}px`;
        pill.style.height = `${active.offsetHeight}px`;
        pill.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
    };
    requestAnimationFrame(movePill);
    window.addEventListener("resize", movePill);
    if (document.fonts) document.fonts.ready.then(movePill);

    let timer;
    bar.addEventListener("click", (e) => {
        const btn = e.target.closest(".filter");
        if (!btn || btn.classList.contains("is-active")) return;
        $$(".filter", bar).forEach((b) => {
            const on = b === btn;
            b.classList.toggle("is-active", on);
            b.setAttribute("aria-selected", String(on));
        });
        movePill();

        const cat = btn.dataset.filter;
        const match = (card) => cat === "All" || card.dataset.cats.split("|").includes(cat);

        // fade the grid out, swap the set, then bring the matches back in one by one
        clearTimeout(timer);
        cards.forEach((card) => {
            card.classList.remove("is-entering");
            card.classList.add("is-leaving");
        });
        timer = setTimeout(() => {
            let shown = 0;
            cards.forEach((card) => {
                const on = match(card);
                card.hidden = !on;
                card.classList.remove("is-leaving", "is-entering");
                if (on) {
                    card.classList.add("is-visible");
                    card.style.setProperty("--enter", `${shown++ * 70}ms`);
                    void card.offsetWidth;
                    card.classList.add("is-entering");
                }
            });
            empty.hidden = shown > 0;
            if (lenis) lenis.resize();
        }, 260);
    });
}

/* ---------- scroll reveal ---------- */
function setupReveal() {
    const items = $$(".reveal:not(.is-visible), .mask:not(.is-visible), .wipe:not(.is-visible)");
    items.forEach((el) => {
        const siblings = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
        el.style.setProperty("--delay", `${Math.min(Math.max(siblings.indexOf(el), 0), 6) * 90}ms`);
    });
    // A .wipe starts fully clipped, and Chrome's IntersectionObserver honours clip-path,
    // so it would never report as visible: watch its parent instead.
    const targets = items.map((el) => (el.classList.contains("wipe") ? el.parentElement : el));
    onVisible(targets, (el) => el.classList.add("is-visible"), { threshold: 0.1 });
}

/* ---------- everything that moves with the scroll position ---------- */
function setupScrollScene() {
    const nav = $("#nav");
    const progress = $("#scrollProgress");
    const toTop = $("#toTop");
    const heroText = $("#heroText");
    const heroTilt = $("#heroTilt");
    const heroBg = $("#heroBg");
    const panel = $("#skillPanel");
    const ghosts = $$("[data-drift]");
    const parallax = $$("[data-parallax]");
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
        ticking = false;
        const y = window.scrollY;
        const vh = window.innerHeight;
        const max = document.documentElement.scrollHeight - vh;

        progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
        toTop.classList.toggle("is-visible", y > 600);
        nav.classList.toggle("is-scrolled", y > 24);
        // hide the bar while reading down, bring it back on the way up
        if (!nav.classList.contains("is-open")) {
            nav.classList.toggle("is-hidden", y > lastY + 2 && y > vh * 0.8);
            if (y < lastY - 2) nav.classList.remove("is-hidden");
        }
        lastY = y;

        // dark skills panel grows to full width as it arrives
        if (panel) {
            const r = panel.getBoundingClientRect();
            const p = clamp((vh - r.top) / (vh * 0.75));
            panel.style.setProperty("--pz", p.toFixed(4));
        }

        // experience cards: the one underneath tips back as the next one slides over it
        const cards = $$(".stack__item");
        cards.forEach((item, i) => {
            const card = item.firstElementChild;
            const next = cards[i + 1];
            if (!next) { card.style.setProperty("--k", 0); return; }
            const a = item.getBoundingClientRect();
            const b = next.getBoundingClientRect();
            const k = clamp(1 - (b.top - a.top) / Math.max(a.height, 1));
            card.style.setProperty("--k", k.toFixed(4));
        });

        if (reduceMotion) return;

        // hero drifts away and the portrait sinks back in 3D
        if (y < vh * 1.2) {
            const p = clamp(y / vh);
            heroText.style.transform = `translate3d(0, ${(y * 0.28).toFixed(1)}px, 0)`;
            heroText.style.opacity = (1 - p * 1.1).toFixed(3);
            heroTilt.style.setProperty("--sy", `${(y * 0.12).toFixed(1)}px`);
            heroTilt.style.setProperty("--sr", `${(p * 14).toFixed(2)}deg`);
            heroBg.style.transform = `translate3d(0, ${(y * 0.4).toFixed(1)}px, 0)`;
        }

        // outlined section words slide sideways as you pass
        ghosts.forEach((g) => {
            const r = g.parentElement.getBoundingClientRect();
            if (r.bottom < -200 || r.top > vh + 200) return;
            const dir = Number(g.dataset.drift || 1) || 1;
            const t = (r.top + r.height * 0.3 - vh / 2) / vh;
            g.style.transform = `translate3d(${(t * 18 * dir).toFixed(2)}%, 0, 0)`;
        });

        if (window.innerWidth >= 900) {
            parallax.forEach((el) => {
                const r = el.parentElement.getBoundingClientRect();
                const offset = (r.top + r.height / 2 - vh / 2) * Number(el.dataset.parallax);
                el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.12)`;
            });
        }
    };

    const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    update();
    return request;
}

/* ---------- navigation ---------- */
function setupNav() {
    const nav = $("#nav");
    const toggle = $("#navToggle");
    const links = $("#navLinks");

    const setOpen = (isOpen) => {
        nav.classList.toggle("is-open", isOpen);
        nav.classList.remove("is-hidden");
        toggle.setAttribute("aria-expanded", String(isOpen));
        toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
        lockScroll(isOpen);
    };
    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    $$("a", links).forEach((a) => a.addEventListener("click", () => setOpen(false)));
    window.addEventListener("resize", () => { if (window.innerWidth > 960 && nav.classList.contains("is-open")) setOpen(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("is-open")) setOpen(false); });

    // highlight the section in view
    const map = new Map($$('a[href^="#"]', links).map((a) => [a.getAttribute("href").slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            $$("a", links).forEach((a) => a.classList.remove("is-active"));
            const link = map.get(entry.target.id);
            if (link) link.classList.add("is-active");
        });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach((s) => spy.observe(s));
}

/* ---------- contact form (EmailJS) ---------- */
function setupContact() {
    const form = $("#contactForm");
    const status = $("#formStatus");
    const button = $("#sendMessageButton");

    const useWeb3Forms = WEB3FORMS_ACCESS_KEY.trim() !== "";
    if (!useWeb3Forms && window.emailjs) emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });

    // Web3Forms: one JSON request, the message lands straight in the inbox
    const sendWithWeb3Forms = async (params) => {
        const response = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
                access_key: WEB3FORMS_ACCESS_KEY.trim(),
                subject: `Portfolio: ${params.subject}`,
                from_name: "Portfolio contact form",
                replyto: params.email,
                name: params.name,
                email: params.email,
                message: `Subject: ${params.subject}\n\n${params.message}`,
                botcheck: params.botcheck
            })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) {
            throw { status: response.status, text: result.message || "Web3Forms request failed" };
        }
    };

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        status.className = "form-status";

        if (!form.checkValidity()) {
            form.classList.add("was-validated");
            status.textContent = "Please fill in every field with a valid email.";
            status.classList.add("is-error");
            return;
        }

        const params = {
            name: $("#name").value.trim(),
            email: $("#email").value.trim(),
            subject: $("#subject").value.trim(),
            message: $("#message").value.trim()
        };
        const botcheck = form.elements.botcheck ? form.elements.botcheck.checked : false;
        if (botcheck) return; // hidden field only a bot would tick

        button.disabled = true;
        status.textContent = "Sending…";
        try {
            if (useWeb3Forms) await sendWithWeb3Forms({ ...params, botcheck });
            else await emailjs.send(EMAILJS_SERVICE, EMAILJS_TEMPLATE, params);
            status.textContent = "Thank you! Your message has been sent.";
            status.classList.add("is-success");
            form.reset();
            form.classList.remove("was-validated");
        } catch (err) {
            // EmailJS gives the real reason in status/text (e.g. 412 = the Gmail link in EmailJS expired)
            console.error(useWeb3Forms ? "Web3Forms error:" : "EmailJS error:", err && err.status, err && err.text, err);
            status.innerHTML = 'Sorry, the message could not be sent. Please email me directly at ' +
                '<a href="mailto:anilathomas2019@gmail.com">anilathomas2019@gmail.com</a>.';
            status.classList.add("is-error");
        } finally {
            button.disabled = false;
        }
    });
}

/* ---------- boot ---------- */
document.addEventListener("DOMContentLoaded", async () => {
    $("#year").textContent = new Date().getFullYear();
    splitName();
    setupSmoothScroll();
    setupNav();
    setupContact();
    setupHeroTilt();

    // hero intro plays once fonts are ready (or after a short fallback)
    const ready = document.fonts
        ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))])
        : Promise.resolve();
    ready.then(() => document.body.classList.add("is-loaded"));

    try {
        const [home, about, quality, services, skills, projects] = await Promise.all([
            getJSON("./jsons/home.json"),
            getJSON("./jsons/about.json"),
            getJSON("./jsons/quality.json"),
            getJSON("./jsons/services.json"),
            getJSON("./jsons/skills.json"),
            getJSON("./jsons/projects.json")
        ]);

        const exp = quality.my_exp || [];
        const proj = projects.my_projects || [];
        const skl = skills.my_skills || [];

        startTyped(home.developer || []);
        renderAbout(about);
        renderStats(exp.length, proj.length, skl.length);
        renderExperience(exp);
        renderEducation(quality.education || []);
        renderSkills(skl);
        renderTools(skills.my_tools || []);
        renderCertifications(quality.certifications || []);
        renderServices(services.my_services || []);
        renderProjects(proj, projects.categories || []);
    } catch (error) {
        console.error("Error loading JSON:", error);
    }

    setupReveal();
    const refresh = setupScrollScene();
    requestAnimationFrame(setupReadMore);
    window.addEventListener("resize", () => requestAnimationFrame(setupReadMore));
    window.addEventListener("load", () => { if (lenis) lenis.resize(); refresh(); });
});
