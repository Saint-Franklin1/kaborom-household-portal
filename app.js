(function () {
  "use strict";

  const STORAGE_KEY = "kaborom-household-register-v1";
  const form = document.getElementById("household-form");
  const dialog = document.getElementById("household-dialog");
  const rows = document.getElementById("household-rows");
  const search = document.getElementById("household-search");
  const emptyState = document.getElementById("empty-state");
  const noResults = document.getElementById("no-results");
  const fields = {
    id: document.getElementById("household-id"),
    headName: document.getElementById("head-name"),
    village: document.getElementById("village"),
    phone: document.getElementById("phone"),
    members: document.getElementById("members"),
    address: document.getElementById("address"),
    notes: document.getElementById("notes")
  };
  let households = loadHouseholds();

  function loadHouseholds() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved.filter(isHousehold) : [];
    } catch (error) {
      return [];
    }
  }

  function isHousehold(record) {
    return record && typeof record === "object" &&
      typeof record.id === "string" &&
      typeof record.headName === "string" &&
      typeof record.village === "string" &&
      Number.isInteger(Number(record.members)) &&
      Number(record.members) > 0;
  }

  function saveHouseholds() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(households));
      return true;
    } catch (error) {
      announce("Could not save your changes. Check that browser storage is available.");
      return false;
    }
  }

  function announce(message) {
    document.getElementById("announcements").textContent = message;
  }

  function householdReference(record) {
    return record.reference || record.id;
  }

  function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("") || "?";
  }

  function formatDate(date) {
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "—";
    return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(parsedDate);
  }

  function createCell(content, className) {
    const cell = document.createElement("td");
    if (className) cell.className = className;
    cell.textContent = content;
    return cell;
  }

  function renderHousehold(record) {
    const row = document.createElement("tr");
    const householdCell = document.createElement("td");
    const household = document.createElement("div");
    household.className = "household-cell";
    const avatar = document.createElement("span");
    avatar.className = "household-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = initials(record.headName);
    const nameWrap = document.createElement("span");
    nameWrap.className = "household-name";
    const name = document.createElement("strong");
    name.textContent = record.headName;
    const reference = document.createElement("small");
    reference.textContent = householdReference(record);
    nameWrap.append(name, reference);
    household.append(avatar, nameWrap);
    householdCell.append(household);
    row.append(householdCell);
    row.append(createCell(record.village));
    row.append(createCell(record.phone || "—"));
    const memberCell = document.createElement("td");
    const memberCount = document.createElement("span");
    memberCount.className = "member-count";
    memberCount.textContent = String(record.members);
    memberCell.append(memberCount);
    row.append(memberCell);
    row.append(createCell(formatDate(record.createdAt)));

    const actions = document.createElement("td");
    const actionWrap = document.createElement("div");
    actionWrap.className = "row-actions";
    const edit = document.createElement("button");
    edit.className = "row-action";
    edit.type = "button";
    edit.textContent = "Edit";
    edit.setAttribute("aria-label", `Edit ${record.headName}'s household`);
    edit.addEventListener("click", () => openDialog(record));
    const remove = document.createElement("button");
    remove.className = "row-action delete";
    remove.type = "button";
    remove.textContent = "Delete";
    remove.setAttribute("aria-label", `Delete ${record.headName}'s household`);
    remove.addEventListener("click", () => deleteHousehold(record));
    actionWrap.append(edit, remove);
    actions.append(actionWrap);
    row.append(actions);
    return row;
  }

  function render() {
    const query = search.value.trim().toLocaleLowerCase();
    const filtered = households
      .filter((record) => [record.headName, record.village, record.phone, record.address, householdReference(record)]
        .some((value) => String(value || "").toLocaleLowerCase().includes(query)))
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    rows.replaceChildren(...filtered.map(renderHousehold));
    emptyState.hidden = households.length > 0;
    noResults.hidden = households.length === 0 || filtered.length > 0;
    document.querySelector("table").hidden = households.length === 0;
    document.getElementById("record-count").textContent =
      `${filtered.length} ${filtered.length === 1 ? "household" : "households"}`;
    document.getElementById("household-total").textContent = String(households.length);
    document.getElementById("resident-total").textContent =
      String(households.reduce((total, record) => total + Number(record.members), 0));
    document.getElementById("village-total").textContent =
      String(new Set(households.map((record) => record.village.trim().toLocaleLowerCase()).filter(Boolean)).size);
  }

  function resetForm() {
    form.reset();
    fields.id.value = "";
    fields.members.value = "1";
  }

  function openDialog(record) {
    resetForm();
    document.getElementById("dialog-title").textContent = record ? "Edit household" : "Add household";
    if (record) {
      Object.keys(fields).forEach((key) => { fields[key].value = record[key] || ""; });
    }
    dialog.showModal();
    fields.headName.focus();
  }

  function closeDialog() {
    dialog.close();
    resetForm();
  }

  function newId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return `HH-${window.crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    }
    return `HH-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  }

  function saveRecord(event) {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const existing = households.find((record) => record.id === fields.id.value);
    const record = {
      id: existing ? existing.id : newId(),
      reference: existing ? householdReference(existing) : newId(),
      headName: fields.headName.value.trim(),
      village: fields.village.value.trim(),
      phone: fields.phone.value.trim(),
      members: Number(fields.members.value),
      address: fields.address.value.trim(),
      notes: fields.notes.value.trim(),
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (!record.headName || !record.village || !Number.isInteger(record.members) || record.members < 1) return;

    if (existing) {
      households = households.map((item) => item.id === record.id ? record : item);
    } else {
      households.push(record);
    }
    if (!saveHouseholds()) return;
    closeDialog();
    render();
    announce(existing ? "Household updated." : "Household added.");
  }

  function deleteHousehold(record) {
    if (!window.confirm(`Delete the household for ${record.headName}? This cannot be undone.`)) return;
    const previous = households;
    households = households.filter((item) => item.id !== record.id);
    if (!saveHouseholds()) {
      households = previous;
      return;
    }
    render();
    announce("Household deleted.");
  }

  function csvCell(value) {
    let text = String(value == null ? "" : value);
    if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    if (households.length === 0) {
      announce("There are no households to export yet.");
      return;
    }
    const columns = [
      ["Household reference", householdReference],
      ["Household head", (record) => record.headName],
      ["Village", (record) => record.village],
      ["Contact phone", (record) => record.phone],
      ["Members", (record) => record.members],
      ["Address or landmark", (record) => record.address],
      ["Notes", (record) => record.notes],
      ["Date added", (record) => formatDate(record.createdAt)]
    ];
    const lines = [
      columns.map(([label]) => csvCell(label)).join(","),
      ...households.map((record) => columns.map(([, value]) => csvCell(value(record))).join(","))
    ];
    const blob = new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `households-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    announce(`${households.length} household records exported.`);
  }

  document.getElementById("add-household").addEventListener("click", () => openDialog());
  document.getElementById("empty-add-household").addEventListener("click", () => openDialog());
  document.getElementById("close-dialog").addEventListener("click", closeDialog);
  document.getElementById("cancel-dialog").addEventListener("click", closeDialog);
  document.getElementById("export-households").addEventListener("click", exportCsv);
  form.addEventListener("submit", saveRecord);
  search.addEventListener("input", render);
  dialog.addEventListener("close", resetForm);
  render();
})();
