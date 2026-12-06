import assert from "node:assert/strict";
import test from "node:test";

import {
  POR_ASIGNAR,
  participantRoleSummaries,
  resolveDramaCast,
  resolveDialogues
} from "../js/reparto-dialogos.js";

function fixture() {
  return {
    participants: [
      { id: "persona-a", name: "Nombre de prueba A" },
      { id: "persona-b", name: "Nombre de prueba B" }
    ],
    roles: [
      { id: "heridas-voz-1", dramaId: "heridas", name: "Voz 1" },
      { id: "heridas-guardia", dramaId: "heridas", name: "Guardia" }
    ],
    assignments: [
      {
        dramaId: "heridas",
        roleId: "heridas-voz-1",
        participantIds: ["persona-a"]
      },
      {
        dramaId: "heridas",
        roleId: "heridas-guardia",
        participantIds: ["persona-b"]
      }
    ],
    dialogues: [
      {
        id: "dialogo-1",
        dramaId: "heridas",
        blocks: [
          {
            id: "bloque-1",
            roleId: "heridas-voz-1",
            text: "Texto vacío de prueba"
          },
          {
            id: "bloque-2",
            roleId: null,
            text: "La indica: {papel:heridas-guardia}"
          },
          {
            id: "bloque-3",
            roleId: "heridas-voz-1",
            text: "Otra intervención de prueba"
          }
        ]
      }
    ]
  };
}

test("un cambio de reparto actualiza todas las intervenciones del papel", () => {
  const data = fixture();
  const before = resolveDialogues(data)[0].blocks;

  data.assignments[0].participantIds = ["persona-b"];
  const after = resolveDialogues(data)[0].blocks;

  assert.equal(before[0].speaker, "Nombre de prueba A (Voz 1)");
  assert.equal(before[2].speaker, "Nombre de prueba A (Voz 1)");
  assert.equal(after[0].speaker, "Nombre de prueba B (Voz 1)");
  assert.equal(after[2].speaker, "Nombre de prueba B (Voz 1)");
});

test("los marcadores usan los nombres asignados al papel", () => {
  const block = resolveDialogues(fixture())[0].blocks[1];

  assert.equal(block.speaker, "");
  assert.equal(block.text, "La indica: Nombre de prueba B");
});

test("un papel admite varias personas por ID", () => {
  const data = fixture();
  data.roles[0].personCount = 2;
  data.assignments[0].participantIds = ["persona-a", "persona-b"];

  const block = resolveDialogues(data)[0].blocks[0];
  assert.equal(
    block.speaker,
    "Nombre de prueba A, Nombre de prueba B (Voz 1)"
  );
});

test("los IDs de participantes distinguen personas con el mismo nombre", () => {
  const data = fixture();
  data.participants[1].name = data.participants[0].name;
  data.assignments[0].participantIds = ["persona-b"];

  const summaries = participantRoleSummaries("persona-b", data);
  assert.deepEqual(
    summaries.map((item) => item.roleId),
    ["heridas-voz-1", "heridas-guardia"]
  );
});

test("una persona sin asignar muestra el papel sin el nombre", () => {
  const data = fixture();
  data.assignments[0].participantIds = [];

  const block = resolveDialogues(data)[0].blocks[0];
  assert.equal(block.speaker, "Participante 1 (Voz 1)");
});

test("las referencias inexistentes muestran Por asignar sin fallar", () => {
  const data = fixture();
  data.assignments[0].participantIds = ["persona-inexistente"];
  data.dialogues[0].blocks.push({
    id: "bloque-roto",
    roleId: "papel-inexistente",
    text: "{papel:otro-papel-inexistente}"
  });

  const blocks = resolveDialogues(data)[0].blocks;
  assert.equal(blocks[0].speaker, "Participante 1 (Voz 1)");
  assert.equal(blocks[3].speaker, POR_ASIGNAR);
  assert.equal(blocks[3].text, POR_ASIGNAR);
});

test("Heridas cambia todas las etiquetas de Voz de Lety al cambiar la asignación", () => {
  const data = {
    participants: [
      { id: "participante-1", name: "Participante 1" },
      { id: "participante-2", name: "Participante 2" }
    ],
    roles: [
      {
        id: "heridas-voz-lety",
        dramaId: "heridas",
        name: "Voz de Lety"
      }
    ],
    assignments: [
      {
        dramaId: "heridas",
        roleId: "heridas-voz-lety",
        participantIds: ["participante-1"]
      }
    ],
    dialogues: [
      {
        id: "heridas-prueba",
        dramaId: "heridas",
        blocks: [
          { id: "uno", roleId: "heridas-voz-lety", text: "Primera línea" },
          { id: "dos", roleId: "heridas-voz-lety", text: "Segunda línea" }
        ]
      }
    ]
  };

  const first = resolveDialogues(data)[0].blocks;
  assert.deepEqual(
    first.map((block) => block.speaker),
    [
      "Participante 1 (Voz de Lety)",
      "Participante 1 (Voz de Lety)"
    ]
  );

  data.assignments[0].participantIds = ["participante-2"];
  const second = resolveDialogues(data)[0].blocks;
  assert.deepEqual(
    second.map((block) => block.speaker),
    [
      "Participante 2 (Voz de Lety)",
      "Participante 2 (Voz de Lety)"
    ]
  );
});

test("el bloque Todos juntos reúne las asignaciones de sus papeles", () => {
  const data = {
    participants: [
      { id: "participante-1", name: "Participante 1" },
      { id: "participante-2", name: "Participante 2" }
    ],
    roles: [
      { id: "papel-1", dramaId: "heridas", name: "Voz 1" },
      { id: "papel-2", dramaId: "heridas", name: "Voz 2" }
    ],
    assignments: [
      { dramaId: "heridas", roleId: "papel-1", participantIds: ["participante-1"] },
      { dramaId: "heridas", roleId: "papel-2", participantIds: ["participante-2"] }
    ],
    dialogues: [
      {
        id: "heridas-todos",
        dramaId: "heridas",
        blocks: [
          {
            id: "todos",
            roleId: null,
            roleIds: ["papel-1", "papel-2"],
            text: "Línea conjunta"
          }
        ]
      }
    ]
  };

  const block = resolveDialogues(data)[0].blocks[0];
  assert.equal(
    block.speaker,
    "Todos juntos (Participante 1, Participante 2)"
  );
  assert.deepEqual(block.participantIds, ["participante-1", "participante-2"]);
});

test("la numeración genérica sigue el orden de los espacios del drama", () => {
  const data = {
    participants: [],
    roles: [
      {
        id: "grupo",
        dramaId: "prueba",
        name: "Grupo",
        personCount: 2
      },
      {
        id: "solista",
        dramaId: "prueba",
        name: "Solista",
        personCount: 1
      }
    ],
    assignments: []
  };

  assert.deepEqual(
    resolveDramaCast("prueba", data).map((slot) => ({
      label: slot.label,
      roleName: slot.roleName
    })),
    [
      { label: "Participante 1", roleName: "Grupo" },
      { label: "Participante 2", roleName: "Grupo" },
      { label: "Participante 3", roleName: "Solista" }
    ]
  );
});
