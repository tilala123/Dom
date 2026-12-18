const STORAGE_KEY = "tilala-patients-v1";

const demoPatients = [
  { id: "TL-2408", name: "Alya Pratama", birthdate: "1998-06-14", gender: "Perempuan", phone: "0812 •••• 2841", complaint: "Konsultasi rutin", status: "scheduled", createdAt: "2026-12-18T08:30:00" },
  { id: "TL-2407", name: "Rafi Mahendra", birthdate: "1986-03-22", gender: "Laki-laki", phone: "0813 •••• 5502", complaint: "Pemeriksaan tekanan darah", status: "waiting", createdAt: "2026-12-18T09:00:00" },
  { id: "TL-2406", name: "Dina Kusuma", birthdate: "1992-11-03", gender: "Perempuan", phone: "0857 •••• 1938", complaint: "Kontrol kesehatan", status: "followup", createdAt: "2026-12-18T10:15:00" },
  { id: "TL-2405", name: "Bima Santoso", birthdate: "1979-01-28", gender: "Laki-laki", phone: "0811 •••• 7024", complaint: "Konsultasi umum", status: "scheduled", createdAt: "2026-12-18T11:00:00" },
];

const statusNames = {
  waiting: "Menunggu",
  scheduled: "Terjadwal",
  followup: "Tindak lanjut",
};

const avatarColors = [
  ["#d9c7ff", "#392c5b"],
  ["#b5e7db", "#1f4a45"],
  ["#f3c6d3", "#5b3246"],
  ["#b7d4ff", "#263f62"],
  ["#f2d5a5", "#594628"],
];

const $ = (selector) => document.querySelector(selector);
const dialog = $("#patient-dialog");
const form = $("#patient-form");
const searchInput = $("#patient-search");
const statusFilter = $("#status-filter");
const tableBody = $("#patient-table-body");
const emptyState = $("#empty-state");
const toast = $("#toast");
let patients = loadPatients();
let toastTimer;

function loadPatients() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(demoPatients));
      return [...demoPatients];
    }

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) throw new TypeError("Format data pasien tidak valid.");
    return parsed.filter((patient) =>
      patient &&
      typeof patient.id === "string" &&
      typeof patient.name === "string" &&
      typeof patient.birthdate === "string" &&
      typeof patient.gender === "string" &&
      typeof patient.phone === "string" &&
      typeof patient.complaint === "string" &&
      Object.hasOwn(statusNames, patient.status),
    );
  } catch (error) {
    console.error("Data pasien tidak dapat dimuat dari penyimpanan lokal.", error);
    showToast("Data lokal tidak dapat dibaca. Penyimpanan browser mungkin penuh.");
    return [...demoPatients];
  }
}

function persistPatients() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
    return true;
  } catch (error) {
    console.error("Data pasien tidak dapat disimpan ke penyimpanan lokal.", error);
    showToast("Perubahan tidak tersimpan. Periksa ruang penyimpanan browser.");
    return false;
  }
}

function formatToday() {
  const date = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  $("#today-label").textContent = date;
}

function getAge(birthdate) {
  const birth = new Date(`${birthdate}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return "—";
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age >= 0 ? `${age} th` : "—";
}

function initials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function createIconButton(action, label, iconPath, extraClass = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `row-action ${extraClass}`.trim();
  button.dataset.action = action;
  button.setAttribute("aria-label", label);
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", iconPath);
  icon.append(path);
  button.append(icon);
  return button;
}

function createPatientRow(patient, index) {
  const row = document.createElement("tr");
  const personCell = document.createElement("td");
  const person = document.createElement("div");
  person.className = "patient-cell";
  const avatar = document.createElement("span");
  avatar.className = "patient-avatar";
  const [background, foreground] = avatarColors[index % avatarColors.length];
  avatar.style.background = background;
  avatar.style.color = foreground;
  avatar.textContent = initials(patient.name);

  const identity = document.createElement("span");
  const name = document.createElement("span");
  name.className = "patient-name";
  name.textContent = patient.name;
  const phone = document.createElement("span");
  phone.className = "patient-phone";
  phone.textContent = patient.phone;
  identity.append(name, phone);
  person.append(avatar, identity);
  personCell.append(person);

  const idCell = document.createElement("td");
  idCell.className = "patient-id";
  idCell.textContent = patient.id;
  const ageCell = document.createElement("td");
  ageCell.textContent = `${getAge(patient.birthdate)} · ${patient.gender}`;
  const complaintCell = document.createElement("td");
  complaintCell.className = "patient-complaint";
  complaintCell.textContent = patient.complaint;
  const statusCell = document.createElement("td");
  const badge = document.createElement("span");
  badge.className = `status-badge status-${patient.status}`;
  badge.textContent = statusNames[patient.status];
  statusCell.append(badge);

  const actionsCell = document.createElement("td");
  const actions = document.createElement("div");
  actions.className = "row-actions";
  actions.append(
    createIconButton("edit", `Edit ${patient.name}`, "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"),
    createIconButton("delete", `Hapus ${patient.name}`, "M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6", "delete"),
  );
  actionsCell.append(actions);
  row.append(personCell, idCell, ageCell, complaintCell, statusCell, actionsCell);
  row.dataset.patientId = patient.id;
  return row;
}

function renderPatients() {
  const search = searchInput.value.trim().toLocaleLowerCase("id");
  const selectedStatus = statusFilter.value;
  const visiblePatients = patients.filter((patient) => {
    const matchesSearch = `${patient.name} ${patient.complaint} ${patient.id}`
      .toLocaleLowerCase("id")
      .includes(search);
    return matchesSearch && (selectedStatus === "all" || patient.status === selectedStatus);
  });

  tableBody.replaceChildren(...visiblePatients.map(createPatientRow));
  const noPatients = patients.length === 0;
  const noMatches = !noPatients && visiblePatients.length === 0;
  emptyState.hidden = visiblePatients.length > 0;
  $(".table-scroll").hidden = visiblePatients.length === 0;
  $("#empty-title").textContent = noPatients ? "Belum ada pasien" : "Pasien tidak ditemukan";
  $("#empty-copy").textContent = noPatients
    ? "Tambahkan pasien untuk mulai mengelola data klinik."
    : "Coba kata kunci atau filter status yang berbeda.";
  emptyState.querySelector("[data-open-form]").hidden = !noPatients;
  $("#table-count").textContent = noMatches
    ? "Tidak ada hasil"
    : `Menampilkan ${visiblePatients.length} dari ${patients.length} pasien`;
  $("#patient-heading-count").textContent = patients.length;
  $("#nav-count").textContent = patients.length;
  updateMetrics();
}

function updateMetrics() {
  const waiting = patients.filter(({ status }) => status === "waiting").length;
  const followup = patients.filter(({ status }) => status === "followup").length;
  const visits = patients.filter(({ status }) => status === "scheduled" || status === "waiting");
  $("#metric-total").textContent = patients.length.toLocaleString("id-ID");
  $("#metric-visits").textContent = visits.length.toLocaleString("id-ID");
  $("#metric-waiting").textContent = waiting.toLocaleString("id-ID");
  $("#metric-followup").textContent = followup.toLocaleString("id-ID");
  $("#schedule-count").textContent = `${visits.length} pasien`;
  $("#schedule-track-fill").style.width = `${Math.min(visits.length * 12, 100)}%`;
  $("#next-patient").textContent = visits[0]?.name ?? "Belum ada jadwal";
}

function openForm(patient) {
  form.reset();
  $("#patient-id").value = patient?.id ?? "";
  $("#dialog-title").textContent = patient ? "Edit data pasien" : "Tambah pasien baru";
  $("#submit-patient").firstChild.textContent = patient ? "Simpan perubahan " : "Simpan pasien ";
  $("#patient-status").value = patient?.status ?? "scheduled";
  if (patient) {
    $("#patient-name").value = patient.name;
    $("#patient-birthdate").value = patient.birthdate;
    $("#patient-gender").value = patient.gender;
    $("#patient-phone").value = patient.phone;
    $("#patient-complaint").value = patient.complaint;
  }
  dialog.showModal();
  $("#patient-name").focus();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2800);
}

function generatePatientId() {
  const highest = patients.reduce((max, patient) => {
    const number = Number(patient.id.replace(/\D/g, ""));
    return Number.isFinite(number) ? Math.max(max, number) : max;
  }, 2400);
  return `TL-${highest + 1}`;
}

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  if (event.target.closest("[data-open-form]")) {
    openForm();
    return;
  }
  if (event.target.closest("[data-close-form]")) {
    dialog.close();
    return;
  }

  const action = event.target.closest("[data-action]");
  if (!action) return;
  const patient = patients.find((item) => item.id === action.closest("tr")?.dataset.patientId);
  if (!patient) return;
  if (action.dataset.action === "edit") {
    openForm(patient);
    return;
  }
  if (action.dataset.action === "delete" && window.confirm(`Hapus data ${patient.name} dari perangkat ini?`)) {
    const previousPatients = patients;
    patients = patients.filter((item) => item.id !== patient.id);
    if (!persistPatients()) {
      patients = previousPatients;
      return;
    }
    renderPatients();
    showToast("Data pasien berhasil dihapus.");
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const currentId = $("#patient-id").value;
  const previousPatients = patients;
  const patient = {
    id: currentId || generatePatientId(),
    name: $("#patient-name").value.trim(),
    birthdate: $("#patient-birthdate").value,
    gender: $("#patient-gender").value,
    phone: $("#patient-phone").value.trim(),
    complaint: $("#patient-complaint").value.trim(),
    status: $("#patient-status").value,
    createdAt: currentId
      ? patients.find(({ id }) => id === currentId)?.createdAt ?? new Date().toISOString()
      : new Date().toISOString(),
  };
  if (!patient.name || !patient.phone || !patient.complaint) {
    showToast("Lengkapi semua informasi pasien.");
    return;
  }

  patients = currentId
    ? patients.map((item) => (item.id === currentId ? patient : item))
    : [patient, ...patients];
  if (!persistPatients()) {
    patients = previousPatients;
    return;
  }

  renderPatients();
  dialog.close();
  showToast(currentId ? "Data pasien berhasil diperbarui." : "Pasien baru berhasil ditambahkan.");
  if (!currentId) $("#patients").scrollIntoView({ behavior: "smooth", block: "start" });
});

searchInput.addEventListener("input", renderPatients);
statusFilter.addEventListener("change", renderPatients);
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
    event.preventDefault();
    searchInput.focus();
  }
});

formatToday();
renderPatients();
