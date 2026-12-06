const DATA_FILES = [
  "site.json",
  "dramas.json",
  "vestuario.json",
  "participants.json",
  "roles.json",
  "reparto.json",
  "dialogos.json",
  "ensayos.json"
];

async function loadJson(fileName) {
  const url = new URL(`../data/${fileName}`, import.meta.url);
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`No se pudo cargar ${fileName}: HTTP ${response.status}`);
  }

  return response.json();
}

function requireList(value, fileName) {
  if (!Array.isArray(value)) {
    throw new Error(`El archivo ${fileName} no contiene una lista válida`);
  }

  return value;
}

export async function loadSiteData() {
  const [
    site,
    dramasFile,
    wardrobe,
    participantsFile,
    rolesFile,
    repartoFile,
    dialoguesFile,
    rehearsalsFile
  ] = await Promise.all(DATA_FILES.map(loadJson));

  return {
    site,
    wardrobe,
    dramas: requireList(dramasFile.dramas, "dramas.json"),
    participants: requireList(
      participantsFile.participants,
      "participants.json"
    ),
    roles: requireList(rolesFile.roles, "roles.json"),
    assignments: requireList(repartoFile.assignments, "reparto.json"),
    castCycle: repartoFile.cycle || "",
    dialogues: requireList(dialoguesFile.dialogues, "dialogos.json"),
    rehearsals: requireList(rehearsalsFile.rehearsals, "ensayos.json"),
    rehearsalTimeZone: rehearsalsFile.timeZone || "America/Chicago"
  };
}
