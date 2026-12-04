"use strict";

/* ===================== PODACI ===================== */
const SERVICES = [
    { id: 1, title: "Cosmetic Dentistry", category: "Cosmetic",    price: 90,  image: "img/service-1.jpg", desc: "Reshaping and bonding for an even, natural-looking smile." },
    { id: 2, title: "Dental Implants",    category: "Surgical",    price: 600, image: "img/service-2.jpg", desc: "A permanent replacement for a missing tooth, root included." },
    { id: 3, title: "Dental Bridges",     category: "Restorative", price: 350, image: "img/service-3.jpg", desc: "Closes the gap left by one or more missing teeth." },
    { id: 4, title: "Teeth Whitening",    category: "Cosmetic",    price: 120, image: "img/service-4.jpg", desc: "Professional whitening that brightens your smile in one visit." },
    { id: 5, title: "Root Canal",         category: "Restorative", price: 150, image: "img/price-3.jpg",   desc: "Saves an infected tooth and removes the pain." }
];

const DOCTORS = [
    { id: 1, name: "Dr. Thomas Wright", role: "Oral Surgeon",     image: "img/team-1.jpg", services: [2, 5] },
    { id: 2, name: "Dr. Elena Vance",   role: "Orthodontist",     image: "img/team-2.jpg", services: [1, 3] },
    { id: 3, name: "Dr. James Bennett", role: "Implantologist",   image: "img/team-3.jpg", services: [2, 3] },
    { id: 4, name: "Dr. Sarah Miller",  role: "Pediatric Dentist", image: "img/team-4.jpg", services: [1, 4, 5] },
    { id: 5, name: "Dr. Robert Hayes",  role: "Periodontist",     image: "img/team-5.jpg", services: [4, 5] }
];

const TESTIMONIALS = [
    { name: "Jessica", image: "img/testimonial-1.jpg", text: "The team took great care of me. The treatment was painless and quick, and I could book everything online." },
    { name: "Mary",    image: "img/testimonial-2.jpg", text: "I am very happy with my new smile. The doctors are professional and the clinic is modern and clean." }
];

const FIRST_VISIT_DISCOUNT = 0.3;
const STORAGE_KEY = "dentcare-appointments";
const HOURS = { 1: [8, 20], 2: [8, 20], 3: [8, 20], 4: [8, 20], 5: [8, 20], 6: [9, 14] }; // 0 = nedelja (zatvoreno)

/* Regularni izrazi */
const RE = {
    name:  /^\p{Lu}\p{Ll}{1,19}([ -]\p{Lu}\p{Ll}{1,19})+$/u,
    email: /^[\w.+-]+@([a-z\d-]+\.)+[a-z]{2,}$/i,
    phone: /^(\+381|0)\s?6[0-5][\s-]?\d{3}[\s-]?\d{3,4}$/,
    date:  /^\d{4}-\d{2}-\d{2}$/,
    time:  /^([01]\d|2[0-3]):[0-5]\d$/,
    note:  /^[^<>]{0,200}$/
};

/* ===================== POMOCNE FUNKCIJE ===================== */
const $ = (selector, root = document) => root.querySelector(selector);

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

const money = (n) => "€" + Math.round(n * 100) / 100;
const pad = (n) => String(n).padStart(2, "0");

function todayISO() {
    const d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

function dayOf(isoDate) {
    return new Date(isoDate + "T00:00:00");
}

/* ===================== USLUGE: filter + pretraga ===================== */
let activeCategory = "All";

function renderFilters() {
    const box = $("#service-filters");
    if (!box) return;
    const categories = ["All", ...new Set(SERVICES.map((s) => s.category))];
    box.replaceChildren();
    categories.forEach((cat) => {
        const btn = el("button", "btn btn-sm " + (cat === activeCategory ? "btn-primary" : "btn-outline-primary"), cat);
        btn.type = "button";
        btn.dataset.category = cat;
        box.appendChild(btn);
    });
}

function renderServices() {
    const grid = $("#services-grid");
    if (!grid) return;
    const query = $("#service-search").value.trim().toLowerCase();

    const list = SERVICES.filter((s) =>
        (activeCategory === "All" || s.category === activeCategory) &&
        (s.title + " " + s.desc).toLowerCase().includes(query)
    );

    grid.replaceChildren();
    if (list.length === 0) {
        grid.appendChild(el("p", "text-muted", "No treatments match your search."));
        return;
    }

    list.forEach((s) => {
        const col = el("div", "col-md-6 col-lg-4");
        const item = el("div", "service-item h-100");

        const imgWrap = el("div", "rounded-top overflow-hidden");
        const img = el("img", "img-fluid w-100");
        img.src = s.image;
        img.alt = s.title;
        imgWrap.appendChild(img);

        const body = el("div", "bg-light rounded-bottom text-center p-4");
        body.appendChild(el("h3", "h5 mb-2", s.title));
        body.appendChild(el("span", "badge bg-primary mb-2", s.category));
        body.appendChild(el("p", "mb-3", s.desc));
        const book = el("button", "btn btn-sm btn-dark", "Book this treatment");
        book.type = "button";
        book.dataset.service = s.id;
        body.appendChild(book);

        item.append(imgWrap, body);
        col.appendChild(item);
        grid.appendChild(col);
    });
}

function initServices() {
    renderFilters();
    renderServices();

    const box = $("#service-filters");
    if (box) {
        box.addEventListener("click", (e) => {
            const btn = e.target.closest("button[data-category]");
            if (!btn) return;
            activeCategory = btn.dataset.category;
            renderFilters();
            renderServices();
        });
    }

    const search = $("#service-search");
    if (search) search.addEventListener("keyup", renderServices);

    const grid = $("#services-grid");
    if (grid) {
        grid.addEventListener("click", (e) => {
            const btn = e.target.closest("button[data-service]");
            if (!btn) return;
            const select = $("#app-service");
            select.value = btn.dataset.service;
            select.dispatchEvent(new Event("change"));
            $("#appointment").scrollIntoView({ behavior: "smooth" });
        });
    }
}

/* ===================== CENOVNIK: sortiranje ===================== */
function renderPricing() {
    const grid = $("#price-grid");
    if (!grid) return;
    const mode = $("#price-sort").value;
    const list = [...SERVICES];

    if (mode === "asc") list.sort((a, b) => a.price - b.price);
    else if (mode === "desc") list.sort((a, b) => b.price - a.price);
    else if (mode === "name") list.sort((a, b) => a.title.localeCompare(b.title));

    grid.replaceChildren();
    list.forEach((s) => {
        const col = el("div", "col-md-6");
        const card = el("div", "bg-light rounded p-4 h-100 d-flex justify-content-between align-items-center");
        const left = el("div");
        left.appendChild(el("h3", "h5 mb-1", s.title));
        left.appendChild(el("small", "text-muted", s.category));
        card.append(left, el("span", "h3 text-primary mb-0", money(s.price)));
        col.appendChild(card);
        grid.appendChild(col);
    });
}

/* ===================== KALKULATOR ===================== */
function renderCalculator() {
    const list = $("#calc-list");
    if (!list) return;
    list.replaceChildren();

    SERVICES.forEach((s) => {
        const row = el("div", "form-check d-flex justify-content-between");
        const left = el("div");
        const input = el("input", "form-check-input");
        input.type = "checkbox";
        input.id = "calc-" + s.id;
        input.value = s.id;
        const label = el("label", "form-check-label", s.title);
        label.htmlFor = input.id;
        left.append(input, label);
        row.append(left, el("span", "", money(s.price)));
        list.appendChild(row);
    });

    list.addEventListener("change", updateCalculator);
    $("#calc-discount").addEventListener("change", updateCalculator);
    updateCalculator();
}

function updateCalculator() {
    const checkedIds = [...document.querySelectorAll("#calc-list input:checked")].map((i) => Number(i.value));
    const subtotal = SERVICES.filter((s) => checkedIds.includes(s.id)).reduce((sum, s) => sum + s.price, 0);
    const saving = $("#calc-discount").checked ? subtotal * FIRST_VISIT_DISCOUNT : 0;
    $("#calc-saving").textContent = money(saving);
    $("#calc-total").textContent = money(subtotal - saving);
}

/* ===================== TIM i UTISCI ===================== */
function renderTeam() {
    const grid = $("#team-grid");
    if (!grid) return;
    grid.replaceChildren();
    DOCTORS.forEach((d) => {
        const col = el("div", "col-lg-4 col-md-6");
        const card = el("div", "team-item");
        const img = el("img", "img-fluid rounded-top w-100");
        img.src = d.image;
        img.alt = d.name + ", " + d.role;
        const text = el("div", "team-text bg-light text-center rounded-bottom p-4");
        text.appendChild(el("h3", "h4 mb-2", d.name));
        text.appendChild(el("p", "text-primary mb-2", d.role));
        const names = SERVICES.filter((s) => d.services.includes(s.id)).map((s) => s.title).join(", ");
        text.appendChild(el("small", "text-muted", names));
        card.append(img, text);
        col.appendChild(card);
        grid.appendChild(col);
    });
}

function renderTestimonials() {
    const grid = $("#testimonial-grid");
    if (!grid) return;
    grid.replaceChildren();
    TESTIMONIALS.forEach((t) => {
        const col = el("div", "col-lg-5 col-md-6");
        const card = el("div", "text-center text-white border rounded p-4 h-100");
        const img = el("img", "img-fluid mx-auto rounded mb-3");
        img.src = t.image;
        img.alt = "Patient " + t.name;
        card.append(img, el("p", "fs-5", t.text), el("h3", "h4 text-white mb-0", t.name));
        col.appendChild(card);
        grid.appendChild(col);
    });
}

/* ===================== FORMA ZA ZAKAZIVANJE ===================== */
function fillServiceSelect() {
    const select = $("#app-service");
    if (!select) return;
    select.replaceChildren(new Option("Select a treatment", "0"));
    SERVICES.forEach((s) => select.appendChild(new Option(s.title + " (" + money(s.price) + ")", s.id)));
}

function fillDoctorSelect(serviceId) {
    const select = $("#app-doctor");
    select.replaceChildren(new Option("Select a doctor", "0"));
    DOCTORS.filter((d) => d.services.includes(Number(serviceId)))
        .forEach((d) => select.appendChild(new Option(d.name + " – " + d.role, d.id)));
    select.disabled = serviceId === "0";
}

function validateDate(v) {
    if (!RE.date.test(v)) return "Pick a valid date.";
    const d = dayOf(v);
    if (isNaN(d.getTime())) return "Pick a valid date.";
    if (v < todayISO()) return "The date cannot be in the past.";
    if (d.getDay() === 0) return "The clinic is closed on Sundays.";
    return "";
}

function validateTime(v) {
    if (!RE.time.test(v)) return "Pick a valid time.";
    const dateValue = $("#app-date").value;
    if (RE.date.test(dateValue)) {
        const hours = HOURS[dayOf(dateValue).getDay()];
        if (hours) {
            const [h, m] = v.split(":").map(Number);
            const minutes = h * 60 + m;
            if (minutes < hours[0] * 60 || minutes > hours[1] * 60 - 30) {
                return "Working hours that day: " + pad(hours[0]) + ":00–" + pad(hours[1]) + ":00 (last slot 30 min before closing).";
            }
        }
    }
    return "";
}

const FIELDS = [
    { id: "app-name",  get: () => $("#app-name").value.trim(),  test: (v) => RE.name.test(v)  ? "" : "Enter first and last name, each starting with a capital letter (e.g. Marko Petrović)." },
    { id: "app-email", get: () => $("#app-email").value.trim(), test: (v) => RE.email.test(v) ? "" : "Enter a valid email address (e.g. name@example.com)." },
{ id: "app-phone", get: () => $("#app-phone").value.trim(), test: (v) => RE.phone.test(v) ? "" : "Enter a mobile number starting with 060–065 (e.g. 064 123 4567 or +381 64 1234567)." },
    { id: "app-service", get: () => $("#app-service").value,    test: (v) => v !== "0" ? "" : "Choose a treatment." },
    { id: "app-doctor",  get: () => $("#app-doctor").value,     test: (v) => v !== "0" ? "" : "Choose a doctor." },
    { id: "app-date",  get: () => $("#app-date").value,         test: validateDate },
    { id: "app-time",  get: () => $("#app-time").value,         test: validateTime },
    { id: "patient-group", get: () => { const c = $('input[name="patient"]:checked'); return c ? c.value : ""; }, test: (v) => v ? "" : "Select your patient status." },
    { id: "app-note",  get: () => $("#app-note").value,         test: (v) => RE.note.test(v) ? "" : "Max 200 characters, no < or > characters." },
    { id: "consent-group", get: () => $("#app-consent").checked ? "yes" : "", test: (v) => v ? "" : "You must agree to be contacted." }
];

function validateField(field) {
    const message = field.test(field.get());
    $("#err-" + field.id).textContent = message;
    $("#" + field.id).classList.toggle("is-invalid", message !== "");
    return message === "";
}

/* ---- localStorage ---- */
function loadAppointments() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (err) {
        return [];
    }
}

function saveAppointments(list) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (err) { /* storage nedostupan – lista ostaje samo u memoriji */ }
}

let appointments = [];

function renderAppointments() {
    const wrap = $("#appointments-wrap");
    const ul = $("#appointment-list");
    if (!wrap) return;

    wrap.classList.toggle("d-none", appointments.length === 0);
    ul.replaceChildren();

    [...appointments]
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
        .forEach((a) => {
            const li = el("li", "list-group-item d-flex justify-content-between align-items-start gap-2");
            const info = el("div");
            info.appendChild(el("strong", "", a.date + " at " + a.time));
            info.appendChild(el("div", "small", a.service + " · " + a.doctor));
            info.appendChild(el("div", "small text-muted", a.name + " (" + a.patient + ")"));
            const cancel = el("button", "btn btn-sm btn-outline-danger", "Cancel");
            cancel.type = "button";
            cancel.dataset.id = a.id;
            li.append(info, cancel);
            ul.appendChild(li);
        });
}

function initAppointmentForm() {
    const form = $("#appointment-form");
    if (!form) return;

    fillServiceSelect();
    fillDoctorSelect("0");
    $("#app-date").min = todayISO();

    appointments = loadAppointments();
    renderAppointments();

    $("#app-service").addEventListener("change", (e) => fillDoctorSelect(e.target.value));

    // validacija u realnom vremenu
    FIELDS.forEach((field) => {
        const target = $("#" + field.id);
        const type = target.matches("input[type=text], input[type=email], input[type=tel], textarea") ? "blur" : "change";
        target.addEventListener(type, () => validateField(field));
    });
    $("#app-date").addEventListener("change", () => {
        if ($("#app-time").value) validateField(FIELDS.find((f) => f.id === "app-time"));
    });

    // brojač karaktera
    $("#app-note").addEventListener("input", (e) => {
        $("#note-count").textContent = e.target.value.length;
    });

    // otkazivanje termina (event delegation)
    $("#appointment-list").addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-id]");
        if (!btn) return;
        appointments = appointments.filter((a) => String(a.id) !== btn.dataset.id);
        saveAppointments(appointments);
        renderAppointments();
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const success = $("#appointment-success");
        const results = FIELDS.map(validateField);   // proveri sva polja odjednom

        if (!results.every(Boolean)) {
            success.classList.add("d-none");
            return;
        }

        const serviceName = SERVICES.find((s) => s.id === Number($("#app-service").value)).title;
        const doctorName = DOCTORS.find((d) => d.id === Number($("#app-doctor").value)).name;

        appointments.push({
            id: Date.now(),
            name: $("#app-name").value.trim(),
            service: serviceName,
            doctor: doctorName,
            date: $("#app-date").value,
            time: $("#app-time").value,
            patient: $('input[name="patient"]:checked').value
        });
        saveAppointments(appointments);
        renderAppointments();

        success.textContent = "Thank you, " + $("#app-name").value.trim().split(/[ -]/)[0] +
            "! Your request for " + serviceName + " with " + doctorName + " has been received.";
        success.classList.remove("d-none");

        form.reset();
        fillDoctorSelect("0");
        $("#note-count").textContent = "0";
        FIELDS.forEach((f) => $("#" + f.id).classList.remove("is-invalid"));
    });
}

/* ===================== NEWSLETTER ===================== */
function initNewsletter() {
    const form = $("#newsletter-form");
    if (!form) return;
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const value = $("#news-email").value.trim();
        const ok = RE.email.test(value);
        $("#err-news-email").textContent = ok ? "" : "Enter a valid email address.";
        $("#news-success").textContent = ok ? "You are subscribed. Thank you!" : "";
        if (ok) form.reset();
    });
}

/* ===================== NAVIGACIJA i BACK-TO-TOP ===================== */
function initNavHighlight() {
    const links = [...document.querySelectorAll('#main-nav a[href^="#"]')];
    if (links.length === 0 || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + entry.target.id));
        });
    }, { rootMargin: "-40% 0px -55% 0px" });

    links.forEach((a) => {
        const section = document.getElementById(a.getAttribute("href").slice(1));
        if (section) observer.observe(section);
    });

    // zatvori mobilni meni nakon klika na link
    links.forEach((a) => a.addEventListener("click", () => {
        const menu = $("#navbarCollapse");
        if (menu && menu.classList.contains("show")) menu.classList.remove("show");
    }));
}

function initBackToTop() {
    const btn = $(".back-to-top");
    if (!btn) return;
    window.addEventListener("scroll", () => {
        btn.style.display = window.scrollY > 100 ? "flex" : "none";
    });
}

/* ===================== START ===================== */
document.addEventListener("DOMContentLoaded", () => {
    initServices();
    renderPricing();
    const sort = $("#price-sort");
    if (sort) sort.addEventListener("change", renderPricing);
    renderCalculator();
    renderTeam();
    renderTestimonials();
    initAppointmentForm();
    initNewsletter();
    initNavHighlight();
    initBackToTop();
});